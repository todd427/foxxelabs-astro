#!/usr/bin/env node
/**
 * webfetch.js — fetch an article body locally.
 *
 * This replaces the hosted provider's `web_fetch` server tool. With the
 * pipeline running on local models there is no provider tool to call at all,
 * so the pipeline retrieves article bodies in-process instead.
 *
 * Doing it locally is not just a workaround: it is a portability win. The old
 * code replayed provider-specific `web_fetch_tool_result` blocks back into
 * the conversation; now the fetch produces plain text that any model can
 * read, and the grounding decision (fetched vs snippet) is made here rather
 * than inferred from a provider's block types.
 *
 * No dependencies — Node 20's global fetch plus a small HTML-to-text pass.
 * The repo's "minimal dependencies, no native binaries" constraint rules out
 * a readability library, and for claim extraction a tag-stripped body is
 * enough: the model only needs the prose and the figures in it.
 *
 * Usage:
 *   node scripts/webfetch.js <url> [<url> ...]
 */

const DEFAULT_TIMEOUT_MS = 15000;
// A news article is typically 3–8K characters. Keeping 12K holds the whole
// piece with headroom, and stops a listicle or a sprawling feature page from
// turning into twenty thousand characters of extraction prompt.
const DEFAULT_MAX_CHARS = 8000;

// A real, honest agent string. Publishers block default undici UA strings,
// and a bot that lies about being a browser is worse than one that does not.
const USER_AGENT =
  'FoxxeLabsContentBot/1.0 (+https://foxxelabs.ie; automated content research)';

const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  mdash: '—', ndash: '–', hellip: '…', rsquo: '’',
  lsquo: '‘', ldquo: '“', rdquo: '”', euro: '€',
  pound: '£', deg: '°', middot: '·', bull: '•',
  copy: '©', reg: '®', trade: '™',
};

function decodeEntities(text) {
  return text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);/g, (match, code) => {
    if (code[0] === '#') {
      const isHex = code[1] === 'x' || code[1] === 'X';
      const num = parseInt(isHex ? code.slice(2) : code.slice(1), isHex ? 16 : 10);
      if (!Number.isFinite(num) || num < 0 || num > 0x10ffff) return match;
      try { return String.fromCodePoint(num); } catch { return match; }
    }
    const key = code.toLowerCase();
    return Object.prototype.hasOwnProperty.call(ENTITIES, key) ? ENTITIES[key] : match;
  });
}

/**
 * Reduce an HTML document to readable prose.
 *
 * Deliberately crude: drop the non-content elements outright, turn block
 * boundaries into newlines, strip what is left, decode entities. The goal is
 * a body the model can extract claims from, not a faithful render.
 */
export function htmlToText(html) {
  let text = html;

  // Elements whose *content* is not prose. Chrome is the bulk of a modern
  // page: nav menus, headers, footers and sidebars can outweigh the article
  // itself, and every byte of them is prompt the model has to reason over.
  text = text.replace(/<(script|style|noscript|svg|iframe|template|form|nav|header|footer|aside)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  // Self-closing / void leftovers of the same family.
  text = text.replace(/<(script|style|noscript|svg|iframe)\b[^>]*\/?>/gi, ' ');
  // Comments and doctype.
  text = text.replace(/<!--[\s\S]*?-->/g, ' ');
  text = text.replace(/<!doctype[^>]*>/gi, ' ');

  // Block-level boundaries become newlines so paragraphs stay separate.
  text = text.replace(/<\s*br\s*\/?\s*>/gi, '\n');
  text = text.replace(/<\s*\/?\s*(p|div|section|article|aside|header|footer|nav|main|figure|figcaption|blockquote|pre|h[1-6]|li|ul|ol|tr|td|th|table|dl|dt|dd|hr)\b[^>]*>/gi, '\n');
  // Everything else: strip the tag, keep the text.
  text = text.replace(/<[^>]+>/g, ' ');

  text = decodeEntities(text);

  // Normalise whitespace: spaces and tabs collapse, blank lines collapse to one.
  text = text.replace(/[ \t\u00a0]+/g, ' ');
  text = text.replace(/ *\n */g, '\n');
  text = text.replace(/\n{3,}/g, '\n\n');
  return text.trim();
}

/**
 * The document's publication date, as YYYY-MM-DD, or null.
 *
 * Looked for in the standard places a publisher puts it, most reliable
 * first: the OpenGraph/article metadata, then JSON-LD, then a <time> element.
 * The metadata is preferred over <time> because <time> is used for all sorts
 * of things — "last updated", related-article dates, comment timestamps —
 * and on a reference page the first <time> is often the most recent edit
 * of a document that was first written years ago.
 */
export function extractPublishedAt(html) {
  if (!html) return null;

  const metaPatterns = [
    /<meta[^>]+property=["']article:published_time["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']article:published_time["']/i,
    /<meta[^>]+property=["']og:published_time["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+property=["']article:modified_time["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+itemprop=["']datePublished["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+name=["']date["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+name=["']publish-date["'][^>]+content=["']([^"']+)["']/i,
  ];
  for (const re of metaPatterns) {
    const m = html.match(re);
    if (m) {
      const iso = (m[1].match(/\d{4}-\d{2}-\d{2}/) || [])[0];
      if (iso) return iso;
    }
  }

  // JSON-LD datePublished.
  const jsonLd = html.match(/"datePublished"\s*:\s*"([^"]+)"/i);
  if (jsonLd) {
    const iso = (jsonLd[1].match(/\d{4}-\d{2}-\d{2}/) || [])[0];
    if (iso) return iso;
  }

  // A <time> element that is explicitly marked as the publication date.
  const labelled = html.match(/<time[^>]+datetime=["']([^"']+)["'][^>]*>/i);
  if (labelled) {
    const tag = html.match(/<time[^>]*>/i);
    const iso = (labelled[1].match(/\d{4}-\d{2}-\d{2}/) || [])[0];
    if (iso && tag && /publish|posted|entry|date/i.test(tag[0])) return iso;
  }

  return null;
}

/** The best available human-readable title for a document. */
export function extractTitle(html) {
  const og = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
  if (og) return decodeEntities(og[1]).trim();
  const ogRev = html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i);
  if (ogRev) return decodeEntities(ogRev[1]).trim();
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (title) return decodeEntities(title[1]).replace(/\s+/g, ' ').trim();
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  if (h1) return decodeEntities(h1[1]).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  return '';
}

/**
 * Fetch one URL and return its text.
 *
 * Never throws: a failed fetch is a normal outcome here (paywalls, blocks,
 * dead links), and the caller decides whether to fall back to the search
 * snippet or drop the story.
 */
export async function fetchArticle(url, { timeoutMs = DEFAULT_TIMEOUT_MS, maxChars = DEFAULT_MAX_CHARS } = {}) {
  const result = { url, ok: false, status: 0, text: '', title: '', publishedAt: null, error: null };

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    result.error = 'invalid url';
    return result;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    result.error = `unsupported protocol ${parsed.protocol}`;
    return result;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        'Accept': 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-GB,en;q=0.8',
      },
    });

    result.status = res.status;
    if (!res.ok) {
      result.error = `http ${res.status}`;
      return result;
    }

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const body = await res.text();

    if (contentType.includes('json')) {
      result.text = body.slice(0, maxChars);
    } else if (contentType.includes('html') || contentType.includes('xml') || contentType === '') {
      result.title = extractTitle(body);
      result.publishedAt = extractPublishedAt(body);
      result.text = htmlToText(body).slice(0, maxChars);
    } else {
      // Plain text, markdown, rss — use as-is.
      result.text = body.slice(0, maxChars);
    }

    if (!result.text.trim()) {
      result.error = 'empty body';
      return result;
    }

    result.ok = true;
    return result;
  } catch (error) {
    if (error?.name === 'AbortError') result.error = 'timeout';
    else result.error = error?.message || 'fetch failed';
    return result;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetch several URLs, keeping order and dropping the failures.
 * Returns only the successes.
 */
export async function fetchArticles(urls, options = {}) {
  const settled = await Promise.all(urls.map((u) => fetchArticle(u, options)));
  return settled.filter((r) => r.ok);
}

// Standalone preview
if (import.meta.url === `file://${process.argv[1]}`) {
  const urls = process.argv.slice(2);
  if (!urls.length) {
    console.error('Usage: node scripts/webfetch.js <url> [<url> ...]');
    process.exit(1);
  }
  const out = await fetchArticles(urls);
  for (const r of out) {
    console.log(``);
    console.log(`=== ${r.url}`);
    console.log(`   title: ${r.title || '(none)'}`);
    console.log(`   chars: ${r.text.length}`);
    console.log(r.text.slice(0, 1500));
  }
}
