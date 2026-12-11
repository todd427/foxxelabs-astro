#!/usr/bin/env node
/**
 * search.js — web search, self-hosted.
 *
 * The pipeline needs to find articles before it can ground anything in them.
 * For a long time that search was a hosted provider's server-side
 * `web_search` tool — a call the model made on our behalf. That coupled the
 * whole job to someone else's API and to a key that can expire.
 *
 * This replaces it with SearXNG: a self-hosted meta-search engine that
 * scrapes the same engines a browser would and serves JSON over HTTP. No
 * key, no quota, no vendor.
 *
 * The result shape deliberately matches what the old server tool returned —
 * title, url, content — so the pipeline reads the same way it always has.
 *
 * Where it runs: SearXNG is a container on daisy (the machine with Docker),
 * reached over the tailnet. Lily runs the daily job and calls it there.
 *
 * Usage:
 *   node scripts/search.js "EU AI Act enforcement 2026"
 */

export const SEARXNG_URL = (process.env.SEARXNG_URL || 'http://100.64.0.1:8899').replace(/\/+$/, '');
export const SEARCH_TIMEOUT_MS = Number(process.env.SEARXNG_TIMEOUT_MS || 25000);

// Search engines return a lot of noise: redirect wrappers, PDFs, shopping
// pages, the publisher's own nav. These are cheap filters, not a spam
// classifier — the trust gate downstream is what actually decides.
const NOISE_HOST = /(^|\.)(amazon|ebay|pinterest|reddit\.com\/r\/wallstreetbets|youtube\.com|facebook\.com|instagram\.com|twitter\.com|x\.com|linkedin\.com|tiktok\.com)\b/i;
const NOISE_PATH = /\/(cart|checkout|account|login|signin|register|search|tag|category)\b/i;

// An index page is a page that lists many articles, and it is not an article.
// Extracting claims from one produces a story about several different things
// at once, with no publication date on any of them and no single source to
// cite — arxiv.org/list/cs.AI/recent is the classic case. The per-article
// pages (/abs/2512.01234, /2026/11/16/slug) are what we want.
//
// The segment must stand alone: the pattern only matches when the word is
// its own path segment, so "/politics-latest-andy-burnham" and
// "/openai.com/index/introducing-gpt-6-2-astra-sol/" both survive. That
// second one matters — openai.com puts every post under /index/, so listing
// "index" here would throw away the single best source the pipeline found.
const LISTING_PATH = /\/(list|recent|latest|browse|archive|rss|feed)(\/|\?|$)/i;

function isUseful(result) {
  const url = result?.url || '';
  if (!/^https?:\/\//i.test(url)) return false;
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    if (NOISE_HOST.test(host)) return false;
    const path = new URL(url).pathname;
    if (NOISE_PATH.test(path)) return false;
    if (LISTING_PATH.test(path)) return false;
  } catch {
    return false;
  }
  // A result with no snippet and no title is a stub.
  return Boolean(result.title || result.content);
}

/**
 * Run one search.
 *
 * Never throws. A search that fails is a topic with no sources, which the
 * pipeline already handles by publishing nothing rather than inventing
 * something — far better than crashing the whole run.
 */
export async function search(query, { limit = 12, timeoutMs = SEARCH_TIMEOUT_MS } = {}) {
  if (!query || !String(query).trim()) return [];

  const url = `${SEARXNG_URL}/search?q=${encodeURIComponent(query)}&format=json&language=en`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) {
      console.warn(`   ⚠️  search "${query}" → HTTP ${res.status}`);
      return [];
    }

    const data = await res.json();
    const results = Array.isArray(data?.results) ? data.results : [];

    const seen = new Set();
    const out = [];
    for (const r of results) {
      if (!isUseful(r)) continue;
      const key = r.url.replace(/[#?].*$/, '').replace(/\/$/, '').toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        title: (r.title || '').trim(),
        url: r.url,
        content: (r.content || '').trim(),
        engine: r.engine || null,
        publishedDate: r.publishedDate || null,
      });
      if (out.length >= limit) break;
    }
    return out;
  } catch (error) {
    if (error?.name === 'AbortError') {
      console.warn(`   ⚠️  search "${query}" timed out after ${Math.round(timeoutMs / 1000)}s`);
    } else {
      console.warn(`   ⚠️  search "${query}" failed: ${error.message}`);
    }
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Run several searches at once and merge them.
 *
 * Later queries do not overwrite earlier ones: the first URL seen wins, so
 * the ordering of the query list is the ordering of trust.
 */
export async function searchAll(queries, { limit = 12, perQuery = 8 } = {}) {
  const lists = await Promise.all(
    queries.map((q) => search(q, { limit: perQuery })),
  );

  const seen = new Set();
  const out = [];
  for (const list of lists) {
    for (const r of list) {
      const key = r.url.replace(/[#?].*$/, '').replace(/\/$/, '').toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(r);
      if (out.length >= limit) return out;
    }
  }
  return out;
}

// Standalone preview
if (import.meta.url === `file://${process.argv[1]}`) {
  const q = process.argv.slice(2).join(' ');
  if (!q) {
    console.error('Usage: node scripts/search.js <query>');
    process.exit(1);
  }
  const results = await search(q, { limit: 10 });
  console.log(`${results.length} result(s) for "${q}"`);
  for (const r of results) {
    console.log(`\n  ${r.title}\n    ${r.url}\n    ${r.content.slice(0, 140)}`);
  }
}
