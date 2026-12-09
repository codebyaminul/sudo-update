# Sudo Update: Plan for an Autonomous Global News Pipeline

> Goal: an international, mostly automatic newsroom for AI, tech and major world news.
> It collects stories from open sources, groups them, summarizes them with free AI models,
> checks the summaries and publishes them. Running cost: **$0** (a custom domain, about $10/yr, is the only optional expense).

---

## 1. Website, app or software?

**Build the website first, as a PWA (Progressive Web App). Don't start with a native app or desktop software.**

| Option | Verdict | Why |
|---|---|---|
| **Website (Next.js, which you already have)** | ✅ **Do this** | News readers arrive through Google, Google News, social links and RSS. Only a website gets that SEO traffic. You already have about 70% of the frontend. |
| **PWA (same website, installable)** | ✅ Add in Phase 3 | Users can "install" it on Android, iOS and desktop and get push notifications. No app-store fees and nothing extra to build. |
| Native mobile app | ⏳ Later, only if you get traction | The Play Store charges a one-time $25 and Apple $99/yr. You can't afford that at $0, and nobody installs an app from a site they haven't heard of. Later you can wrap the PWA with Capacitor. |
| Desktop software | ❌ Skip | Nobody downloads software to read news. |

The terminal/CLI style you already built (`curl` feed, Vim keys, ANSI output) is a **distribution channel** of its own. See §6.

---

## 2. Where the news comes from (free, international, legal)

"Open source news" should mean **public feeds and open data**. We **summarize and link**. We never copy full articles, because that is copyright infringement and Google also penalizes it.

| Source | What it gives | Cost |
|---|---|---|
| **RSS feeds of major outlets** (BBC World, Al Jazeera, DW, France 24, NPR, The Guardian, NHK World, ABC Australia, CNA, The Hindu, Daily Star BD, etc.) | Headlines and snippets from every region | Free |
| **GDELT Project** (DOC 2.0 API / GKG) | Monitors world news in 65+ languages, refreshed every 15 minutes. **This is your global backbone.** | Free, no key |
| **Hacker News API** (Firebase) | Tech and startup signal | Free |
| **arXiv API** (cs.AI, cs.CL, cs.LG) | New AI research papers | Free |
| **GitHub Releases API / trending** | New AI and dev tool releases | Free (token gives 5k req/hr) |
| **Official blogs' RSS** (OpenAI, Anthropic, Google DeepMind, Meta AI, Hugging Face, Mistral, Nvidia) | First-hand AI announcements | Free |
| **Wikipedia "Current events" portal + Wikimedia API** | Background and context for big events | Free |
| **Government and agency feeds** (UN News, WHO, NASA, EU press, USGS earthquakes, GDACS disasters) | Primary sources | Free |
| GNews / NewsData.io / TheNewsAPI free tiers | Extra coverage (about 100–200 req/day) | Free tier, optional |

Put every source in a `sources` table (url, type, region, language, reliability score, enabled) so you can add sources without changing code.

> Note: "Grok" (xAI) is **not** free. You probably mean **Groq**, which has a fast free tier for open models. Both are covered below.

---

## 3. The pipeline

```
 ┌──────────── GitHub Actions cron (every 30 min, free) ────────────┐
 │                                                                   │
 │  1 INGEST ─► 2 NORMALIZE ─► 3 CLUSTER ─► 4 RANK ─► 5 EXTRACT      │
 │                                                       │           │
 │  9 DISTRIBUTE ◄─ 8 PUBLISH ◄─ 7 VERIFY ◄─ 6 WRITE (LLM)            │
 │                                                                   │
 └──────────────────────────── writes ─► Supabase Postgres ──────────┘
                                              │
                                Next.js site on Vercel / Cloudflare
                                (on-demand revalidation webhook)
```

| # | Stage | What it does | Tools (free) |
|---|---|---|---|
| 1 | **Ingest** | Pulls RSS, GDELT, HN, arXiv and GitHub, then saves *raw items* (title, url, snippet, source, published time, language, region). | `rss-parser`, `fetch` |
| 2 | **Normalize** | Canonicalizes URLs (strips `utm_` params), deduplicates by hash, detects language and drops spam/old items. | own code |
| 3 | **Cluster** | Embeds each item and joins it to an existing **Story** if cosine similarity is above about 0.82 within 48h; otherwise starts a new Story. *This is what turns 40 links into one story.* | `@huggingface/transformers` (runs a MiniLM / multilingual-e5 model **locally inside the Action**, no API), `pgvector` in Supabase |
| 4 | **Rank** | Scores each story by number of sources, **diversity of regions and outlets**, velocity, category fit and source reliability. Only stories above a threshold go to the LLM, which keeps you inside free limits. | SQL |
| 5 | **Extract** | For top stories only, fetches the article text (respecting robots.txt) so the AI reads the source and not just the headline. The text is used internally and never republished. | `@mozilla/readability` + `linkedom` |
| 6 | **Write** | The LLM returns **strict JSON**: headline, 3-bullet summary, "why it matters", "what we don't know yet", category, entities, and *how each region/outlet frames it*. Validated with Zod and retried on failure. | Groq / Gemini / OpenRouter free (see §4) |
| 7 | **Verify** | Automatic checks: (a) every **number, name and quote** in the summary must appear in the source text, a cheap deterministic hallucination check; (b) a story with a single source gets an "UNCONFIRMED" label; (c) a second, smaller LLM pass checks the summary against the sources. | own code + LLM |
| 8 | **Publish** | High-confidence stories are auto-`APPROVED`; anything else goes to your **existing admin moderation queue** as `PENDING`. Calls a Next.js revalidate endpoint so the page appears instantly. | existing `/admin` |
| 9 | **Distribute** | RSS (done), sitemap and Google News sitemap, newsletter, Telegram/Discord/Bluesky bots, web push, JSON API, MCP server. | §6 |
| ↻ | **Update** | When new sources join an existing story, the summary is regenerated and a dated entry is added to the story's **timeline** ("Updated 14:20 UTC: death toll revised, Reuters and AP"). | same pipeline |

### Why run the pipeline in GitHub Actions and not on Vercel?
- Vercel free (Hobby) functions time out quickly, and Hobby cron runs only **once a day**.
- GitHub Actions is **free and unlimited for public repos** (2,000 min/month for private). A 30-minute schedule needs about 1,500 runs/month at 1–2 min each, so it fits.
- The embedding model runs inside the Action for free.
- Bonus: the scheduled job keeps Supabase's free tier from pausing for inactivity.

### Quota math (shows $0 is realistic)
About 1,500 raw items/day → about 150 clusters → **top 30–60 stories/day** sent to the LLM × 2 calls (write + verify) ≈ **60–120 LLM calls/day**. That is far below the free daily limits of Groq and Gemini.

---

## 4. The $0 stack

| Layer | Choice | Free limit (check the current numbers, they change) | Backup |
|---|---|---|---|
| Frontend + API | **Next.js 16** (existing) | none | none |
| Hosting | **Vercel Hobby** for now | Hobby is **non-commercial only**. If you add ads later, move to **Cloudflare Pages/Workers** (free and allows commercial use). | Cloudflare, Netlify |
| Database | **Supabase Postgres + pgvector** (existing) | 500 MB DB, 2 projects, pauses after 7 days idle (the cron prevents that) | Neon |
| Scheduler / workers | **GitHub Actions** | see above | Cloudflare Cron Triggers |
| LLM, main | **Groq** (Llama / Qwen / GPT-OSS open models) | generous per-minute and per-day free limits | none |
| LLM, fallback 1 | **Google Gemini API** (Flash models) | free tier (Google may use free-tier inputs for training, which is fine for public news) | none |
| LLM, fallback 2 | **OpenRouter `:free` models**, Cloudflare Workers AI, Mistral free tier | daily caps | none |
| Embeddings | Local model in the Action (transformers.js) | unlimited | Gemini embeddings |
| Images | Your own **generated OG cards** (`/api/og`, done), Wikimedia Commons, Unsplash API (attribution required) | free | **Never hotlink or copy news photos**, because they are copyrighted |
| Email newsletter | Resend / Buttondown free tier | about 3k/month and 100 subscribers respectively | Brevo |
| Analytics | Cloudflare Web Analytics or Umami | free, no cookies | none |
| Search | Postgres full-text search (`tsvector`) | free | none |
| Error monitoring | Sentry free tier | 5k events/month | none |
| Domain | `*.vercel.app` / `*.pages.dev` free | (optional `.dev` about $12/yr) | none |

**LLM provider abstraction:** write one `generate(prompt, schema)` function that tries Groq, then Gemini, then OpenRouter. When one hits a rate limit (HTTP 429) it moves to the next. No single free tier can take you down.

---

## 5. Database changes (Prisma)

Keep `Post`, `User`, `Comment` and `Boost`. Add the following:

```prisma
model Source {
  id          String   @id @default(cuid())
  name        String
  url         String   @unique         // feed / API endpoint
  kind        SourceKind               // RSS, GDELT, HN, ARXIV, GITHUB, API
  region      String                   // "South Asia", "Europe", "Global"...
  country     String?                  // ISO code
  language    String   @default("en")
  reliability Int      @default(50)    // 0-100, editable in admin
  enabled     Boolean  @default(true)
  items       RawItem[]
}

model RawItem {
  id          String   @id @default(cuid())
  sourceId    String
  source      Source   @relation(fields: [sourceId], references: [id])
  url         String   @unique         // canonical
  title       String
  snippet     String?  @db.Text
  publishedAt DateTime
  language    String
  embedding   Unsupported("vector(384)")?
  storyId     String?
  story       Story?   @relation(fields: [storyId], references: [id])
  createdAt   DateTime @default(now())
  @@index([storyId])
  @@index([publishedAt])
}

model Story {
  id          String   @id @default(cuid())
  slug        String   @unique
  score       Float    @default(0)
  regions     String[]
  items       RawItem[]
  post        Post?                     // the published article for this story
  updates     StoryUpdate[]
  firstSeenAt DateTime @default(now())
  lastSeenAt  DateTime @default(now())
}

model StoryUpdate {                     // the "living timeline"
  id        String   @id @default(cuid())
  storyId   String
  story     Story    @relation(fields: [storyId], references: [id])
  summary   String   @db.Text
  createdAt DateTime @default(now())
}

// Post gains:
//   origin      PostOrigin @default(HUMAN)   // HUMAN | AI
//   storyId     String?    @unique
//   confidence  Int?                         // from the verify step
//   sourceCount Int        @default(1)
//   aiModel     String?                      // transparency label
// PostCategory gains: SCIENCE, BUSINESS, POLITICS, CLIMATE, HEALTH, CYBERSECURITY
```

AI posts need an author. Create one system user, e.g. "`sudo-bot`", and assign it as the author.

---

## 6. What makes this different from other AI news sites

Most "AI news" sites are just reworded RSS. These are ideas that are hard to copy and suit the **sudo update** identity:

1. **🌍 Perspective Lens.** Every story shows *how different regions report it*: e.g. "US outlets emphasize X, Middle East outlets emphasize Y, South Asian outlets emphasize Z", with a world map of who covers it and who **doesn't**. Clustering already gives you the raw material. (Ground News does a paid version focused on US left/right; you do it **by region, worldwide, free**.)
2. **🧾 Receipts on every sentence.** Each summary bullet carries numbered citations to the exact sources, plus a **confidence meter** and an "UNCONFIRMED (1 source)" label. The deterministic number/name check from stage 7 is your anti-hallucination promise, and you can publish it as a feature.
3. **⏱ Living stories + "what changed since you last read".** One story page that updates over time, with a diff for returning readers. News sites usually publish 10 separate articles instead.
4. **🧪 Primary-source radar for AI.** Track model releases, arXiv papers, GitHub releases, and **changes to AI companies' pricing, policy and docs pages** (snapshot and diff). You often report *before* the press does. This is the strongest niche for an AI/tech site.
5. **💻 News for developers and AI agents.** You already started this:
   - `curl sudoupdate.dev` returns an ANSI-formatted briefing (done ✔)
   - a free public JSON API + RSS per category (half done)
   - **an MCP server** so ChatGPT, Claude and Cursor users can ask "what's new in AI today?" and get your stories with sources. Almost no news site offers this yet.
   - an `npx sudo-update` CLI and a VS Code status-bar ticker
6. **🗣 Read it your way.** One-click: *60-second version / full context / ELI5*, and **auto-translation** into Bangla, Hindi, Arabic, Spanish and others with the same free LLM. A global audience then reads in its own language.
7. **🎧 Daily 3-minute audio brief.** Generated with **Piper TTS** (open source, runs free inside GitHub Actions) and published as a podcast RSS feed.
8. **📉 Hype tracker.** Store predictions and claims ("AGI by 2027", "launching next month") and check them automatically later. A fun, shareable page that gives the site a reputation.

Pick **#1, #2 and #5** as your launch identity ("the global, cited, developer-first news terminal"). Add the rest over time.

---

## 7. Execution roadmap

### Phase 0: Foundation (week 1)
- [ ] Add a `pipeline/` folder in this repo (TypeScript, run with `tsx`, which is already a dependency)
- [ ] Prisma schema changes from §5; enable the `pgvector` extension in Supabase
- [ ] Seed `Source` with about 40 feeds covering all continents plus AI blogs
- [ ] `.github/workflows/pipeline.yml`: cron `*/30 * * * *`, secrets for `DATABASE_URL`, `GROQ_API_KEY`, `GEMINI_API_KEY`
- [ ] Stage 1–2 (ingest + normalize) writing `RawItem`s

### Phase 1: Brain (weeks 2–3)
- [ ] Local embeddings + clustering into `Story`
- [ ] Ranking
- [ ] Article extraction
- [ ] LLM provider abstraction with fallback + Zod JSON schema
- [ ] Writer prompt (neutral tone, no opinions, cite sources, no invented facts)
- [ ] Verify step, then publish to `PENDING` (you review everything at first)

### Phase 2: Reader experience + SEO (weeks 4–5)
- [ ] Story page: summary, citations, sources list, Perspective Lens, timeline
- [ ] Label: "AI-generated summary · reviewed/automatic · model · sources"
- [ ] `sitemap.xml`, **Google News sitemap**, `NewsArticle` JSON-LD, canonical URLs
- [ ] Submit to Google Search Console and Google News Publisher Center
- [ ] Pages for "About", "How it works", "Corrections policy" and "AI transparency" (these build trust and are required for Google News)
- [ ] Turn on auto-approve for confidence ≥ threshold once you trust the output

### Phase 3: Distribution + differentiators (weeks 6–8)
- [ ] PWA manifest + web push for breaking news
- [ ] Daily email digest
- [ ] Telegram channel / Bluesky / Discord bots (free APIs)
- [ ] Public API + MCP server
- [ ] Translations + reading levels

### Phase 4: Grow (after launch)
- [ ] Audio brief, hype tracker, primary-source page diffing
- [ ] Only if traffic grows: move to Cloudflare (commercial allowed), add ethical ads or sponsorships, or a supporter tier

---

## 8. Rules to stay out of trouble

- **Copyright:** summarize in your own words (the LLM does that), quote no more than one short sentence, always link the original, never copy full text or photos.
- **Transparency:** label AI-written content clearly. Keep a corrections log.
- **Neutrality:** the writer prompt forbids opinions; contested claims are attributed ("according to X").
- **Sensitive topics** (war, elections, disasters, deaths): these always go to `PENDING` for human review, even with high confidence.
- **Respect robots.txt and rate limits.** Identify your crawler with a generic user-agent.
- **Hosting terms:** Vercel Hobby = non-commercial. Move before you monetize.
- **Secrets:** API keys only in GitHub Actions secrets and Vercel env vars, never in code.

---

## 9. What already exists in this repo (reuse it)

| Existing | Reused as |
|---|---|
| `Post` + `PostStatus` + `/admin` moderation table | Human review queue for AI drafts |
| `SubmitIntelForm` (user submissions) | Community tips feed into the same pipeline as a "source" |
| `/api/feed` (curl/ANSI), `/rss.xml`, `/feed.xml` | Developer distribution (§6.5) |
| `/api/og` OG card generator | Free, copyright-safe images for every story |
| `BroadcastTicker` | Breaking-news ticker fed by top-ranked stories |
| Comments, boosts, operator profiles | Community layer, which pure AI sites lack |

**Next concrete step:** Phase 0, i.e. schema + `Source` seed list + the GitHub Actions ingest job.
