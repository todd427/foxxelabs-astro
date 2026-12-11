# Content Generation Scripts

Automated content generation for Foxxe Labs. The pipeline runs entirely on
**local models and local search** — there is no hosted API in it, no key to
expire, and no per-token bill.

| Piece | What it is | Where it runs |
|---|---|---|
| Model | vLLM serving Qwen3-8B under the name `gleas` | lily (`127.0.0.1:8000`) |
| Search | SearXNG, self-hosted meta-search | daisy (`100.64.0.1:8899`) |
| Job runner | `scripts/run-daily.sh`, driven by cron | lily |

The two machines talk over Tailscale. Nothing is exposed to the internet and
nothing needs credentials.

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Point the scripts at the local services.** The defaults are already the
   production setup, so on lily nothing needs setting:

   ```bash
   export LLM_BASE_URL="http://127.0.0.1:8000/v1"   # vLLM
   export LLM_MODEL="gleas"
   export SEARXNG_URL="http://100.64.0.1:8899"       # SearXNG on daisy
   ```

   From a machine that is not lily, the model is at
   `http://100.64.0.5:8000/v1`.

3. **Check the stack works** before running the pipeline:
   ```bash
   npm run check-llm
   ```
   It makes one tiny call to the model and one search, and says plainly what
   is wrong if either is down. The cron job runs the same check as its first
   step, so a dead service fails in seconds with a readable message instead
   of twelve opaque topic errors.

### Which model is used

One model does every stage — search-query planning, claim extraction,
verification, and writing. There is no flagship/cheap split any more; a
single 8B model on the project's own GPUs is the whole budget.

```
LLM_BASE_URL   default http://127.0.0.1:8000/v1
LLM_MODEL      default gleas
LLM_MAX_TOKENS default 4096   (the served context window is 16K)
LLM_TIMEOUT_MS default 300000
```

## Usage

### Generate News Posts

Search for recent AI news, fetch the articles, extract grounded claims,
verify them against independent sources, and write:

```bash
npm run generate-news
```

### Generate Resource Posts

Create an in-depth resource on a specific topic:

```bash
npm run generate-resource "your topic here"
```

## How the pipeline works

The division of labour is the same as it was with the hosted provider's
server-side search tool, but every piece now runs somewhere we control:

1. **Plan** — the model proposes search queries for the topic.
2. **Search** — SearXNG runs those queries and returns real results.
3. **Fetch** — `scripts/webfetch.js` retrieves the article bodies locally.
4. **Extract** — the model pulls at most 24 self-contained claims out of the
   article text, each carrying the exact URL it came from.
5. **Verify** — the model proposes corroboration queries, SearXNG runs them,
   and candidates on the claim's own domain are removed before the model
   judges. Claims that are neither primary-sourced nor corroborated are
   dropped.
6. **Write** — the post is rendered strictly from the surviving claims.
7. **Gate** — the dedupe gate either folds the story into an existing
   article's `updates:` timeline or writes a new file.

Two rules that are easy to forget:

- **A truncated answer is an error, not an empty result.** A response cut off
  mid-answer parses as nothing, and "nothing" looks exactly like "no news
  today". `assertComplete()` turns a cut-off answer into a loud failure.
- **"official" means the source URL *is* the authoritative body.** A news
  outlet quoting a vendor is never official. The prompt says so explicitly
  because a small model over-applies the label otherwise.

## Configuration

Edit `scripts/config.json` to customize the topics, the recency window and
the writing style:

```json
{
  "topics": ["AI security vulnerabilities", "LLM model releases"],
  "daysBack": 7,
  "maxPosts": 3,
  "style": { "tone": "...", "approach": "..." }
}
```

## Automation

The daily job runs on **lily** under cron, not on GitHub Actions. The
workflows that used to do this were retired: leaving them scheduled would
mean the job ran twice, and the Actions runner had no way to reach a model on
the tailnet.

```bash
# /home/Projects/foxxelabs-astro/scripts/run-daily.sh
0 7,8 * * * /home/Projects/foxxelabs-astro/scripts/run-daily.sh
```

**Why two slots.** The job runs at 07:00 **UTC**, and Ubuntu's cron has no
per-user timezone — `crontab(5)` says so outright: *"It currently does not
support per-user timezones. All the tasks … will be run based on the
configured timezone."* The schedule is therefore written in local time and
the UTC check lives in the script, which runs at both local 07:00 and 08:00
and proceeds only when `date -u +%H` is 07.

lily is on `Europe/Dublin`: +0 in winter, +1 in summer. The two slots cover
07:00 UTC in both seasons — local 07:00 in winter, local 08:00 in summer —
and the other firing exits immediately. (`CRON_TZ=UTC` in the crontab would
be tidier, and it is silently ignored here, so it is not used.)

The script does the whole pipeline: preflight, generate, spotlight, commit,
push — and writes to `~/.local/state/foxxelabs/daily.log`.

To run it by hand, outside the UTC window:

```bash
FORCE_RUN=1 /home/Projects/foxxelabs-astro/scripts/run-daily.sh
```

## Troubleshooting

**"model ... check failed"**
- Is vLLM running on lily? `systemctl --user status vllm`
- Is the URL right? `LLM_BASE_URL=http://127.0.0.1:8000/v1`

**"search check failed"**
- Is the SearXNG container up? `docker ps --filter name=searxng` (on daisy)
- SearXNG's JSON output is off by default — the settings file at
  `/home/todd/.config/garden/searxng-settings.yml` turns it on. Without it
  the search returns HTML and every query looks empty.

**"was cut off mid-answer (max_tokens reached)"**
- The prompt plus the answer exceeded the ceiling. Raise `LLM_MAX_TOKENS`
  (up to what the 16K context allows) or shorten the input.

**"Failed to extract JSON"**
- The model answered without JSON. `extractJson()` scans for balanced
  braces, so this normally means there was no JSON object in the response at
  all.

**"no independent candidates were found"**
- Every corroboration search returned a result on the claim's own domain and
  was filtered out. That is the gate working: the claim stays uncorroborated
  and gets dropped.

**The run took too long**
- The 8B model is the constraint. The claim cap (24) and the verifier's
  search budget (6 queries) are what keep a 12-topic run inside its window;
  raising either will raise the runtime.
