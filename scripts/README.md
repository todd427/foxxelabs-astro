# Content Generation Scripts

Automated content generation for Foxxe Labs using the MiniMax API.

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Get your MiniMax API key:**
   - Go to https://platform.minimax.io/
   - Create an API key
   - Keep it secret!

3. **Set environment variable:**
   
   **macOS/Linux:**
   ```bash
   export MINIMAX_API_KEY="your-key-here"
   ```
   
   **Or add to your shell profile** (~/.zshrc or ~/.bashrc):
   ```bash
   echo 'export MINIMAX_API_KEY="your-key-here"' >> ~/.zshrc
   source ~/.zshrc
   ```
   
   **Windows (PowerShell):**
   ```powershell
   $env:MINIMAX_API_KEY="your-key-here"
   ```

4. **Check the key works** before running the pipeline:
   ```bash
   npm run check-llm
   ```
   This makes one tiny call per model the pipeline uses and says plainly
   what is wrong if the key is missing, expired or revoked. The scheduled
   workflow runs the same check as its first step, so a dead key fails in
   seconds with a readable message instead of twelve opaque topic errors.

### Which models are used

| Task | Model | Why |
|---|---|---|
| Search, verification, writing | `MiniMax-M3.1-Flash` | Fast and cheap for bulk work |
| Claim extraction | `MiniMax-M4` | The accuracy gate — a mis-extracted claim becomes a fabricated fact |

Override them with `MINIMAX_MODEL` / `MINIMAX_STRONG_MODEL`. The endpoint is
overridable with `MINIMAX_BASE_URL` (default `https://api.minimax.io/anthropic`).

MiniMax always reasons before answering, and those reasoning tokens count
against `max_tokens` — which is why the token ceilings here are far higher
than they were on the old Claude setup.

## Usage

### Generate News Posts

Search for recent AI news and generate 1-3 posts:

```bash
npm run generate-news
```

This will:
- Search configured topics (see `scripts/config.json`)
- Generate posts with proper formatting
- Save as **drafts** in `src/content/news/`
- Include sources and citations

### Generate Resource Posts

Create an in-depth resource on a specific topic:

```bash
npm run generate-resource "your topic here"
```

Examples:
```bash
npm run generate-resource "AI model fine-tuning techniques"
npm run generate-resource "Vector database comparison"
npm run generate-resource "LLM evaluation metrics"
```

This will:
- Search for current information on the topic
- Generate a comprehensive guide (1500-2000 words)
- Follow the Foxxe Labs resource structure
- Save as **draft** in `src/content/resources/`

## Configuration

Edit `scripts/config.json` to customize:

```json
{
  "topics": [
    "AI security vulnerabilities",
    "LLM model releases",
    // Add your topics here
  ],
  "daysBack": 7,        // How far back to search
  "maxPosts": 3,        // Max news posts per run
  "style": {
    "tone": "Professional but conversational",
    "approach": "Practical and actionable"
  }
}
```

## Workflow

1. **Generate content:**
   ```bash
   npm run generate-news
   # or
   npm run generate-resource "topic"
   ```

2. **Review drafts:**
   - Open `src/content/news/` or `src/content/resources/`
   - Read the generated content
   - Edit as needed (fix errors, add insights, adjust tone)

3. **Publish:**
   - Change `draft: true` to `draft: false` in frontmatter
   - Save the file
   - Commit to git
   - Deploy (Cloudflare Pages will auto-rebuild)

## What Gets Generated

### News Posts Include:
- Title and description
- Proper category and tags
- Source attribution
- Key developments
- Industry context
- Practical implications
- Open questions

### Resource Posts Include:
- Comprehensive title and description
- Category, tags, reading time
- Further reading sources
- Full structure:
  - Why This Matters
  - The Map (framework/taxonomy)
  - Practical Uses
  - Tradeoffs & Failure Modes
  - What Changed Recently
  - What to Watch Next
  - Foxxe Take

## Tips

- **Run regularly:** `npm run generate-news` weekly to keep content fresh
- **Review everything:** AI-generated content should always be reviewed
- **Edit freely:** Add your voice, fix errors, expand sections
- **Keep config updated:** Adjust topics in config.json as your focus shifts
- **Batch generation:** Run multiple times if you need more content

## Cost Estimates

MiniMax M3.1-Flash for the bulk, M4 for claim extraction:
- **News post:** dominated by the web_search calls plus one M4 extraction
- **Resource post:** a single longer generation
- **Daily run (12 topics):** one search + one extraction + one verification
  + one write per topic

The exact figure moves with MiniMax's current pricing — check
https://platform.minimax.io/pricing. Each `web_search` server-tool call is
billed separately from the model's own tokens.

## Troubleshooting

**"MINIMAX_API_KEY not set"**
- Make sure you exported the environment variable
- Check with: `echo $MINIMAX_API_KEY`
- Run `npm run check-llm` to confirm the key is accepted

**"401" / "token is required"**
- The key is missing, revoked, or belongs to a different provider
- `npm run check-llm` names the problem in one line

**"Failed to extract JSON"**
- Usually means the model wrapped its JSON in prose, or answered without it
- `extractJson()` in `scripts/llm-client.js` scans for balanced braces, so
  this normally means there was no JSON object in the response at all

**"File already exists"**
- Script adds timestamp suffix to avoid overwrites
- Review existing file before generating on same topic

**Rate limits**
- Script includes 1-second delay between requests
- If you hit limits, wait a few minutes

## Advanced: Automation

Want to run this automatically? Options:

1. **Cron job (macOS/Linux):**
   ```bash
   # Run every Monday at 9am
   0 9 * * 1 cd /path/to/project && npm run generate-news
   ```

2. **GitHub Action:** (Not included yet)
   - Can set up to run on schedule
   - Creates PR with new content
   - You review and merge

3. **Manual is fine too!**
   - Just run when you want new content
   - Full control over timing

## Questions?

Check the main README.md or contact for help.
