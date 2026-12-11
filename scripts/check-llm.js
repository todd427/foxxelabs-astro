#!/usr/bin/env node
/**
 * check-llm.js — fail fast on a broken local stack.
 *
 * The daily workflow ran red fifteen times in a row (2026-11-25 to 12-10)
 * because the provider secret had been revoked: every one of the twelve
 * topics failed with a bare "401 invalid x-api-key", and nothing in the log
 * said WHICH key was wrong or where to get a new one. You had to read the
 * raw failure to learn that a single secret had died.
 *
 * The pipeline no longer has a secret. It has two LOCAL services — a vLLM
 * server on lily and a SearXNG instance on daisy — and each can be down
 * for its own reasons (a model still loading, a container restarted, a
 * tailnet hiccup). This makes two tiny calls before the pipeline starts so
 * a broken dependency costs a few seconds and a sentence that says what to
 * fix, instead of a full pipeline run that produces nothing.
 */
import { makeClient, callWithRetry, extractJson, assertComplete, MODEL, BASE_URL } from './llm-client.js';
import { search, SEARXNG_URL } from './search.js';

async function pingModel() {
  const client = makeClient();
  const response = await callWithRetry(() => client.complete({
    messages: [{ role: 'user', content: 'Reply with exactly: OK' }],
    maxTokens: 32,
    temperature: 0,
    jsonMode: false,
  }));
  assertComplete(response, 'model preflight');
  return (response.text || '').trim();
}

/**
 * The pipeline asks the model for JSON on every stage, so a server that
 * answers prose but not JSON would pass a plain ping and then fail twelve
 * topics in a row. Check the actual shape.
 */
async function pingJson() {
  const client = makeClient();
  const response = await callWithRetry(() => client.complete({
    messages: [{ role: 'user', content: 'Reply with exactly this JSON object and nothing else: {"ok":true}' }],
    maxTokens: 64,
    temperature: 0,
    jsonMode: true,
  }));
  assertComplete(response, 'JSON preflight');
  const parsed = extractJson(response, 'ok');
  if (!parsed || parsed.ok !== true) {
    throw new Error('the model did not return the requested JSON object');
  }
}

async function main() {
  let failed = false;

  console.log('🔎 Preflight — local stack\n');

  // ── The model ──
  try {
    const text = await pingModel();
    console.log(`✅ model "${MODEL}" reachable at ${BASE_URL} — responded "${text || '(no text)'}".`);
  } catch (error) {
    failed = true;
    console.error(`❌ model "${MODEL}" check failed: ${error.message}`);
    console.error(`   Is vLLM running?  systemctl --user status vllm  (on lily)`);
    console.error(`   Is the URL right?  LLM_BASE_URL=${BASE_URL}`);
  }

  try {
    await pingJson();
    console.log('✅ model returns valid JSON (the shape every pipeline stage needs).');
  } catch (error) {
    failed = true;
    console.error(`❌ JSON preflight failed: ${error.message}`);
  }

  // ── Search ──
  try {
    const results = await search('AI research announcement', { limit: 3 });
    if (!results.length) throw new Error('the search returned no usable results');
    console.log(`✅ search reachable at ${SEARXNG_URL} — ${results.length} result(s).`);
    for (const r of results) console.log(`     • ${r.title}`);
  } catch (error) {
    failed = true;
    console.error(`❌ search check failed: ${error.message}`);
    console.error(`   Is SearXNG up?  docker ps --filter name=searxng  (on daisy)`);
    console.error(`   Is the URL right?  SEARXNG_URL=${SEARXNG_URL}`);
  }

  if (failed) {
    console.error('\n❌ Preflight failed. Fix the service above before running the pipeline.');
    process.exit(1);
  }
  console.log('\n✅ Local stack is ready.');
}

main().catch((error) => {
  console.error('❌ Preflight failed:', error.message);
  process.exit(1);
});
