/**
 * llm-client.js — shared LLM client for every job in the pipeline
 * (generate-content.js, backfill-entities.js, frontier.js, spotlight.js).
 *
 * PROVIDER: LOCAL. The pipeline talks to a vLLM server over the
 * OpenAI-compatible chat-completions API — by default the one on lily (the
 * "garden"), which serves Qwen3-8B as `gleas`. Nothing here reaches a
 * hosted API: no key to expire, no per-token cost, and the model runs on
 * hardware the project already owns.
 *
 * There is no SDK here on purpose. The OpenAI chat-completions shape is
 * small, and the repo's "minimal dependencies, no native binaries" rule says
 * a new package has to earn its place. The old `@anthropic-ai/sdk` dependency
 * is gone with it.
 *
 * Two things this client is careful about, both learned the hard way:
 *
 *  1. TIMEOUTS COVER THE WHOLE REQUEST, BODY INCLUDED. A timeout that only
 *     guards the headers lets a stalled body hang forever with no error.
 *  2. TRUNCATION IS AN ERROR, NOT AN EMPTY RESULT. A response cut off
 *     mid-answer parses as nothing, and "nothing" is indistinguishable from
 *     "the model found no claims" — which looks exactly like a quiet news
 *     day, and quietly drops the article.
 */

export const BASE_URL = (process.env.LLM_BASE_URL || 'http://127.0.0.1:8000/v1').replace(/\/+$/, '');
export const MODEL = process.env.LLM_MODEL || 'gleas';

// The served model's context window is 16K. A prompt plus its answer has to
// fit inside it, so the per-call ceilings below have to be chosen against it,
// not in isolation.
//
// 8192, not 4096: a full claim set is 24 objects of roughly 150-170 tokens
// each — statement, entities, source URL, dates — and a small model is
// verbose. At 4096 the extraction stage was reliably cut off mid-JSON, which
// the truncation guard then (correctly) refused to accept. The cost of the
// higher ceiling is bounded by the context: a 24-claim prompt runs about
// 5K tokens, so 5K + 8K sits inside 16K with room to spare.
export const MAX_TOKENS = Number(process.env.LLM_MAX_TOKENS || 8192);

// A single request may not run forever. On a 12-topic schedule one stuck
// call must not hold the whole job.
export const REQUEST_TIMEOUT_MS = Number(process.env.LLM_TIMEOUT_MS || 300000);

const MAX_RETRIES = 3;
const MIN_DELAY_MS = 500;

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Build the client.
 *
 * No key is needed: the server is on the tailnet, reachable only from the
 * project's own machines.
 */
export function makeClient() {
  const base = BASE_URL;

  return {
    /**
     * One chat completion.
     *
     * @param {object} opts
     * @param {Array}  opts.messages    - OpenAI-style [{role, content}]
     * @param {number} [opts.maxTokens]
     * @param {number} [opts.temperature]
     * @param {boolean}[opts.jsonMode]  - ask the server to constrain the
     *                                     answer to a JSON object
     * @returns {Promise<{text: string, stopReason: string|null, usage: object|null}>}
     */
    async complete({ messages, maxTokens = MAX_TOKENS, temperature = 0.2, jsonMode = false }) {
      const body = {
        model: MODEL,
        messages,
        max_tokens: maxTokens,
        temperature,
      };

      if (jsonMode) {
        body.response_format = { type: 'json_object' };
      }

      // Qwen3 reasons before answering. The reasoning lands outside the
      // answer, but it still costs tokens and time — and in JSON mode it can
      // leave the payload wrapped in prose. Turn it off for EVERY call: the
      // model here is doing extraction, classification and judgement, not
      // open-ended reasoning, and the reasoning tokens are pure overhead.
      //
      // This is not a cosmetic choice. With thinking left on, a 32-token
      // budget can be entirely consumed before the answer starts, and the
      // response comes back cut off — which the truncation guard then
      // (correctly) refuses to accept.
      body.chat_template_kwargs = { enable_thinking: false };

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

      try {
        const res = await fetch(`${base}/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        if (!res.ok) {
          const detail = await res.text().catch(() => '');
          throw new Error(`LLM ${res.status} ${res.statusText}: ${detail.slice(0, 300)}`);
        }

        const data = await res.json();
        return {
          text: data?.choices?.[0]?.message?.content ?? '',
          stopReason: data?.choices?.[0]?.finish_reason ?? null,
          usage: data?.usage ?? null,
        };
      } catch (error) {
        if (error?.name === 'AbortError') {
          throw new Error(`${MODEL} timed out after ${Math.round(REQUEST_TIMEOUT_MS / 1000)}s`);
        }
        throw error;
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

/**
 * Retry what is worth retrying, and fail fast on what is not.
 *
 * A dead server or a bad request will not fix itself: retrying a 404 three
 * times just delays the error message by a minute.
 */
export async function callWithRetry(apiCall, retries = MAX_RETRIES) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = await apiCall();
      await delay(MIN_DELAY_MS);
      return response;
    } catch (error) {
      const status = error?.status ?? error?.cause?.status;
      const retryable = status === 429 || (typeof status === 'number' && status >= 500);
      if (retryable && attempt < retries) {
        const waitMs = 5000 * attempt;
        console.log(`⏳ ${status} — waiting ${waitMs / 1000}s before retry (attempt ${attempt}/${retries})...`);
        await delay(waitMs);
        continue;
      }
      throw error;
    }
  }
  throw new Error('callWithRetry exhausted its attempts');
}

/**
 * Fail loudly when an answer was cut off mid-flight.
 *
 * A truncated answer parses as nothing, and "nothing" reads as "the model
 * found nothing to report" — indistinguishable from a quiet news day, and
 * it quietly drops the article.
 */
export function assertComplete(response, label) {
  if (response?.stopReason === 'length') {
    throw new Error(
      `${label} was cut off mid-answer (max_tokens reached) — raise the token ceiling or shorten the prompt.`,
    );
  }
  return response;
}

/**
 * Every balanced {...} span in a string, in order.
 *
 * A small model asked for JSON will sometimes wrap it in a sentence of
 * prose, and the prose can contain braces of its own. A greedy
 * /\{[\s\S]*\}/ match grabs from the first brace to the last and fails to
 * parse whenever that is not one clean object.
 */
function jsonCandidates(text) {
  const out = [];
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== '{') continue;
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let j = i; j < text.length; j++) {
      const ch = text[j];
      if (escaped) { escaped = false; continue; }
      if (ch === '\\') { escaped = true; continue; }
      if (ch === '"') { inString = !inString; continue; }
      if (inString) continue;
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) { out.push(text.slice(i, j + 1)); i = j; break; }
      }
    }
  }
  return out;
}

/**
 * Pull a JSON object out of a model answer.
 *
 * Scans candidates from the last one backwards — a model that emits prose
 * first emits the payload last — and returns the first that parses. When
 * `preferKey` is given, only objects carrying that key are accepted, which
 * stops a nested example object from being mistaken for the payload.
 */
export function extractJson(response, preferKey) {
  const text = typeof response === 'string' ? response : (response?.text ?? '');
  const candidates = jsonCandidates(text);
  for (let i = candidates.length - 1; i >= 0; i--) {
    try {
      const parsed = JSON.parse(candidates[i]);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        if (preferKey && !(preferKey in parsed)) continue;
        return parsed;
      }
    } catch { /* keep looking */ }
  }
  return null;
}
