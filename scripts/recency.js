/**
 * recency.js — is this actually news?
 *
 * The search engine used to be a hosted provider's server-side web_search
 * tool, and recency was somebody else's problem: the tool was asked for
 * recent things and returned recent things. SearXNG has no such contract.
 * It returns what matches the query, ranked by its own engines — so a search
 * for "EU AI Act enforcement" happily returns the AI Act's high-level summary
 * page and a deadlines reference table, both of which are evergreen and
 * both of which are perfectly good ANSWERS to the query and completely wrong
 * as NEWS.
 *
 * That failure is quiet. The article reads well, the claims are accurate,
 * the source URL is real and specific. The only wrong thing about it is that
 * it is not from this week — and nothing downstream can tell. It gets
 * published with today's date, and a 2025 explainer becomes a 2026 headline.
 *
 * So freshness is decided here, from the article's own publication date:
 *
 *   1. the page's metadata (article:published_time, datePublished, <time>)
 *   2. a date in the URL path (/2026/11/16/…)
 *   3. the date the search engine reported
 *
 * and a story whose source we cannot place in time is NOT treated as fresh.
 * The default is "not news" because the cost of each error is lopsided: a
 * stale story published as today is a credibility bug, while a missed story
 * is one absent article.
 */

/**
 * How far back a source may be dated and still count as news for the
 * interval being generated.
 *
 * These are deliberately wider than the nominal window. A "daily" run wants
 * the last 24 hours, but a story published two days ago that nobody covered
 * yesterday is still news today, and a strict 24-hour cut turns ordinary
 * weekends into empty days. The wider bound still excludes the failure mode
 * that matters: a months-old explainer, a reference page, a background piece.
 */
export const FRESH_DAYS = { daily: 3, weekly: 14, monthly: 45 };

export function freshDaysFor(interval) {
  return FRESH_DAYS[interval] ?? FRESH_DAYS.daily;
}

const ISO_DATE = /(\d{4})-(\d{2})-(\d{2})/;

/**
 * Pull a YYYY-MM-DD date out of a string, or null.
 *
 * Accepts a bare date, an ISO timestamp, or a date with the time after it.
 * Returns null for anything it cannot read as a real calendar date — a
 * malformed one (2026-13-45) is rejected rather than silently becoming NaN.
 */
export function parseDate(value) {
  if (!value) return null;
  const m = String(value).match(ISO_DATE);
  if (!m) return null;
  const [, y, mo, d] = m;
  const year = Number(y);
  const month = Number(mo);
  const day = Number(d);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const iso = `${y}-${mo}-${d}`;
  const parsed = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
    return null;   // e.g. 2026-02-31, which Date would roll over
  }
  return iso;
}

/**
 * A date carried in the URL path — /2026/11/16/slug or /2026-11-16/slug.
 *
 * A large share of news sites put the publication date in the permalink, so
 * this is a useful fallback when the page itself exposes no metadata.
 */
export function urlDate(url) {
  if (!url) return null;
  let pathname;
  try { pathname = new URL(url).pathname; } catch { return null; }
  const dashed = pathname.match(/\/(\d{4})-(\d{2})-(\d{2})(?:\/|[-_])/);
  if (dashed) return parseDate(`${dashed[1]}-${dashed[2]}-${dashed[3]}`);
  const slashed = pathname.match(/\/(\d{4})\/(\d{2})\/(\d{2})(?:\/|\b)/);
  if (slashed) return parseDate(`${slashed[1]}-${slashed[2]}-${slashed[3]}`);
  return null;
}

/**
 * The best available publication date for a source, and where it came from.
 * @returns {{date: string|null, source: 'page'|'url'|'search'|null}}
 */
export function resolveSourceDate({ publishedAt = null, url = null, searchDate = null } = {}) {
  const fromPage = parseDate(publishedAt);
  if (fromPage) return { date: fromPage, source: 'page' };
  const fromUrl = urlDate(url);
  if (fromUrl) return { date: fromUrl, source: 'url' };
  const fromSearch = parseDate(searchDate);
  if (fromSearch) return { date: fromSearch, source: 'search' };
  return { date: null, source: null };
}

/** Whole days between a YYYY-MM-DD date and today. Negative = in the future. */
export function daysSince(dateStr, todayStr = new Date().toISOString().slice(0, 10)) {
  const d = parseDate(dateStr);
  if (!d) return null;
  const then = Date.parse(`${d}T00:00:00Z`);
  const now = Date.parse(`${todayStr}T00:00:00Z`);
  if (Number.isNaN(then) || Number.isNaN(now)) return null;
  return Math.round((now - then) / 86400000);
}

/**
 * Is this date inside the fresh window?
 *
 * A date slightly in the future is tolerated (clock skew, a publisher's
 * timezone putting tomorrow's dateline on today's page). A date well in the
 * future is not fresh — it is a deadline, not a publication.
 */
export function isFresh(dateStr, freshDays, todayStr = new Date().toISOString().slice(0, 10)) {
  const age = daysSince(dateStr, todayStr);
  if (age === null) return false;
  return age <= freshDays && age >= -1;
}
