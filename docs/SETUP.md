# Setup: turn on the autonomous newsroom (about 15 minutes, works on a phone)

The code is finished. It needs your accounts and keys. **Never paste a key into a chat.** Keys go
only into GitHub's and Vercel's settings pages.

On iPhone Safari, if a GitHub settings page doesn't show, tap **aA → Request Desktop Website**.

---

## Step 1: Database (Neon, free)

1. Go to **neon.tech** and sign up with GitHub.
2. Create a project named `sudo-update`. Choose the region closest to your Vercel deployment (Vercel's default is US East / Washington, so pick **AWS US East**).
3. Tap **Connect** and choose **Prisma** as the framework. You'll see two connection strings:
   - **Pooled** (its host contains `-pooler`): this is your `DATABASE_URL`
   - **Direct** (turn off "Connection pooling"): this is your `DIRECT_URL`

> Prefer to keep Supabase for now? That works too. Use your existing Supabase strings for both values.
> You can switch to Neon later by changing these two values.

## Step 2: Free AI keys (add any you have; more keys = more articles per day)

| Provider | Where | Secret name |
|---|---|---|
| Groq (main writer) | console.groq.com → API Keys → Create | `GROQ_API_KEY` |
| Google Gemini (backup) | aistudio.google.com → Get API key | `GEMINI_API_KEY` |
| OpenRouter (2nd backup, optional) | openrouter.ai → Keys | `OPENROUTER_API_KEY` |
| Claude (**paid**, optional) | console.anthropic.com → API Keys | `ANTHROPIC_API_KEY` |

**No keys yet?** That's fine. The pipeline still collects news every 30 minutes and shows it in the
**Live Wire** on the homepage. AI articles start once the first key is added.

## Step 3: GitHub secrets (these power the scheduled pipeline)

github.com/codebyaminul/sudo-update → **Settings → Secrets and variables → Actions → New repository secret**

| Name | Value |
|---|---|
| `DATABASE_URL` | Neon pooled string |
| `DIRECT_URL` | Neon direct string |
| `REVALIDATE_SECRET` | any long random text you make up (30+ characters) |
| `SITE_URL` | your site address, e.g. `https://sudo-update.vercel.app` (no trailing slash) |
| `GROQ_API_KEY` / `GEMINI_API_KEY` / … | the AI keys from step 2, whenever you have them |

## Step 4: Vercel environment variables (these power the website)

vercel.com → your project → **Settings → Environment Variables**. Set or replace:

- `DATABASE_URL`: same as GitHub
- `DIRECT_URL`: same as GitHub
- `REVALIDATE_SECRET`: **exactly** the same text as in GitHub

Keep your existing `NEXTAUTH_*`, `GITHUB_*`, `GOOGLE_*` and `ADMIN_EMAIL` values. Then **Deployments → ⋯ → Redeploy**.

> **How admin sign-in works on the live site:** sign in with GitHub or Google using the email
> address in `ADMIN_EMAIL`. That account becomes the admin. The quick "Admin / Contributor"
> buttons only appear when you run the site on your own computer (`npm run dev`).
> `NEXTAUTH_SECRET` must be set on Vercel, or sign-in will not work.

## Step 5: Merge and start

1. Merge the branch `claude/jolly-euler-jnmbsq` into `main` (open a pull request on GitHub and tap **Merge**).
   Scheduled jobs only run from `main`.
2. GitHub → **Actions → News pipeline → Run workflow** to start the first run right away.
   It creates the database tables, then collects and writes news.
3. Open `https://<your-site>/status` to see runs, sources and counts.

From then on it runs **every 30 minutes** by itself.

---

## Optional: automatic posting to Telegram and Bluesky (free marketing)

The pipeline can post up to 2 of the best new articles per run (only articles with confidence 85+ and 3+ sources).
Skip this until the site works.

- **Telegram channel:** in Telegram, open **@BotFather** → `/newbot` → copy the token. Create a public channel,
  add the bot as an admin. Add GitHub secrets `TELEGRAM_BOT_TOKEN` (the token) and `TELEGRAM_CHAT_ID`
  (your channel name with @, e.g. `@sudoupdate`).
- **Bluesky:** create an account, then **Settings → Privacy and security → App passwords → Add**. Add GitHub secrets
  `BLUESKY_HANDLE` (e.g. `sudoupdate.bsky.social`) and `BLUESKY_APP_PASSWORD` (the app password, never your real one).
- Optional GitHub variables: `SOCIAL_MAX_PER_RUN` (default 2), `SOCIAL_MIN_CONFIDENCE` (default 85).

## Daily use

- **Review queue:** stories about deaths, war, elections or health claims, and any article whose fact
  checks score below 70%, wait for you in **/admin** (log in with your `ADMIN_EMAIL` account). Tap approve or reject.
- **Publish sensitive stories automatically too:** GitHub → Settings → Secrets and variables → Actions →
  **Variables** tab → add `REVIEW_SENSITIVE` = `false`.
- **Pause auto-publishing completely:** add the variable `AUTO_PUBLISH` = `false` (everything goes to /admin).
- **More or fewer full articles:** variable `MAX_FULL_PER_RUN` (default 3 per run, which is up to about 144 a day, but free AI quotas will usually cap it lower).
- **Add or remove news sources:** edit `data/sources.json` on GitHub. Broken feeds switch themselves off after 8 failures (see /status).
- **Change AI models:** variables `GROQ_MODEL`, `GROQ_BRIEF_MODEL`, `GEMINI_MODEL`, `OPENROUTER_MODEL`, and the provider order `LLM_ORDER` (default `groq,gemini,openrouter,anthropic`).

## Testing on a computer (optional)

```bash
npm install
cp .env.example .env            # fill in DATABASE_URL / DIRECT_URL
npx prisma db push
npx tsx pipeline/run.ts         # one full pipeline run
LLM_MOCK=1 npx tsx pipeline/run.ts write   # write articles with the offline mock (no AI key needed)
npm run dev
```
