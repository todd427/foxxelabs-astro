/**
 * llm-client.js — shared LLM client for every job in the pipeline
 * (generate-content.js, backfill-entities.js, frontier.js, spotlight.js).
 *
 * PROVIDER: MiniMax, reached through its Anthropic-compatible Messages
 * endpoint (https://api.minimax.io/anthropic/v1/messages). The Anthropic SDK
 * stays as the transport because it IS the same wire format — swapping
 * providers cost no new dependency, which the repo's "minimal dependencies"
 * constraint wants. What changed versus the old Claude setup: the base URL,
 * the model ids, the key name, and one behavioural fact that matters a lot —
 * MiniMax ALWAYS thinks on M3.1-Flash / M4, and thinking tokens are billed
 * against max_tokens. The old 700–4000 token ceilings were sized for a model
 * that reasoned silently; against these they truncate the answer away.
 *
 * Two models, split along the same seam the old code used (cheap model for
 * the bulk, stronger model for the accuracy-critical step):
 *   MODEL        — MiniMax-M3.1-Flash: search, verification, rendering.
 *   STRONG_MODEL — MiniMax-M4: claim extraction, the step the trust gate
 *                  depends on. If a claim is mis-extracted it becomes a
 *                  fabricated fact, so this one gets the flagship.
 *
 * SERVER TOOLS: MiniMax ships exactly one, `web_search`, declared with the
 * same `web_search_20250305` type Anthropic uses. There is NO web_fetch
 * equivalent, so article bodies are fetched locally by scripts/webfetch.js
 * rather than by a server-side tool. That is a portability win, not a
 * downgrade: the fetch now happens in-process and no provider-specific
 * content blocks are replayed back into the conversation.
 */

import Anthropic from '@anthropic-ai/sdk';

export const BASE_URL = process.env.MINIMAX_BASE_URL || 'https://api.minimax.io/anthropic';

// Cheap model for the bulk of the pipeline (search / verify / write).
export const MODEL = process.env.MINIMAX_MODEL || 'MiniMax-M3.1-Flash';
// Stronger model for claim extraction — the accuracy-critical step.
export const STRONG_MODEL = process.env.MINIMAX_STRONG_MODEL || 'MiniMax-M4';

// Token ceilings. These are ceilings, not reservations: they cost nothing
// unless the model actually uses them, and they must clear the thinking
// tokens or the response comes back as stop_reason:"max_tokens" with no
// text at all.
export const MAX_TOKENS = Number(process.env.MINIMAX_MAX_TOKENS || 16000);
// The ceiling also bounds generation TIME: a runaway claim list would keep
// the model emitting until the cap, and a long generation is a long
// generation. Measured on a realistic article, extraction used ~3K output
// tokens for ~25 claims, so 12K is generous while still bounded.
export const STRONG_MAX_TOKENS = Number(process.env.MINIMAX_STRONG_MAX_TOKENS || 32000);

// Floor applied to every call. The old per-call ceilings (500–4000) were
// sized for Claude answering without visible reasoning; they are too small
// once thinking tokens count against the same budget.
export const MIN_MAX_TOKENS = Number(process.env.MINIMAX_MIN_MAX_TOKENS || 8000);

// Thinking depth.
//
// 'low' for BOTH models, and that is deliberate. MiniMax's thinking tokens
// are billed against max_tokens and their size is unpredictable: on a
// 17K-character prompt, M4 at 'medium' spent its whole budget deliberating
// and came back cut off mid-answer, while the same model at 'low' finished
// in seconds. For a structured extraction the deliberation buys almost
// nothing — measured across efforts, claim yield moved 25 -> 27 -> 28 — so
// the budget is better spent on room for the answer. The model tier still
// does the quality work: M4 is the flagship, M3.1-Flash is not.
export const EFFORT = process.env.MINIMAX_EFFORT || 'low';
export const STRONG_EFFORT = process.env.MINIMAX_STRONG_EFFORT || 'low';

// A single request may not run forever. The SDK default is ten minutes,
// which on a twelve-topic schedule means one stuck call can hold the whole
// job. Four minutes is well above a healthy extraction and well below the
// point where a hung call starts eating the run.
export const REQUEST_TIMEOUT_MS = Number(process.env.MINIMAX_TIMEOUT_MS || 150000);
export const STRONG_TIMEOUT_MS = Number(process.env.MINIMAX_STRONG_TIMEOUT_MS || 120000);

// How much article body the fetcher keeps. A news article is typically
// 3–8K characters; 12K keeps the whole thing with headroom and stops a
// listicle or a sprawling feature page from eating the extraction prompt.
export const MAX_ARTICLE_CHARS = Number(process.env.MINIMAX_MAX_ARTICLE_CHARS || 12000);

// The one server tool the pipeline needs.
export const WEB_SEARCH_TOOL = { type: 'web_search_20250305', name: 'web_search' };

const MAX_RETRIES = 3;
const MIN_DELAY_MS = 1000;

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Build the client. The Anthropic SDK is the transport; the Anthropic-shaped
 * defaults are overridden so the same code can talk to MiniMax.
 */
export function makeClient() {
  const apiKey = process.env.MINIMAX_API_KEY;
  if (!apiKey) {
    console.error('❌ MINIMAX_API_KEY not set.');
    console.error('   Get one at https://platform.minimax.io/ and export it:');
    console.error('   export MINIMAX_API_KEY="your-key-here"');
    process.exit(1);
  }

  const sdk = new Anthropic({
    apiKey,
    baseURL: BASE_URL,
    timeout: REQUEST_TIMEOUT_MS,
    // The SDK retries failed requests twice on its own, which multiplies our
    // timeout into twelve minutes for a single stuck call. callWithRetry
    // already handles 429s and 5xx with a deliberate backoff, and it does NOT
    // retry timeouts — so the SDK must not either.
    maxRetries: 0,
    // MiniMax documents both header styles (X-Api-Key for model listing,
    // Authorization: Bearer for messages). Sending both costs nothing and
    // keeps this working against gateways that accept only one of them.
    defaultHeaders: { Authorization: `Bearer ${apiKey}` },
  });

  return wrapClient(sdk);
}

/**
 * Wrap the SDK so every call gets the MiniMax-shaped defaults it needs:
 * a token ceiling that clears thinking, and an effort knob. Call sites keep
 * passing plain { model, max_tokens, messages } and get the rest for free.
 */
function wrapClient(sdk) {
  return {
    messages: {
      async create(params) {
        const body = {
          ...params,
          max_tokens: Math.max(params.max_tokens ?? 0, MIN_MAX_TOKENS),
        };

        const send = async (withEffort) => {
          const payload = { ...body };
          if (withEffort && payload.output_config === undefined) {
            payload.output_config = { effort: effortFor(payload.model) };
          }
          return sdk.messages.create(payload);
        };

        try {
          return await withWallClock(send(true), timeoutFor(params.model), params.model);
        } catch (error) {
          // The effort knob is a Beta feature. If a deployment rejects it,
          // drop it and retry once rather than failing the run outright.
          if (isUnsupportedEffort(error)) return withWallClock(send(false), timeoutFor(params.model), params.model);
          throw error;
        }
      },
    },
  };
}

function effortFor(model) {
  return model === STRONG_MODEL ? STRONG_EFFORT : EFFORT;
}

function timeoutFor(model) {
  return model === STRONG_MODEL ? STRONG_TIMEOUT_MS : REQUEST_TIMEOUT_MS;
}

/**
 * Hard wall-clock ceiling on a whole request, body read included.
 *
 * The SDK's own timeout only covers the time to RESPONSE HEADERS — it clears
 * its abort timer the moment fetch resolves, which is before the body has
 * been read. A gateway that sends headers early and then stalls on the body
 * therefore hangs forever with no error and no timeout. Observed on a real
 * extraction call: eight minutes of silence, no failure, no log.
 *
 * This races the request against a timer so a stalled call surfaces as a
 * clean, attributable error instead of a silent hang.
 */
function withWallClock(promise, ms, label) {
  let timer;
  const guard = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s`)),
      ms,
    );
  });
  // Promise.race attaches handlers to both, so a later rejection of the
  // losing promise is not an unhandled rejection.
  return Promise.race([promise, guard]).finally(() => clearTimeout(timer));
}

function isUnsupportedEffort(error) {
  if (error?.status !== 400) return false;
  const message = String(error?.message || '');
  return /output_config|effort/i.test(message);
}

/**
 * MiniMax reports provider-level failures inside a 200 response body
 * (base_resp.status_code). Surface those as real errors instead of letting
 * a "successful" response with an empty message flow downstream.
 */
function describeApiError(response) {
  const base = response?.base_resp;
  if (base && base.status_code !== undefined && base.status_code !== 0) {
    return `MiniMax error ${base.status_code}: ${base.status_msg || 'unknown'}`;
  }
  return null;
}

async function throttleIfNeeded(response) {
  const headers = response?.headers;
  const remaining = parseInt(headers?.['x-ratelimit-remaining-tokens'] ?? '', 10);
  const resetAt = headers?.['x-ratelimit-reset-tokens'];

  if (Number.isFinite(remaining) && remaining < 5000 && resetAt) {
    const resetMs = new Date(resetAt).getTime() - Date.now();
    if (resetMs > 0) {
      console.log(`⏳ Nearing token limit (${remaining} remaining). Waiting ${Math.ceil(resetMs / 1000)}s...`);
      await delay(resetMs + 500);
      return;
    }
  }
  await delay(MIN_DELAY_MS);
}

export async function callWithRetry(apiCall, retries = MAX_RETRIES) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = await apiCall();
      await throttleIfNeeded(response);
      const apiError = describeApiError(response);
      if (apiError) throw new Error(apiError);
      return response;
    } catch (error) {
      // A dead key or a bad request will not fix itself — fail fast with the
      // provider's own message instead of burning three attempts on it.
      if (error?.status === 401 || error?.status === 403) {
        throw new Error(`${error.status} ${error.message || 'authentication failed'} — check MINIMAX_API_KEY.`);
      }
      const retryable = error?.status === 429 || (error?.status >= 500 && error?.status < 600);
      if (retryable && attempt < retries) {
        const retryAfter = parseInt(error.headers?.['retry-after'] ?? '0', 10);
        const waitMs = retryAfter > 0 ? retryAfter * 1000 : 15000 * attempt;
        console.log(`⏳ ${error.status} — waiting ${waitMs / 1000}s before retry (attempt ${attempt}/${retries})...`);
        await delay(waitMs);
        continue;
      }
      throw error;
    }
  }
  throw new Error('callWithRetry exhausted its attempts');
}

/**
 * Fail loudly when a response was cut off mid-answer.
 *
 * A truncated response is a SILENT failure: the model was still writing when
 * it ran out of tokens, so what comes back is half a document that does not
 * parse. Left alone that reads as "the model found no claims" — which looks
 * exactly like a quiet news day, and quietly drops the article. Observed for
 * real: a 24K-character prompt at effort 'high' spent its whole budget on
 * thinking tokens and returned unparseable JSON, reported as "0 claims".
 */
export function assertComplete(response, label) {
  if (response?.stop_reason === 'max_tokens') {
    throw new Error(
      `${label} was cut off mid-answer (max_tokens reached) — raise the token ceiling or lower the thinking effort.`,
    );
  }
  return response;
}

/** All text blocks of a response, joined. Thinking blocks are excluded. */
export function responseText(response) {
  return (response?.content || [])
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('\n');
}

/**
 * Every balanced {...} span in a string, in order.
 *
 * MiniMax interleaves thinking and text, and its text can carry prose before
 * the JSON ("I'll search for that now."). A naive greedy /\{[\s\S]*\}/ match
 * grabs from the first brace to the last and fails to parse whenever the
 * surrounding prose contains a brace of its own.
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
 * Pull a JSON object out of a model response.
 *
 * Scans candidates from the last one backwards — models that emit prose
 * first emit the payload last — and returns the first that parses. When
 * `preferKey` is given, only objects carrying that key are accepted, which
 * stops a nested example object from being mistaken for the payload.
 */
export function extractJson(response, preferKey) {
  const text = responseText(response);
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

/**
 * Collect every URL a search turn returned, across all pause_turn rounds.
 *
 * MiniMax pauses mid-search and continues on the next request; the results
 * from earlier rounds live in the replayed message history, not in the final
 * response, so a single-response scan silently loses them.
 */
export function collectSearchUrls(response, into = new Set()) {
  for (const block of response?.content || []) {
    if (block.type !== 'web_search_tool_result') continue;
    const results = Array.isArray(block.content) ? block.content : [];
    for (const r of results) {
      if (r && r.type === 'web_search_result' && r.url) into.add(r.url);
    }
  }
  return into;
}

/**
 * Collect every search result (url + snippet), across all pause_turn rounds.
 * Later rounds win on duplicate URLs — the model refines its own query.
 */
export function collectSearchResults(response, into = new Map()) {
  for (const block of response?.content || []) {
    if (block.type !== 'web_search_tool_result') continue;
    const results = Array.isArray(block.content) ? block.content : [];
    for (const r of results) {
      if (!r || r.type !== 'web_search_result' || !r.url) continue;
      into.set(r.url, {
        url: r.url,
        title: r.title || '',
        content: r.content || '',
        pageAge: r.page_age ?? null,
      });
    }
  }
  return into;
}
