#!/usr/bin/env bash
#
# run-daily.sh — the daily content job, run by cron on lily.
#
# This is the whole daily pipeline in one script, in the order the retired
# GitHub Actions workflow used:
#
#   1. preflight   — is the model up? is search up? (seconds, not minutes)
#   2. generate    — search, fetch, extract, verify, write
#   3. spotlight   — refresh the "check this out" pick (nice-to-have)
#   4. commit      — only src/content/ and data/, only if something changed
#   5. push
#
# The spotlight runs BEFORE the commit and is allowed to fail. It used to run
# after the commit, and when it threw on a revoked API key it also threw away
# whatever generate-content had already written — seven days of news lost that
# way. The articles are the point; the spotlight is a garnish.
#
# Cron (07:00 UTC). Ubuntu's cron has no per-user timezone — crontab(5) says
# so outright — so the schedule itself is written in local time and the UTC
# check happens here. lily is Europe/Dublin: +0 in winter, +1 in summer, so
# the two local slots below cover 07:00 UTC in both seasons and the check
# below makes sure only the right one proceeds:
#
#   0 7,8 * * * /home/Projects/foxxelabs-astro/scripts/run-daily.sh
#
set -uo pipefail

REPO_DIR="${REPO_DIR:-/home/Projects/foxxelabs-astro}"
LOG_DIR="${LOG_DIR:-$HOME/.local/state/foxxelabs}"
LOG_FILE="$LOG_DIR/daily.log"
LOCK_FILE="$LOG_DIR/daily.lock"
INTERVAL="${INTERVAL:-daily}"

# Node lives in user space on lily; cron starts with a minimal PATH.
export PATH="$HOME/.local/node/bin:$HOME/.local/bin:$PATH"

# Local services. These are the production defaults; the env file can override.
export LLM_BASE_URL="${LLM_BASE_URL:-http://127.0.0.1:8000/v1}"
export LLM_MODEL="${LLM_MODEL:-gleas}"
export SEARXNG_URL="${SEARXNG_URL:-http://100.64.0.1:8899}"

mkdir -p "$LOG_DIR"

# ── Which hour is it, in UTC? ────────────────────────────────────────────────
# The schedule fires twice a day in local time; only the firing that lands on
# 07:00 UTC proceeds. Without this the job would run at 07:00 UTC in winter
# and 06:00 UTC in summer — same wall-clock, different hour, twice a year.
RUN_AT_UTC_HOUR="${RUN_AT_UTC_HOUR:-07}"
if [ "${FORCE_RUN:-0}" != "1" ]; then
  UTC_HOUR=$(date -u +%H)
  if [ "$UTC_HOUR" != "$RUN_AT_UTC_HOUR" ]; then
    echo "$(date -u '+%Y-%m-%dT%H:%M:%SZ') — UTC hour is $UTC_HOUR, expected $RUN_AT_UTC_HOUR — skipping." \
      >> "$LOG_FILE"
    exit 0
  fi
fi

# ── One job at a time ────────────────────────────────────────────────────────
# A slow model plus a 12-topic run can exceed the hour, and a second run
# starting on top of the first would interleave two sets of commits.
exec 9>"$LOCK_FILE"
if ! flock -n 9; then
  echo "$(date -u '+%Y-%m-%dT%H:%M:%SZ') — another run holds the lock; exiting." >> "$LOG_FILE"
  exit 0
fi

log() { echo "$(date -u '+%Y-%m-%dT%H:%M:%SZ') — $*" >> "$LOG_FILE"; }

log "=== daily run starting (interval=$INTERVAL) ==="

cd "$REPO_DIR" || { log "FATAL: repo dir $REPO_DIR not found"; exit 1; }

# Pick up any code changes pushed since the last run. The job's own commits
# are pushed, so origin/master and the local branch agree after a clean run —
# this is here for the case where the pipeline itself was fixed.
if git fetch origin --quiet 2>>"$LOG_FILE"; then
  if git merge --ff-only origin/master >>"$LOG_FILE" 2>&1; then
    log "up to date with origin/master"
  else
    log "WARN: could not fast-forward to origin/master; running the local copy."
  fi
fi

# ── 1. Preflight ─────────────────────────────────────────────────────────────
# The point of this step: a broken dependency must cost seconds and a clear
# sentence, not a full run that produces nothing and looks like a quiet news
# day. Both services are local, so they break in their own ways — a model
# still loading, a container restarted, a tailnet hiccup.
if ! node scripts/check-llm.js >> "$LOG_FILE" 2>&1; then
  log "FATAL: preflight failed — model or search is down. See log."
  exit 1
fi
log "preflight ok"

# ── 2. Generate ──────────────────────────────────────────────────────────────
if node scripts/generate-content.js news --interval "$INTERVAL" >> "$LOG_FILE" 2>&1; then
  log "generate ok"
else
  log "ERROR: generate-content failed (exit $?)"
fi

# ── 3. Spotlight (best effort — never gates the articles) ────────────────────
if node scripts/spotlight.js reconcile >> "$LOG_FILE" 2>&1; then
  log "spotlight ok"
else
  log "WARN: spotlight failed; continuing — the articles are the point."
fi

# ── 4. Commit ────────────────────────────────────────────────────────────────
# Only the content directories. The pipeline must never commit its own
# scaffolding, and a stray edit elsewhere is a human's business.
git add src/content/ data/ >> "$LOG_FILE" 2>&1

if git diff --cached --quiet -- src/content/ data/; then
  log "nothing changed; nothing to commit"
  log "=== daily run finished (no changes) ==="
  exit 0
fi

git config user.name  "foxxelabs-bot"
git config user.email "bot@foxxelabs.ie"
git commit -m "chore: auto-generate content [$(date -u '+%Y-%m-%d')]" >> "$LOG_FILE" 2>&1
log "committed"

# ── 5. Push ──────────────────────────────────────────────────────────────────
# A push can be rejected for a reason that is not our fault: someone (or a
# manual run of the pipeline) pushed to master while this job was working.
# Rebase onto what is there and try once more before giving up, because the
# alternative is the day's articles sitting in a local commit that nobody
# will ever publish.
if git push >> "$LOG_FILE" 2>&1; then
  log "pushed"
elif git pull --rebase origin master >> "$LOG_FILE" 2>&1 && git push >> "$LOG_FILE" 2>&1; then
  log "pushed (after rebasing onto origin/master)"
else
  log "ERROR: push failed — content is committed locally, not published. See log."
  exit 1
fi

log "=== daily run finished ==="
