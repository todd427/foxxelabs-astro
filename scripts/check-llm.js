#!/usr/bin/env node
/**
 * check-llm.js — fail fast on a bad LLM credential.
 *
 * The daily workflow ran red fifteen times in a row (2026-11-25 to 12-10)
 * because the provider secret had been revoked: every one of the twelve
 * topics failed with a bare "401 invalid x-api-key", and nothing in the log
 * said WHICH key was wrong or where to get a new one. You had to read the
 * raw failure to learn that a single secret had died.
 *
 * This makes two tiny calls before the pipeline starts — one per model the
 * pipeline uses. A bad or missing key costs a few seconds and a sentence
 * that says what to fix, instead of a full pipeline run that produces
 * nothing and looks like a content problem.
 */
import { makeClient, callWithRetry, MODEL, STRONG_MODEL } from './llm-client.js';

async function ping(client, model) {
  const response = await callWithRetry(() => client.messages.create({
    model,
    max_tokens: 64,
    messages: [{ role: 'user', content: 'Reply with exactly: OK' }],
  }));

  const text = (response.content || [])
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('')
    .trim();

  if (response.stop_reason === 'max_tokens' && !text) {
    throw new Error(`${model} returned no text (stop_reason: max_tokens)`);
  }
  return text;
}

async function main() {
  if (!process.env.MINIMAX_API_KEY) {
    console.error('❌ MINIMAX_API_KEY is not set.');
    console.error('   Add it as a repository secret:');
    console.error('     gh secret set MINIMAX_API_KEY --repo todd427/foxxelabs-astro');
    console.error('   or locally: export MINIMAX_API_KEY="..."');
    process.exit(1);
  }

  const client = makeClient();
  const models = [...new Set([MODEL, STRONG_MODEL])];

  for (const model of models) {
    try {
      const text = await ping(client, model);
      console.log(`✅ ${model} reachable — responded "${text || '(no text)'}".`);
    } catch (error) {
      console.error(`❌ ${model} check failed: ${error.message}`);
      console.error('   Check that MINIMAX_API_KEY is a current, valid MiniMax API key');
      console.error('   and that the account can reach the models the pipeline uses.');
      process.exit(1);
    }
  }
}

main().catch((error) => {
  console.error('❌ LLM preflight failed:', error.message);
  process.exit(1);
});
