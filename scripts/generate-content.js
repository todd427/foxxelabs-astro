#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadCorpusWindow, findDuplicate, appendUpdates, makeStory, vectorize, NEWS_DIR } from './dedupe.js';
import { classifySource } from '../src/lib/grounding.js';
import { fitsStory } from '../src/lib/timeline.js';
import {
  resolveSourceUrl, normalizeClaim, appendClaims, loadClaims,
  foldIncomingClaims, raiseConfidence, claimId,
} from './claims.js';
import {
  MODEL, MAX_TOKENS, makeClient, callWithRetry, extractJson, assertComplete,
} from './llm-client.js';
import { fetchArticle } from './webfetch.js';
import { freshDaysFor, isFresh, resolveSourceDate, urlDate } from './recency.js';
import { searchAll, SEARXNG_URL } from './search.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load configuration
const config = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'config.json'), 'utf-8')
);

// The client is built lazily. This module is imported by reverify-corpus.js
// (for verifyClaims), and importing it must not demand an API key — only
// actually calling the model should.
let _client = null;
function getClient() {
  if (!_client) _client = makeClient();
  return _client;
}

// Stage timing. The daily run is twelve topics across four model calls each,
// and when the job slows down you need to know WHICH stage moved: a slow
// search and a slow extraction have very different fixes.
let stageStart = Date.now();
const beginStage = () => { stageStart = Date.now(); };
const stageTime = () => `${((Date.now() - stageStart) / 1000).toFixed(1)}s`;

// Parse command line arguments
const args = process.argv.slice(2);
const contentType = args[0] || 'news';

const intervalFlagIndex = args.indexOf('--interval');
const intervalArg = intervalFlagIndex !== -1 ? args[intervalFlagIndex + 1] : 'daily';

const INTERVAL_DAYS = { daily: 1, weekly: 7, monthly: 30 };
const daysBack = INTERVAL_DAYS[intervalArg] ?? 1;

if (!INTERVAL_DAYS[intervalArg]) {
  console.warn(`⚠️  Unknown interval "${intervalArg}", defaulting to daily (1 day)`);
}

const specificTopic = args[1] && !args[1].startsWith('--') ? args[1] : undefined;

function getSourcesForTopic(topic) {
  const t = topic.toLowerCase();
  const { sources } = config;
  const relevant = [];

  if (/security|vulnerabilit|exploit|breach|hack|threat/.test(t)) relevant.push(...sources.security);
  if (/research|breakthrough|paper|arxiv|model release|llm|alignment|safety/.test(t)) relevant.push(...sources.research);
  if (/policy|regulation|governance|act|law|compliance|eu ai/.test(t)) relevant.push(...sources.policy);
  if (/cyberpsych|online behaviour|digital psychology|emoji|social media psychology/.test(t)) relevant.push(...sources.cyberpsychology);
  if (/industry|application|startup|investment|product|market/.test(t)) relevant.push(...sources.industry);

  if (relevant.length === 0) relevant.push(...sources.industry, ...sources.research);
  relevant.push(...sources.ireland_eu);

  return [...new Set(relevant)];
}

// Search is ours now, not the provider's. The model no longer holds a
// server-side search tool; it proposes queries, and SearXNG runs them.
// Two steps, both local: the model decides WHAT to look for, the search
// engine decides what exists.
const SEARCH_QUERIES = 4;         // queries per topic
const SEARCH_RESULTS = 14;        // results kept per topic
const VERIFY_QUERIES = 6;         // corroboration searches per article

// How far back a source may be dated and still count as news. See
// scripts/recency.js — the short version is that the search engine answers
// the QUERY, not the intent, and "the AI Act high-level summary" is a
// perfect answer to "EU AI Act enforcement" and not a news story at all.
const FRESH_DAYS_LIMIT = freshDaysFor(intervalArg);

/**
 * Is this story actually news?
 *
 * Decided from the cited source's own publication date. When the source
 * carries no date at all, the story has to earn it from its claims: a piece
 * about something that just happened can be undated and still be news, but
 * an undated reference page whose claims all describe the past is not.
 *
 * The default is "not news". A stale story published with today's date is a
 * credibility bug; a missed story is one absent article, and the corpus
 * already has a thousand of those to get by without.
 */
function judgeFreshness(sourceUrl, claims, sourceDates) {
  const resolved = resolveSourceDate({
    publishedAt: sourceDates?.get(sourceUrl)?.publishedAt ?? null,
    url: sourceUrl,
  });

  if (resolved.date) {
    return isFresh(resolved.date, FRESH_DAYS_LIMIT)
      ? { fresh: true, reason: `source dated ${resolved.date} (from the ${resolved.source})` }
      : { fresh: false, reason: `source dated ${resolved.date} (from the ${resolved.source}), outside the ${FRESH_DAYS_LIMIT}-day window` };
  }

  const dated = (claims || []).map((c) => c.event_date).filter(Boolean);
  if (!dated.length) {
    return { fresh: false, reason: 'the source carries no publication date and none of its claims is dated' };
  }
  const fresh = dated.filter((d) => isFresh(d, FRESH_DAYS_LIMIT));
  if (fresh.length) return { fresh: true, reason: `claim dated ${fresh[0]}` };
  return { fresh: false, reason: `the source carries no publication date and its claims date from ${dated[0]}, outside the ${FRESH_DAYS_LIMIT}-day window` };
}

/**
 * Ask the model what to look for.
 *
 * The model used to hold a server-side search tool and decide for itself
 * what to query. It cannot now — the search is ours — so it does the half
 * of the job that is a matter of judgement (which events, which bodies,
 * which sources) and SearXNG does the other half (what actually exists).
 */
async function proposeQueries(prompt, limit) {
  const response = await callWithRetry(() => getClient().complete({
    messages: [{ role: 'user', content: prompt }],
    maxTokens: 512,
    temperature: 0.3,
    jsonMode: true,
  }));
  assertComplete(response, 'query proposal');

  const parsed = extractJson(response, 'queries');
  const list = Array.isArray(parsed?.queries) ? parsed.queries : [];
  const clean = list
    .map((q) => String(q || '').trim())
    .filter((q) => q.length > 3 && q.length < 200)
    .slice(0, limit);
  return [...new Set(clean)];
}

async function searchForContent(topic, daysBack) {
  beginStage();
  console.log(`🔍 Searching for: ${topic}...`);

  // The recency window belongs in the instruction, not the query string —
  // "1 days" appended to every query polluted search terms.
  const searchQuery = specificTopic ? `${specificTopic} AI` : topic;

  const windowPhrase = daysBack === 1 ? '24 hours' : `${daysBack} days`;

  const topicSources = getSourcesForTopic(topic);
  const sourcesHint = topicSources.length
    ? `Prefer these sources where they cover the topic: ${topicSources.join(', ')}.`
    : '';

  const queryPrompt = `You plan web searches for a news pipeline that publishes AI and technology news.

TOPIC: ${searchQuery}
RECENCY: the past ${windowPhrase}

Give up to ${SEARCH_QUERIES} web search queries that would surface specific, substantive news articles about this topic. Not explainers of background, not opinion pieces, not listicles, not tutorials.

Each query should name something concrete that might have been announced: a product, a company, a report, a bill, a benchmark, a date. A query that names an event is worth ten that name a category.

Consider that these may have happened: a launch, a rule taking effect, a study being published, a funding round, an outage, a paper being released, a company changing its policy.
${sourcesHint}

OUTPUT JSON only, no prose:
{"queries": ["...", "..."]}
`;

  const queries = await proposeQueries(queryPrompt, SEARCH_QUERIES);

  // If the model returned nothing usable, fall back to the topic itself:
  // a thin topic is still worth one query.
  const toRun = queries.length ? queries : [searchQuery];

  const results = await searchAll(toRun, { limit: SEARCH_RESULTS, perQuery: 8 });

  console.log(`   ${toRun.length} quer(y/ies), ${results.length} result(s) in ${stageTime()}.`);
  if (queries.length === 0) console.warn('   ⚠️  model proposed no queries; fell back to the topic.');

  return { results, queries: toRun };
}

// ── Step 2: fetch-then-extract claims ────────────────────────────────────────
// The binding constraint upstream was grounding DEPTH: the writer only ever saw
// search snippets, never article bodies, so the mandated sections forced padding.
// Here we fetch the real article(s) behind the chosen result URLs and extract
// grounded claims-with-URLs from the FULL text. The writer then renders from the
// claims — structure follows claim count, not a fixed template.
//
// The fetch is LOCAL (scripts/webfetch.js). There is no provider to ask for
// article bodies any more, so the pipeline retrieves them in-process — and the
// grounding decision (fetched vs snippet) is made here rather than inferred
// from a provider's block types.
//
// Extraction is the accuracy-critical step — claim fidelity sets the ceiling for
// everything downstream — so it gets the most generous token budget we have.
const MAX_FETCH_URLS = 2;          // use the top 1-2 articles, not everything
const MAX_FETCH_CANDIDATES = 12;   // URLs worth trying before settling for 2
const MIN_ARTICLE_CHARS = 400;     // below this it is a stub, not an article

// Total source text handed to the extractor, across all sources.
//
// Article text is not uniform. English prose runs about 4.5 characters per
// token, but a page of code, a table of benchmark figures, or text with
// heavy punctuation runs nearer two. Sixteen thousand characters can be
// seven thousand tokens or eight and a half, and the second number does not
// leave room for the answer inside a 16K window.
const MAX_SOURCE_CHARS = 14000;

// Cap the claims one article pair may yield.
//
// The verifier has a BOUNDED search budget (a handful of web searches), and
// it is the trust gate: every claim it cannot corroborate gets dropped. Feed
// it 85 claims and 6 searches, and most are dropped for want of attention
// rather than for want of corroboration — a three-minute call that decides
// almost nothing. Twenty-four is the working size: enough for a
// well-structured article, small enough that each claim gets searched for.
const MAX_CLAIMS = 24;

/** Render one source block for the extraction prompt. */
function sourceBlock(src, index) {
  return `SOURCE ${index}
url: ${src.url}
title: ${src.title || '(untitled)'}
${src.snippet ? '(search snippet only — the article body could not be retrieved)' : ''}
---
${src.body}
---`;
}

function buildExtractPrompt(sources, grounding) {
  const blocks = sources.map(sourceBlock).join('\n\n');
  return `Extract the grounded factual claims from the source material below.

${blocks}

A claim is ONE self-contained assertion that a reader could fact-check against the source — a specific announcement, a data point, a stated prediction, a regulatory fact, or a piece of named analysis. Split compound sentences into separate claims. Do NOT include framing, transitions, or your own commentary.

Rules:
- Extract AT MOST ${MAX_CLAIMS} claims — the most significant and checkable ones. If the source contains more, keep the ones that carry a figure, a date, a named announcement or a stated consequence.
- Every claim MUST carry the exact source_url of the source it came from.
- Bind every figure to its stated scope; never merge facts from two different stories.
- Use ONLY facts stated in the source material. Do not add background knowledge.
${grounding === 'snippet'
  ? '- These are search snippets, not full articles. Extract only what is explicitly written there, and keep the claims narrow.'
  : '- These are full article bodies. Extract the specific, checkable facts.'}
- confidence — read this carefully:
  - "official" ONLY if the source URL is the authoritative body ITSELF making the announcement (europa.eu for an EU law, a company's own blog for its own product, the researcher's own paper). A news outlet, newsletter, law-firm summary, explainer site or commentary blog is NEVER official, no matter how precisely it quotes the original.
  - "corroborated" only if the source text itself cites a second, independent source for that fact.
  - "single-source" is the default for everything else.

OUTPUT JSON only, no prose:
{
  "claims": [
    {
      "statement": "one self-contained factual assertion",
      "claim_type": "announcement|data-point|prediction|regulatory-fact|analysis",
      "entities": ["Org", "Product", "Standard", "€7M"],
      "source_url": "https://exact-source-url",
      "source_name": "Publisher name",
      "event_date": "YYYY-MM-DD or null",
      "confidence": "single-source|corroborated|official"
    }
  ]
}`;
}

async function fetchAndExtractClaims(searchResult, topic) {
  beginStage();
  console.log(`📄 Fetching sources and extracting claims...`);
  const { results } = searchResult;

  // Try the most promising URLs first. A result whose search snippet carries
  // real text is usually the article itself rather than a publisher homepage.
  //
  // Ordering is ours, not the search engine's. SearXNG ranks by whatever its
  // engines thought, and for a policy or product topic that ranking puts an
  // evergreen reference page (a summary, a deadlines table, a FAQ) above
  // this morning's announcement. Taking the first six in that order means
  // the fresh article sitting at position seven is never fetched at all.
  //
  // So: dated-and-fresh first, then undated (a maybe — judged on its page
  // metadata later), and dated-and-stale dropped outright. Most news sites
  // put the publication date in the permalink, so the first group is large.
  const dated = results.map((r) => ({ r, d: urlDate(r.url) }));
  const candidates = [
    ...dated.filter((x) => x.d && isFresh(x.d, FRESH_DAYS_LIMIT)).map((x) => x.r),
    ...dated.filter((x) => !x.d).map((x) => x.r),
  ].slice(0, MAX_FETCH_CANDIDATES);
  if (!candidates.length) {
    console.log('   no search results to fetch.');
    return { claims: [], grounding: 'snippet' };
  }

  const fetched = await Promise.all(candidates.map((c) => fetchArticle(c.url)));
  const okFetched = fetched.filter((f) => f.ok && f.text.length >= MIN_ARTICLE_CHARS);
  const errCodes = fetched.filter((f) => !f.ok).map((f) => f.error);
  console.log(`   ${okFetched.length}/${fetched.length} URL(s) retrieved in ${stageTime()}` +
    (errCodes.length ? ` (errors: ${[...new Set(errCodes)].join(', ')})` : '') + '.');

  // Which sources to extract from — decided by date evidence first, length
  // second.
  //
  // Length was the old rule, and it was wrong about the thing that matters.
  // The longest body is often the publisher's front page or a roundup
  // ("eight things OpenAI did this month"), which is a long body and a
  // terrible source: it mixes several stories together, it usually carries
  // no publication date, and it cannot be cited as one article. The article
  // you want is the one published this morning, and it is often shorter.
  //
  // So: fetch a wider pool, then rank it by what each page says about when
  // it was published — the article's own metadata, or a date in its URL.
  // Fresh first, then undated (judged on their claims later), and dated-but-
  // stale dropped outright.
  const scored = okFetched.map((f) => {
    const resolved = resolveSourceDate({ publishedAt: f.publishedAt, url: f.url });
    return { f, date: resolved.date };
  });

  const fresh = scored.filter((x) => x.date && isFresh(x.date, FRESH_DAYS_LIMIT));
  const undated = scored.filter((x) => !x.date);
  const staleCount = scored.length - fresh.length - undated.length;

  const usable = [
    ...fresh.sort((a, b) => b.date.localeCompare(a.date)),
    ...undated.sort((a, b) => b.f.text.length - a.f.text.length),
  ].slice(0, MAX_FETCH_URLS).map((x) => x.f);

  if (fresh.length || staleCount) {
    console.log(`   ${fresh.length} fresh-dated, ${undated.length} undated, ${staleCount} stale source(s).`);
  }

  // Fall back to the search snippets when no body could be retrieved at all
  // — a paywall, a 403, a block. Those claims are still grounded in a real
  // returned URL, but claims.js holds them to single-source because we never
  // saw the body.
  //
  // That fallback is for pages we could not READ. It is not for pages we
  // read and found old: if every source we retrieved carries a date outside
  // the window, there is no news here, and falling back to the snippets
  // would only produce a weaker version of the same stale story.
  if (!usable.length && okFetched.length) {
    console.log(`   every retrieved source is outside the ${FRESH_DAYS_LIMIT}-day window — nothing to publish.`);
    return { claims: [], grounding: 'stale', sourceDates: new Map() };
  }

  const grounding = usable.length ? 'fetched' : 'snippet';
  const sources = usable.length
    ? usable.map((f) => ({ url: f.url, title: f.title, body: f.text, snippet: false }))
    : candidates.slice(0, MAX_FETCH_URLS).map((c) => ({
        url: c.url, title: c.title, body: c.content, snippet: true,
      }));

  // Each source's own publication date, for the freshness gate downstream.
  const sourceDates = new Map();
  for (const f of usable) sourceDates.set(f.url, { publishedAt: f.publishedAt });

  // Trim the sources to fit the prompt budget, longest first — a truncated
  // second source costs less than a truncated first one.
  const totalChars = sources.reduce((n, s) => n + s.body.length, 0);
  if (totalChars > MAX_SOURCE_CHARS) {
    let budget = MAX_SOURCE_CHARS;
    for (const s of sources) {
      const share = Math.min(s.body.length, budget);
      s.body = s.body.slice(0, share);
      budget -= share;
    }
    console.log(`   source text trimmed from ${totalChars} to ${MAX_SOURCE_CHARS} chars.`);
  }

  const extractPrompt = buildExtractPrompt(sources, grounding);
  console.log(`   extracting from ${sources.length} source(s), ${extractPrompt.length} chars…`);

  const response = await callWithRetry(() => getClient().complete({
    messages: [{ role: 'user', content: extractPrompt }],
    maxTokens: MAX_TOKENS,
    temperature: 0.2,
    jsonMode: true,
  }));
  assertComplete(response, 'claim extraction');

  const parsed = extractJson(response, 'claims');
  const all = Array.isArray(parsed?.claims) ? parsed.claims : [];
  if (!all.length) {
    console.warn('   ⚠️  claim JSON did not parse; treating as zero claims.');
  }
  // Enforce the cap even if the model ignored the instruction: the verifier's
  // search budget is the binding constraint, not the article's length.
  const raw = all.slice(0, MAX_CLAIMS);
  if (all.length > raw.length) {
    console.log(`   ${all.length} claims extracted, keeping the first ${raw.length}.`);
  }

  // A claim's source must resolve to a URL we actually fetched or the search
  // returned; with exactly one source we can attribute an unlabelled claim.
  const validUrls = new Set([...results.map((r) => r.url), ...usable.map((f) => f.url)]);
  const fallbackUrl = sources.length === 1 ? sources[0].url : null;
  const observedDate = new Date().toISOString().split('T')[0];
  const claims = raw
    .map((c) => normalizeClaim(c, { grounding, validUrls, observedDate, fallbackUrl }))
    .filter(Boolean);

  console.log(`   fetched ${usable.length}/${fetched.length} URL(s)` +
    (errCodes.length ? ` (errors: ${[...new Set(errCodes)].join(', ')})` : '') +
    ` → ${claims.length} claim(s) [${grounding}] in ${stageTime()}.`);

  return { claims, grounding, sourceDates };
}

// ── Step 2.5: independent verification ───────────────────────────────────────
// Grounding proves a claim came from a real URL — it does NOT prove the URL is
// telling the truth. The "Gemini 2.0 = 10M tokens / Claude 3.7" fabrication
// entered exactly here: a junk newsletter STATED those falsehoods and the
// extractor faithfully captured them, so they passed the URL-grounding gate
// identically to a fact from a vendor's own newsroom. This pass re-searches
// each claim for INDEPENDENT corroboration on a different domain and drops
// anything that is neither primary-sourced nor independently confirmed. It is
// deliberately conservative: when in doubt, drop — a missing article beats a
// false one.
const VERIFY_MODEL = MODEL;        // one local model does everything now

function hostOf(u) {
  try { return new URL(u).host.replace(/^www\./, ''); } catch { return ''; }
}

export async function verifyClaims(claims, topic) {
  if (!claims.length) return { kept: [], results: [] };
  beginStage();
  console.log(`🔎 Verifying ${claims.length} claim(s) against independent sources...`);

  const review = claims.map((c, i) => ({
    index: i,
    statement: c.statement,
    source_name: c.source_name,
    source_domain: hostOf(c.source_url),
    claim_type: c.claim_type,
  }));

  // ── Step 1: decide what to look for ──
  // The model used to hold a search tool and do this itself. It cannot now,
  // so it does the part that is judgement (which claims are worth checking
  // and how to phrase the lookup) and the search engine does the rest.
  const queryPrompt = `You plan corroboration searches for a fact-checking desk.

CLAIMS (each with the domain it came from):
${JSON.stringify(review, null, 2)}

Give up to ${VERIFY_QUERIES} web search queries that would find INDEPENDENT corroboration — a credible source on a DIFFERENT domain than the original — for the claims above.

Rules:
- One query per claim you most want corroborated; cover the most checkable facts first (figures, dates, named announcements).
- A query should name the specific fact, not the topic: "EU AI Act fine 3% global turnover" beats "EU AI Act".
- Do NOT include the original domain in the query — you are looking for a DIFFERENT source.

OUTPUT JSON only, no prose:
{"queries": ["...", "..."]}`;

  const queries = await proposeQueries(queryPrompt, VERIFY_QUERIES);
  const toRun = queries.length
    ? queries
    : review.slice(0, 3).map((c) => c.statement);

  // ── Step 2: search ──
  const candidates = await searchAll(toRun, { limit: 24, perQuery: 8 });

  // A source is not independent if it is the one the claim came from. Those
  // are dropped before the model sees them: showing a judge its own source
  // and asking it to ignore it is a weaker guarantee than removing it.
  const sourceDomains = new Set(review.map((r) => r.source_domain).filter(Boolean));
  const independent = candidates.filter((c) => !sourceDomains.has(hostOf(c.url)));

  console.log(`   ${toRun.length} corroboration quer(y/ies), ${independent.length} independent candidate(s) in ${stageTime()}.`);

  // ── Step 3: judge ──
  const candidateBlock = independent.length
    ? independent.map((c, i) => `[${i}] ${hostOf(c.url)} — ${c.title}\n    ${c.url}\n    ${String(c.content).slice(0, 300)}`).join('\n')
    : '(no independent candidates were found — every claim below that has no primary source is uncorroborated)';

  const verifyPrompt = `You are a fact-checking editor deciding which claims are safe to publish. Below are claims extracted from a single source article, each with an index, the statement, and the domain it came from.

CLAIMS:
${JSON.stringify(review, null, 2)}

CANDIDATE CORROBORATION FOUND BY WEB SEARCH (independent sources — each on a different domain from the original):
${candidateBlock}

For EACH claim, classify it:

- "primary": the ORIGINAL source is itself the authoritative body for this fact — a company announcing its own product on its own site, a regulator stating its own regulation, researchers describing their own paper. A marketing blog, newsletter, SEO/aggregator site, or "AI tools" listicle is NEVER primary.
- "corroborated": at least one candidate ABOVE states the same fact. Give that candidate's URL as corroborating_url.
- "uncorroborated": no candidate states the fact and the original source is not authoritative for this claim.
- "contradicted": a candidate conflicts with the claim — a wrong figure, a product/version that does not exist, a wrong date.

For any "contradicted" verdict, also rate its severity:
- "substantive": the contradiction guts the claim — a core fact is false, a named product/event/entity does not exist, or a headline statistic is materially wrong (off by more than a rounding error).
- "minor": the claim is essentially right but a detail is off — a date wrong by a day or two, a name/version imprecision, a figure off by a small margin, or two sources mildly disagreeing.
For any non-contradicted verdict, severity is null.

Be strict. Hallucinated specifics — a model version no primary source confirms, a capability or statistic no one else reports — must be "uncorroborated" or "contradicted". When genuinely uncertain, choose "uncorroborated", never "primary". A candidate only corroborates a claim if it states THE SAME FACT, not a neighbouring one.

OUTPUT JSON only, no prose:
{
  "verdicts": [
    { "index": 0, "verdict": "primary|corroborated|uncorroborated|contradicted", "severity": "substantive|minor|null", "corroborating_url": "https://... or null", "note": "one short reason" }
  ]
}`;

  const response = await callWithRetry(() => getClient().complete({
    messages: [{ role: 'user', content: verifyPrompt }],
    maxTokens: MAX_TOKENS,
    temperature: 0.2,
    jsonMode: true,
  }));
  assertComplete(response, 'verification');

  const verdicts = extractJson(response, 'verdicts')?.verdicts ?? null;

  // Graceful degrade: if the verifier output is unusable, neither nuke the whole
  // run nor wave junk through — keep only claims extraction already rated above
  // single-source (i.e. official/corroborated), drop the rest.
  if (!Array.isArray(verdicts)) {
    console.warn('   ⚠️  verification output unparseable — falling back to confidence ≥ corroborated only.');
    const results = claims.map((c) => ({
      claim: c,
      verdict: c.confidence !== 'single-source' ? 'corroborated' : 'unverified',
      note: 'verifier output unparseable — confidence fallback',
      corroborating_url: null,
    }));
    const kept = claims.filter((c) => c.confidence !== 'single-source');
    console.log(`   kept ${kept.length}/${claims.length} (fallback).`);
    return { kept, results };
  }

  const byIndex = new Map(verdicts.map((v) => [v.index, v]));
  const kept = [];
  const results = [];
  let contradicted = 0;
  claims.forEach((c, i) => {
    const v = byIndex.get(i);
    const verdict = v?.verdict ?? 'uncorroborated';
    results.push({
      claim: c, verdict,
      severity: verdict === 'contradicted' ? (v?.severity ?? 'substantive') : null,
      note: v?.note ?? null,
      corroborating_url: v?.corroborating_url ?? null,
    });
    switch (verdict) {
      case 'primary':
        kept.push(c);
        break;
      case 'corroborated':
        // An independent source confirmed it — reflect that in the stored confidence.
        kept.push({ ...c, confidence: raiseConfidence(c.confidence) });
        break;
      case 'contradicted':
        contradicted++;
        console.warn(`   ⚠️  CONTRADICTED & dropped: "${c.statement.slice(0, 90)}"` +
          (v?.note ? ` — ${v.note}` : ''));
        break;
      default: // uncorroborated or missing verdict → drop (conservative)
        break;
    }
  });

  const dropped = claims.length - kept.length;
  console.log(`   kept ${kept.length}/${claims.length}, dropped ${dropped}` +
    (contradicted ? ` (${contradicted} contradicted)` : '') +
    ` in ${stageTime()}.`);
  return { kept, results };
}

async function generateNewsPost(claims, topic) {
  beginStage();
  console.log(`✍️  Rendering post from ${claims.length} claim(s)...`);

  const topicSources = getSourcesForTopic(topic);
  const sourcesNote = topicSources.length
    ? `Preferred sources where the claims include them: ${topicSources.join(', ')}.`
    : '';

  // Render strictly from the extracted claims — the claims ARE the grounding, so
  // there is no search replay and no way to introduce an ungrounded fact. The
  // dedupe gate downstream (dedupe.js) handles near-duplicate stories.
  const claimsBlock = JSON.stringify(
    claims.map(({ statement, claim_type, entities, source_url, source_name, event_date, confidence }) =>
      ({ statement, claim_type, entities, source_url, source_name, event_date, confidence })),
    null, 2);

  const prompt = `Write a Foxxe Labs news post STRICTLY from the verified claims below. Every figure, name, date, and quote in your post must trace to one of these claims. Do NOT add any fact, figure, or attribution that is not in the claims.

VERIFIED CLAIMS:
${claimsBlock}

REQUIREMENTS:
- Title: clear, specific headline drawn from the most significant claim
- Description: one compelling sentence (120-160 chars)
- Category: choose from: ${config.newsCategories.join(', ')}
- Tags: 2-4 relevant tags
- Significance: "high" | "medium" | "low" by industry impact
- Entities: the canonical orgs/people/products/standards across the claims
- Irish/EU angle: true if the claims show direct Ireland/EU relevance, else false
- sourceUrl: the source_url of the single most significant claim
- Content: structure and length FOLLOW the claims. Many claims → as many ## sections
  as the material warrants; few claims → a tight brief of a paragraph or two. Do NOT
  pad, do NOT manufacture an "Open Questions" or "Implications" section, and do NOT
  speculate beyond the claims. Lead with the most significant claim; keep distinct
  stories clearly separated and never merge their figures or attributions.
- Tone: ${config.style.tone}
- Approach: ${config.style.approach}
- ${sourcesNote}

OUTPUT FORMAT (JSON only, no other text):
{
  "title": "...",
  "description": "...",
  "category": "...",
  "tags": ["tag1", "tag2"],
  "source": "Primary source name",
  "sourceUrl": "https://...",
  "significance": "high|medium|low",
  "entities": ["Entity1", "Entity2"],
  "irish_eu_angle": true,
  "content": "Full markdown content"
}`;

  const response = await callWithRetry(() => getClient().complete({
    messages: [{ role: 'user', content: prompt }],
    maxTokens: MAX_TOKENS,
    temperature: 0.4,
    jsonMode: true,
  }));
  assertComplete(response, 'post rendering');

  const post = extractJson(response, 'title');
  if (!post) throw new Error('Failed to extract JSON from response');

  // Bind sourceUrl to a claim's source_url — those are already real fetched URLs.
  const claimUrls = new Set(claims.map((c) => c.source_url));
  const validUrl = resolveSourceUrl(post.sourceUrl, claimUrls)
    ?? (claims[0] ? claims[0].source_url : null);
  if (post.sourceUrl && !resolveSourceUrl(post.sourceUrl, claimUrls)) {
    console.warn(`   ⚠️  sourceUrl "${post.sourceUrl}" not among claim sources — using lead claim's source.`);
  }
  post.sourceUrl = validUrl;

  if (post.sourceUrl) {
    const sourceLabel = post.source || post.sourceUrl;
    post.content += `\n\n---\n**Source:** [${sourceLabel}](${post.sourceUrl})`;
  }

  console.log(`   rendered in ${stageTime()}.`);
  return post;
}

async function generateResourcePost(topic) {
  console.log(`✍️  Generating resource post on: ${topic}...`);

  const topicSources = getSourcesForTopic(topic);
  const sourcesNote = topicSources.length
    ? `Prioritise and cite these sources where available: ${topicSources.join(', ')}.`
    : '';

  const prompt = `Create a comprehensive resource post on "${topic}" for Foxxe Labs following this structure:

REQUIREMENTS:
- Title: Clear, descriptive
- Description: One compelling sentence
- Category: Choose from: ${config.resourceCategories.join(', ')}
- Tags: 3-5 relevant tags
- Reading time: Estimate (e.g., "12 min read")
- Further reading: 3-5 quality sources with URLs — ${sourcesNote}

CONTENT: Write a substantive guide grounded in the search results. Let the depth of
your sources set the length and the sections — do not pad to a target word count and
do not invent claims to fill a section. These headings are a menu, not a checklist;
use the ones the material supports and drop the rest:
  Why This Matters · The Map (framework/taxonomy) · Practical Uses ·
  Tradeoffs & Failure Modes · What Changed Recently · What to Watch Next · Foxxe Take

TONE: ${config.style.tone}

Output as JSON:
{
  "title": "...",
  "description": "...",
  "category": "...",
  "tags": [...],
  "readingTime": "...",
  "furtherReading": [{"title": "...", "url": "...", "source": "..."}],
  "content": "Full markdown content"
}`;

  // A resource post is grounded in reading, so it needs sources before it
  // can be written. The model proposes the queries; SearXNG runs them; the
  // results go into the prompt as the material to write from.
  const queryPrompt = `You plan web searches for a guide that will be published by Foxxe Labs.

TOPIC: ${topic}

Give up to ${SEARCH_QUERIES} web search queries that would surface authoritative, substantive sources for a guide on that topic. Prefer primary sources, official documentation, research papers and in-depth reporting over listicles and SEO pages.
${sourcesNote}

OUTPUT JSON only, no prose:
{"queries": ["...", "..."]}
`;

  const queries = await proposeQueries(queryPrompt, SEARCH_QUERIES);
  const toRun = queries.length ? queries : [topic];

  const results = await searchAll(toRun, { limit: 12, perQuery: 6 });
  const sourcesBlock = results.length
    ? results.map((r) => `- ${r.title}\n  ${r.url}\n  ${String(r.content || '').slice(0, 300)}`).join('\n')
    : '(no search results were found)';

  const response = await callWithRetry(() => getClient().complete({
    messages: [{ role: 'user', content: `${prompt}\n\nSEARCH RESULTS:\n${sourcesBlock}` }],
    maxTokens: MAX_TOKENS,
    temperature: 0.4,
    jsonMode: true,
  }));
  assertComplete(response, 'resource rendering');

  const post = extractJson(response, 'title');
  if (!post) throw new Error('Failed to extract JSON from response');

  return post;
}

function createMarkdownFile(postData, type) {
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];

  const slug = postData.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  let frontmatter = `---
title: "${postData.title}"
description: "${postData.description}"
publishDate: ${dateStr}
category: "${postData.category}"
tags: [${postData.tags.map(t => `"${t}"`).join(', ')}]`;

  if (type === 'news') {
    if (postData.source)    frontmatter += `\nsource: "${postData.source}"`;
    if (postData.sourceUrl) frontmatter += `\nsourceUrl: "${postData.sourceUrl}"`;
    if (postData.significance) frontmatter += `\nsignificance: "${postData.significance}"`;
    if (Array.isArray(postData.entities) && postData.entities.length) {
      const ents = postData.entities.map(e => `"${String(e).replace(/"/g, "'")}"`).join(', ');
      frontmatter += `\nentities: [${ents}]`;
    }
    if (typeof postData.irish_eu_angle === 'boolean') {
      frontmatter += `\nirishEuAngle: ${postData.irish_eu_angle}`;
    }
    frontmatter += `\nupdates: []`;
  } else if (type === 'resource') {
    if (postData.readingTime) frontmatter += `\nreadingTime: "${postData.readingTime}"`;
    if (postData.furtherReading?.length) {
      frontmatter += `\nfurtherReading:`;
      postData.furtherReading.forEach(item => {
        frontmatter += `\n  - title: "${item.title}"`;
        frontmatter += `\n    url: "${item.url}"`;
        if (item.source) frontmatter += `\n    source: "${item.source}"`;
      });
    }
  }

  // A news item must cite a specific article. A fetched URL can still be a
  // homepage or a section index (anthropic.com/news), which is how ungrounded
  // items reached the site. Same rule as src/lib/grounding.js (which also hides
  // such items at build time): write them as drafts — never published, but kept
  // in the dedupe corpus so the gate remembers the story and does not
  // regenerate it.
  const ungrounded = type === 'news' ? classifySource(postData.sourceUrl) : null;
  if (ungrounded) {
    console.warn(`   ⚠️  sourceUrl is ${ungrounded} (${postData.sourceUrl ?? 'none'}) — writing as draft, not publishing.`);
  }
  frontmatter += `\ndraft: ${ungrounded ? 'true' : 'false'}\n---\n\n`;

  const fullContent = frontmatter + postData.content;
  const outputDir = path.join(__dirname, '..', 'src', 'content', type);

  // Deterministic collision handling. With the dedupe gate upstream, a genuine
  // collision here means a distinct story that happens to share a slug — so
  // increment rather than stamping with Date.now() (which silently accumulated
  // near-duplicate twins under the old code).
  let finalSlug = slug;
  let outputPath = path.join(outputDir, `${finalSlug}.md`);
  let n = 2;
  while (fs.existsSync(outputPath)) {
    finalSlug = `${slug}-${n++}`;
    outputPath = path.join(outputDir, `${finalSlug}.md`);
  }

  fs.writeFileSync(outputPath, fullContent);
  console.log(`✅ Created: ${finalSlug}.md`);
  return finalSlug;
}

async function main() {
  console.log('🚀 Foxxe Labs Content Generator\n');
  console.log(`🤖 Model: ${MODEL} (local vLLM) · 🔎 Search: ${SEARXNG_URL}\n`);

  if (contentType === 'resource') {
    const topic = specificTopic || 'AI security best practices';
    console.log(`📝 Generating resource post on: ${topic}\n`);

    try {
      const postData = await generateResourcePost(topic);
      const slug = createMarkdownFile(postData, 'resource');

      console.log('\n✨ Done!');
      console.log(`📄 Review the draft at: src/content/resources/${slug}.md`);
    } catch (error) {
      console.error('❌ Error generating resource:', error.message);
      process.exit(1);
    }

  } else if (contentType === 'news') {
    console.log(`📰 Searching for AI news from the past ${daysBack} day(s) [${intervalArg}]...\n`);

    // Story-identity gate: load existing stories within the dedupe window once.
    // Each candidate is checked against this set (plus stories created earlier
    // in THIS run) so persistent slow-moving stories fold into one timeline
    // instead of being regenerated as near-duplicate articles every cycle.
    const corpus = loadCorpusWindow();
    if (corpus.length) {
      console.log(`🗂️  Dedupe window: ${corpus.length} existing stories in scope\n`);
    }

    // Claim-identity index for the dedupe gate: slug -> that story's claims. Built
    // once, kept in sync as this run creates/folds, so the gate can match on shared
    // event-claims (the brief's primary signal) before falling back to lexical.
    const claimsByStory = new Map();
    for (const cl of loadClaims()) {
      if (!cl.story_id) continue;
      if (!claimsByStory.has(cl.story_id)) claimsByStory.set(cl.story_id, []);
      claimsByStory.get(cl.story_id).push(cl);
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const topics = specificTopic ? [specificTopic] : config.topics;
    const created = [];
    const folded = [];
    const failed = [];

    for (const topic of topics) {
      try {
        const searchResults = await searchForContent(topic, daysBack);

        // Capture deep: fetch the real article(s) and extract grounded claims.
        const { claims: rawClaims, sourceDates } = await fetchAndExtractClaims(searchResults, topic);
        if (!rawClaims.length) {
          // Novelty-by-construction: no grounded claims → no article. This is the
          // structural cure for "no major releases" filler — we render only when
          // there is real captured substance, never to fill the cycle.
          console.log(`↳ No grounded claims for "${topic}" — nothing to publish (no padding).`);
          continue;
        }

        // Trust gate: drop claims that are neither primary-sourced nor
        // independently corroborated. This is the gate the fabricated
        // 10M-token / "Claude 3.7" article would never have passed.
        const { kept: claims } = await verifyClaims(rawClaims, topic);
        if (!claims.length) {
          console.log(`↳ No claims survived verification for "${topic}" — nothing to publish.`);
          continue;
        }

        // Render from verified capture.
        const postData = await generateNewsPost(claims, topic);

        // Freshness gate, run on the source the post actually cites — the
        // model chooses which claim leads, so that is the source the reader
        // will be sent to.
        const freshness = judgeFreshness(postData.sourceUrl, claims, sourceDates);
        if (!freshness.fresh) {
          console.log(`↳ Skipping "${postData.title}" — ${freshness.reason}.`);
          continue;
        }
        console.log(`   freshness ok — ${freshness.reason}.`);

        const candidate = makeStory({
          title:       postData.title,
          description: postData.description,
          content:     postData.content,
          entities:    Array.isArray(postData.entities) ? postData.entities : [],
        });

        const hit = findDuplicate(candidate, corpus, { claims, claimsByStory });
        if (hit) {
          // Step 3: a hit folds NOVEL claims into the story's timeline; claims the
          // story already states are CORROBORATION — they raise confidence (via an
          // append-only superseding claim) rather than cluttering the timeline.
          const storyClaims = claimsByStory.get(hit.match.slug) || [];
          const { novel: rawNovel, corroborating } = foldIncomingClaims(claims, storyClaims);
          // A research run gathers claims about the whole topic; only those that
          // name this story's headline entities belong on its timeline, and at
          // most FOLD_CAP per run (src/lib/timeline.js). Without this, broad
          // stories became attractors holding hundreds of off-topic notes.
          const FOLD_CAP = 3;
          const novel = rawNovel.filter((c) => fitsStory(c.statement, hit.match)).slice(0, FOLD_CAP);
          if (rawNovel.length > novel.length) {
            console.log(`   ↳ ${rawNovel.length - novel.length} novel claim(s) not about "${hit.match.slug}" — not folded.`);
          }

          const toPersist = novel.map((c) => ({ ...c, story_id: hit.match.slug }));
          for (const { incoming, matched } of corroborating) {
            const raised = raiseConfidence(matched.confidence);
            if (raised === matched.confidence) continue; // already corroborated/official — no clutter
            toPersist.push({
              ...incoming,
              story_id:   hit.match.slug,
              confidence: raised,
              supersedes: matched.id,
              id:         claimId(incoming.statement, incoming.source_url),
            });
          }
          appendClaims(toPersist);
          // Keep the in-run claim index current so a later topic can match these.
          if (toPersist.length) claimsByStory.set(hit.match.slug, [...storyClaims, ...toPersist]);

          if (novel.length) {
            appendUpdates(
              hit.match.file,
              novel.map((c) => ({ note: c.statement, sourceUrl: c.source_url })),
              todayStr,
            );
          }
          console.log(`↳ Duplicate of "${hit.match.slug}" [${hit.reason}] ` +
            `(c=${hit.score.combined.toFixed(2)} e=${hit.score.ent.toFixed(2)} t=${hit.score.txt.toFixed(2)}) ` +
            `— ${novel.length} novel claim(s) folded, ${corroborating.length} corroborating.`);
          folded.push(hit.match.slug);
          continue;
        }

        const slug = createMarkdownFile(postData, 'news');
        const newClaims = claims.map((c) => ({ ...c, story_id: slug }));
        appendClaims(newClaims);
        claimsByStory.set(slug, newClaims);   // matchable by later topics this run
        created.push(slug);

        // Make this run's new story immediately matchable by later topics
        // (vectorised against the corpus IDF so cosine is comparable).
        corpus.push(vectorize({
          file:        path.join(NEWS_DIR, `${slug}.md`),
          slug,
          title:       postData.title,
          description: postData.description,
          content:     postData.content,
          entities:    candidate.entities,
          publishDate: todayStr,
        }, corpus));
      } catch (error) {
        console.error(`❌ Error with topic "${topic}":`, error.message);
        failed.push({ topic, message: error.message });
      }
    }

    console.log(`\n✨ Done! ${created.length} new article(s), ${folded.length} folded into existing timelines.`);
    if (created.length) console.log('📄 New drafts in: src/content/news/');
    if (failed.length) console.error(`⚠️  ${failed.length} of ${topics.length} topic(s) failed.`);

    // Every topic threw and nothing came out: that is a broken run, not a quiet
    // news day, and it must not report success. Exiting 0 here is exactly how a
    // revoked provider API key ran green for seven days (2026-09-05 to 09-11)
    // while writing no articles at all.
    if (failed.length === topics.length && !created.length && !folded.length) {
      console.error(`❌ Every topic failed (${failed[0].message}) — failing the run.`);
      process.exit(1);
    }

  } else {
    console.error('❌ Invalid content type. Use "news" or "resource"');
    console.log('\nUsage:');
    console.log('  npm run generate-news');
    console.log('  npm run generate-resource "topic name"');
    process.exit(1);
  }
}

// Only run the generator when invoked directly — importing this module (e.g.
// reverify-corpus.js reusing verifyClaims) must not kick off a generation run.
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(error => {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  });
}
