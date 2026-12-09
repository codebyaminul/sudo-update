# Sudo Update: Master Plan v2 (prototype, $0 budget)

> An international, mostly automatic newsroom for **AI, tech and world news**. It collects open news
> data, groups duplicate coverage into stories, writes **real news-format articles** with free AI
> models, checks them and publishes them. Everything below runs at **$0**. Free-tier numbers were
> checked in December 2026, but they change often, so re-check each provider's limits page before relying on them.

---

## 0. Short answers to your questions

| Question | Answer |
|---|---|
| **Can I collect a huge amount of news data for free?** | **Yes.** GDELT, RSS, Hacker News, arXiv, GitHub and Wikipedia are free with no meaningful limits. Expect **2,000–10,000 news items/day**. |
| **Can I store a lot of it for free?** | **Yes, if you split storage into 3 layers** (§3): a small fast database for the website, a big self-hosted database (Oracle Always Free, 200 GB disk), and cheap compressed archive storage (Cloudflare R2 10 GB, Hugging Face datasets). Supabase's 500 MB alone is not enough. |
| **Can AI write full news articles for free?** | **Yes, but not unlimited.** Free AI limits are the real bottleneck (§4). The answer is a **3-tier output**: about 40–80 full articles/day, about 300–500 short briefs/day, and thousands of headline cards that use no AI. A self-hosted model on Oracle's free server removes most of that cap. |
| **Website, app or software?** | **Website + PWA** (installable, push notifications). Native app later. Same reasoning as v1: news traffic comes from Google, Google News and social links. |
| **Supabase?** | For the prototype use **Neon** (1 GB per project, scales to zero; it is not deleted after a week of inactivity the way Supabase pauses). Keep Supabase only for auth if you like it. Add **Oracle Always Free Postgres** as the big database when raw data grows. |

---

## 1. What a Sudo Update article looks like (real news format)

Every AI article follows professional news structure. The **inverted pyramid** puts the most important facts first, because research shows most readers scan rather than read word by word (§7).

```
┌──────────────────────────────────────────────────────────────┐
│ AI · TECHNOLOGY                              ● DEVELOPING     │  ← category + status
│                                                              │
│ Headline: factual, ≤ 90 chars, no clickbait                  │  ← headline
│ Dek: one sentence that adds the "so what" (≤ 160 chars)       │  ← subheadline / dek
│                                                              │
│ By Sudo Update AI Desk · Reviewed by <editor>                 │  ← byline + AI disclosure
│ Published 09 Dec 2026, 14:20 UTC · Updated 16:05 UTC · 4 min  │  ← timestamps + reading time
│ 12 sources · 5 regions · Confidence: HIGH                     │  ← trust strip
├──────────────────────────────────────────────────────────────┤
│ KEY POINTS                                                   │  ← 3 bullets for scanners
│  • …  [1][3]                                                 │
│  • …  [2]                                                    │
│  • …  [4][5]                                                 │
├──────────────────────────────────────────────────────────────┤
│ GENEVA — Lede: who, what, when, where in ≤ 35 words. [1]     │  ← dateline + lede
│                                                              │
│ Nut graf: why this matters and what's at stake. [2]          │
│                                                              │
│ Body: details in falling order of importance, each claim     │
│ attributed ("according to…", "X said in a statement"). Only  │
│ verbatim quotes that exist in the source text. [3][4]        │
│                                                              │
│ ## Background: short context (from Wikipedia/earlier stories)│
│ ## How the world is reporting it: Perspective Lens           │  ← differentiator
│ ## What we don't know yet                                    │  ← honesty section
│ ## What happens next                                         │
├──────────────────────────────────────────────────────────────┤
│ TIMELINE: 16:05 Death toll revised [7] · 14:20 First reports │  ← living story
│ SOURCES: [1] Reuters · [2] Al Jazeera · [3] DW · … (links)     │
│ About this article: AI-written from 12 sources, checked by …  │
│ Report an error →                                             │
└──────────────────────────────────────────────────────────────┘
```

### Rules the writer AI must follow (in the system prompt)
1. Write only from the provided source texts. **No outside facts, no guessing.**
2. Inverted pyramid. Lede ≤ 35 words. Paragraphs ≤ 3 sentences.
3. Every factual sentence ends with a citation marker `[n]` that maps to a source.
4. Quotes must be **copied exactly** from a source. Otherwise paraphrase with attribution.
5. Neutral wording. No adjectives like "shocking" or "massive". Disputed claims are attributed.
6. If the sources disagree, say so ("Figures vary: X reports 40, Y reports 52").
7. Output **strict JSON** (below), never free text.

### Article JSON schema (what the AI returns and Zod validates)

```ts
{
  headline: string,            // ≤ 90 chars
  dek: string,                 // ≤ 160 chars
  dateline: string,            // "GENEVA" or "SAN FRANCISCO"
  category: "AI"|"TECH"|"WORLD"|"SCIENCE"|"BUSINESS"|"CLIMATE"|"HEALTH"|"CYBERSECURITY",
  regions: string[],           // ["Europe","Global"]
  keyPoints: { text: string, cites: number[] }[],   // exactly 3
  body: { type: "p"|"h2"|"quote", text: string, cites: number[] }[],
  perspectives: { region: string, framing: string, cites: number[] }[],
  unknowns: string[],
  whatNext: string,
  entities: { name: string, type: "person"|"org"|"place"|"product" }[],
  sensitive: boolean           // war, deaths, elections, health → force human review
}
```

The website renders this JSON into the layout above. Because the article is structured data rather than one text blob, the **same story can also be shown as a brief, a card, a push notification, a newsletter item or API output** without calling the AI again.

### Automatic checks before publishing
- **Number and name check:** every number, percentage, money amount and proper name in the article must appear in at least one source text. This is pure code and costs nothing.
- **Quote check:** every `"quote"` must be an exact substring of a source.
- **Citation check:** every `[n]` must point to a real source, and no paragraph may be left without one.
- **Source floor:** a story with fewer than 2 independent sources gets the label "UNCONFIRMED · single source".
- **Sensitive topics** (deaths, war, elections, medical claims) always go to the `PENDING` admin queue.

---

## 2. Data: what we collect and from where

| Source | What you get | Limits / key | Use it for |
|---|---|---|---|
| **GDELT DOC 2.0 API** | Worldwide article URLs, titles, language, country, tone; refreshed every 15 min, 65+ languages | Free, no key | **The global backbone**: finding stories in every country |
| **GDELT Event/GKG on BigQuery** | Huge historical event database | Free 1 TB of queries/month (needs a Google Cloud account) | Trends, "this week in the world" stats. **Query it; don't copy it.** |
| **RSS feeds** (~150 to start) | Headlines + summaries from major outlets on every continent | Free | Main reliable source list |
| **Hacker News API** | Top/new tech stories + comment counts | Free, no key | Tech signal and "what devs are talking about" |
| **arXiv API** | New AI/ML papers | Free (≤ 1 request / 3 s) | AI research desk |
| **GitHub REST API** | Releases of important repos (LLM frameworks, models) | Free, 5,000 req/hr with a token | "Primary-source radar" |
| **Hugging Face Hub API** | New/trending models and datasets | Free | AI desk |
| **Official blogs (RSS)** | OpenAI, Anthropic, Google, DeepMind, Meta AI, Microsoft, Nvidia, Mistral… | Free | First-hand announcements |
| **Wikipedia / Wikidata API** | Background facts, entity info, Current Events portal | Free | Article "Background" section, entity pages |
| **Official agencies** | UN News, WHO, USGS earthquakes, GDACS disasters, NASA, EU/US/UK/IN/BD government press | Free | Primary sources for big events |
| **Reddit / Bluesky / Mastodon public APIs** | Early signals | Free (Reddit is restricted, Bluesky and Mastodon are open) | Trend detection only; never used as a fact source |
| GNews / NewsData.io / TheNewsAPI | Extra coverage | Free tiers ~100–200 req/day | Optional backup |

**Estimated volume:** 150 RSS feeds × ~20 items/day + GDELT filtered ≈ **3,000–8,000 raw items/day**, which cluster down to about 300–800 stories/day.

**Legal rule:** you store headlines, snippets and links, and extract article text for the AI to read, but **you never display someone else's full text or photos.** Publish your own multi-source synthesis plus links. That is what keeps it legal and indexable by Google.

---

## 3. Database: how to hold "big data" for $0

The trick is to **stop putting everything in one database.** Split it by how hot (frequently read) the data is:

```
            HOT                         WARM                         COLD
   (what the website reads)     (pipeline working data)        (archive, forever)
 ┌──────────────────────┐   ┌───────────────────────────┐   ┌──────────────────────┐
 │ Neon Postgres (free) │   │ Oracle Always Free VM     │   │ Cloudflare R2 (10 GB)│
 │ 1 GB / project       │◄──│ Postgres + pgvector       │──►│ gzip JSONL / Parquet │
 │ published articles,  │   │ 200 GB disk, 24 GB RAM    │   │ monthly dumps        │
 │ users, comments      │   │ raw items, embeddings,    │   │                      │
 │ (~10 KB per article) │   │ extracted text (30 days), │   │ + Hugging Face       │
 │                      │   │ clusters, logs            │   │   public dataset     │
 └──────────────────────┘   └───────────────────────────┘   └──────────────────────┘
```

### Size math (why this is plenty)
| Data | Per item | Per day | Per year |
|---|---|---|---|
| Raw item metadata | ~1.5 KB | 8,000 × 1.5 KB = 12 MB | ~4.4 GB |
| Embeddings (384-dim) | ~1.5 KB | 12 MB | ~4.4 GB |
| Extracted article text (top stories only) | ~6 KB | 800 × 6 KB = 5 MB | ~1.8 GB, but keep only 30 days |
| **Published articles (hot)** | ~10 KB | 500 × 10 KB = 5 MB | **~1.8 GB** |

- **Oracle's 200 GB** holds more than 20 years of raw data. Realistically you prune and archive anyway.
- **Neon's 1 GB** holds about 100,000 published articles. When it fills up, move articles older than 6 months to R2 and serve them as static archive pages.
- **R2's 10 GB** of compressed JSONL (~5:1) holds about 50 GB of raw data, and it has zero egress fees.
- **Bonus idea:** publish the cleaned archive as an **open dataset on Hugging Face** ("Sudo Update Global News Corpus"). Storage is free, and it gives the project visibility in the AI community.

### Which database at which stage
| Stage | Setup | Why |
|---|---|---|
| **Prototype (now)** | **Neon only** + GitHub Actions; keep raw data for 7 days | Simplest. Prisma works unchanged (change `DATABASE_URL`). |
| **Beta** | Add **Oracle Always Free** VM: Postgres (warm) + pipeline worker + local LLM | Removes the storage and AI limits |
| **Growth** | Neon (or paid Postgres) for hot data, Oracle for warm, R2 for cold | Same architecture, just bigger |

> ⚠️ Oracle Always Free: you need a card for verification (it isn't charged), ARM capacity is sometimes unavailable in popular regions (try another, or retry), and idle VMs can be reclaimed, but a VM running the pipeline 24/7 is not idle. Back up nightly to R2.

Supabase is still usable for login/auth if you prefer it, but NextAuth + Neon already covers auth.

---

## 4. AI writing capacity at $0 (the real bottleneck)

Free LLM limits shrank during 2026 (Dec 2026 numbers; verify in each console):

| Provider | Free limit (approx.) | Good for |
|---|---|---|
| **Groq** | about 1,000 requests/day and ~200k tokens/day **per model** (gpt-oss-120b, gpt-oss-20b, Qwen…). Limits count separately per model. | Main writer (fast) |
| **Google Gemini** | Newest Flash ≈ 20 req/day; **Flash-Lite ≈ 500 req/day** | Briefs, classification |
| **OpenRouter `:free` models** | 50 req/day (1,000/day after a one-time credit purchase) | Backup |
| **Cloudflare Workers AI** | 10,000 "neurons"/day | Small tasks: tagging, translation |
| **Self-hosted on Oracle ARM VM** (llama.cpp / Ollama, a 7–8B model, 4-bit) | **No limit**, but slow (~5–8 tokens/s) ≈ 200–400 briefs/day running 24/7 | Unlimited bulk briefs and translations |

### Budget math
A full article ≈ 5k input tokens (sources) + 1.2k output ≈ **6–7k tokens**. 200k tokens/day ÷ 6.5k ≈ **30 articles/day per Groq model**. Spread across 2–3 Groq models plus fallbacks, that gives **~60–90 full articles/day.**

### So the output comes in 3 tiers
| Tier | What | Count/day | AI cost |
|---|---|---|---|
| **A: Full article** | Full news-format article (§1) for the top-ranked stories | 40–80 | Big model (Groq) |
| **B: Brief** | Headline + 3 key points + sources. **Write 10 briefs in one AI call.** | 300–500 | Small model (Flash-Lite / Groq small / self-hosted) |
| **C: Card** | Original headline + snippet + link + cluster info | thousands | **No AI** |

A brief is **promoted to a full article** automatically when its story gains more sources, so important stories always get the full treatment.

**Token-saving tricks:** send the AI only the extracted *relevant paragraphs* rather than whole pages; batch small jobs; cache by story hash so nothing is written twice; use the smallest model that passes the checks.

---

## 5. How the data gets from the internet onto the website

```
┌─────────────── GitHub Actions (free, public repo = unlimited minutes) ───────────────┐
│ every 15 min  ingest.ts     RSS + GDELT + HN + arXiv + GitHub → raw_items            │
│ every 15 min  cluster.ts    embed (local model) → join/create stories                │
│ every 30 min  rank.ts       score stories → choose tier A / B / C                    │
│ every 30 min  write.ts      extract text → LLM (with fallback chain) → JSON article   │
│               verify.ts     number/quote/citation checks → APPROVED or PENDING       │
│               publish.ts    upsert into Neon → call /api/revalidate?tag=…            │
│ hourly        update.ts     stories with new sources → append timeline, refresh      │
│ nightly       archive.ts    old raw data → gzip JSONL → R2; prune; backup            │
└──────────────────────────────────────────────────────────────────────────────────────┘
                                      │ (later: the same scripts run on the Oracle VM via cron)
                                      ▼
                         Neon Postgres (published content)
                                      │
                                      ▼
   Next.js 16 on Vercel: pages are **prebuilt and cached at the CDN edge**.
   The pipeline calls a secret revalidate endpoint → only changed pages are rebuilt.
   Readers never wait for the AI or the database. They get static HTML in ~100 ms.
```

### Why this is efficient for users
- **Static, cached pages:** home, category, region and article pages are cached and rebuilt only when their data changes (on-demand revalidation by tag). Implement it with the Next 16 caching APIs; read `node_modules/next/dist/docs/` first, as `AGENTS.md` says.
- **No database query per visitor.** One article read = one CDN hit. That is what lets a free tier survive traffic spikes.
- **Small pages:** no news photos, so pages are light. Images come from the generated OG card (`/api/og`) or are skipped. Target < 100 KB of JS on article pages.
- **Live updates only where needed:** the "Developing" badge and the ticker poll a tiny cached JSON every 60 s, so the whole page doesn't reload.
- **Offline reading:** the PWA service worker caches the latest 50 articles.

### Repository layout
```
sudo-update/
├─ src/                    (Next.js website, already exists)
├─ pipeline/
│  ├─ sources/             rss.ts, gdelt.ts, hn.ts, arxiv.ts, github.ts
│  ├─ steps/               ingest.ts, cluster.ts, rank.ts, extract.ts, write.ts, verify.ts, publish.ts
│  ├─ llm/                 provider.ts (Groq → Gemini → OpenRouter → local), prompts/, schemas.ts
│  ├─ lib/                 canonicalize.ts, embed.ts, db.ts, r2.ts
│  └─ run.ts               CLI: `tsx pipeline/run.ts ingest`
├─ prisma/schema.prisma    (+ Source, RawItem, Story, StoryUpdate, Article fields)
├─ data/sources.json       the 150 feeds, editable without touching code
└─ .github/workflows/      pipeline.yml, archive.yml
```

---

## 6. Tools you need

| Layer | Tool | Why |
|---|---|---|
| Website | **Next.js 16 + React 19 + Tailwind 4** (existing) | Static generation + edge caching |
| ORM | **Prisma** (existing) | Same code works on Neon, Supabase or Oracle Postgres |
| Validation | **Zod** (existing) | Validates the AI's JSON output |
| RSS | `rss-parser` | Feed parsing |
| Article extraction | `@mozilla/readability` + `linkedom` | Clean article text |
| URL cleanup | `normalize-url` | Dedupe |
| Language detection | `franc` / `tinyld` | Route by language |
| Embeddings | `@huggingface/transformers` (multilingual-e5-small) | Free local clustering, any language |
| Vector search | `pgvector` | Similar stories, related articles |
| LLM SDKs | `groq-sdk`, `@google/genai`, `openai` (works for OpenRouter and llama.cpp servers) | Provider fallback chain |
| Self-hosted LLM | **llama.cpp server** or **Ollama** on Oracle ARM | Unlimited briefs |
| Scheduling | **GitHub Actions cron**, later `systemd` timers on Oracle | Free |
| Storage | Neon, Oracle Postgres, **Cloudflare R2** (`@aws-sdk/client-s3`) | Hot / warm / cold |
| Search | Postgres full-text first; **Meilisearch** on Oracle later | Fast typo-tolerant search |
| Analytics | Cloudflare Web Analytics / Umami | Free, privacy-friendly |
| Monitoring | Sentry free + a `/status` page from pipeline logs | Know when ingestion breaks |
| Newsletter | Resend / Buttondown free | Daily digest |
| Push | Web Push (VAPID, `web-push`) | Free breaking-news alerts |

---

## 7. UX research: what makes a news site good

Research and industry findings:

| Finding | Source | What we do |
|---|---|---|
| Most users **scan** pages rather than read word by word, in an F-shaped pattern | Nielsen Norman Group | Key Points box at the top, inverted pyramid, clear H2s, bold key facts |
| The biggest drivers of the online news experience are **article format** and **a good selection of stories on the homepage** | MeasuringU study (via Google's News UX Playbook) | Clean article template; homepage ranked by importance and diversity, not just recency |
| News sites "crammed full of links and distractions" make reading less pleasant | Martin Belam (ex-Guardian UX) | No sidebar clutter inside articles; related stories only **after** the article |
| Don't break the reading flow | inpublishing.co.uk | No mid-article popups, autoplay video or newsletter interstitials. Google also penalizes intrusive interstitials. |
| Ads ruin retention | UserTesting | No ads in the prototype |
| Mobile is the majority of news traffic | industry consensus | Design mobile-first, thumb-reachable navigation |
| Speed = retention | Core Web Vitals | LCP < 2.5 s, CLS < 0.1, static pages |

### Design rules from that research
1. **Readable body text:** 18–20 px, line height 1.6–1.7, **60–75 characters per line**, WCAG AA contrast.
2. ⚠️ **The current site uses monospace (Geist Mono) for everything.** That is great for the brand but tiring for 800-word articles. **Keep the terminal look for the chrome** (header, ticker, badges, metadata, timestamps, buttons) and set the **article body in a readable sans or serif** (Geist Sans / Inter / Source Serif). Think "terminal shell, newspaper inside".
3. Neon green on near-black is hard on the eyes for long reading. Inside articles, use off-white text (`#e6edf3`) on `#0d1117`, keep the accent only for links and citations, and **offer a light "paper" theme**.
4. Always show **published + updated time in UTC and the reader's local time**, plus reading time.
5. **Trust is visible:** source count, regions, confidence, the AI disclosure, and a "Report an error" link on every article.
6. Every article ends with: **timeline → sources → 3 related stories → newsletter signup**, in that order.
7. Keyboard shortcuts and the `curl` feed stay as power-user extras, not something the main flow depends on.
8. Accessibility: semantic HTML (`<article>`, `<time>`), alt text, focus styles, `prefers-reduced-motion` (turn off glitch effects and sound by default).

---

## 8. UI design

### Design system
| Token | Value |
|---|---|
| Chrome font | Geist Mono (existing) |
| Reading font | Geist Sans or Source Serif 4 (body 19px / 1.65) |
| Max content width | 680 px article column, 1200 px grid |
| Themes | Terminal Dark (default), Paper Light (new), plus the existing accent colors |
| Status colors | `DEVELOPING` amber · `UNCONFIRMED` red outline · `VERIFIED n sources` green |
| Region chips | 🌍 Global · Asia · Middle East · Africa · Europe · Americas · Oceania |

### Homepage (desktop)
```
┌────────────────────────────────────────────────────────────────────────────┐
│ sudo update_   World  AI  Tech  Science  Business  Climate    🔍  ☀/☾  ≡   │
│ ▸ BREAKING: … ▸ DEVELOPING: … ▸ …                          (ticker)        │
├──────────────────────────────────────────────┬─────────────────────────────┤
│  LEAD STORY                                  │  TOP 5 RIGHT NOW            │
│  Big headline                                │  1 Headline · 14 src · 2h   │
│  Dek …                                       │  2 Headline · 9 src · 3h    │
│  14 sources · 6 regions · 2h ago             │  3 …                        │
│  [Key points ▾]                              │  4 …                        │
│                                              │  5 …                        │
├──────────────────────────────────────────────┴─────────────────────────────┤
│  🌍 AROUND THE WORLD   [Asia] [Middle East] [Africa] [Europe] [Americas]   │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐                           │
│  │ card    │ │ card    │ │ card    │ │ card    │  ← one top story per region│
│  └─────────┘ └─────────┘ └─────────┘ └─────────┘                           │
├────────────────────────────────────────────────────────────────────────────┤
│  🤖 AI DESK            releases · papers · policy       [see all →]       │
│  ┌ brief ┐ ┌ brief ┐ ┌ brief ┐                                            │
├────────────────────────────────────────────────────────────────────────────┤
│  🔭 PERSPECTIVE OF THE DAY: one story, how 5 regions frame it              │
├────────────────────────────────────────────────────────────────────────────┤
│  📡 LIVE WIRE: everything, newest first (tier C cards, infinite scroll)    │
└────────────────────────────────────────────────────────────────────────────┘
```

### Mobile
```
┌───────────────────────┐
│ sudo update_   🔍  ≡  │
│ ▸ ticker …            │
│ [Top][World][AI][Tech]│ ← swipeable tabs
├───────────────────────┤
│ LEAD headline         │
│ 14 src · 2h           │
├───────────────────────┤
│ • Headline       2h   │ ← compact list, thumb-friendly
│ • Headline       3h   │
│ • …                   │
├───────────────────────┤
│ 🏠   🌍   🤖   🔖   👤  │ ← bottom nav: Home, World, AI, Saved, Me
└───────────────────────┘
```

### Article page
Uses the layout in §1. On desktop, a **sticky right rail** (outside the reading column) shows the sources list, the region map and a timeline mini-view. On mobile those collapse into tabs under the article: `Sources · Perspectives · Timeline · Comments`.

### Other pages
- `/world/[region]`: region front page
- `/story/[slug]/timeline`: full living timeline
- `/sources`: every source we use, with reliability and region (transparency)
- `/status`: pipeline health (last run, items today, articles today), which fits the terminal brand
- `/api`, `/docs`: the public JSON API and the MCP server for developers

---

## 9. Performance targets (users)

| Metric | Target |
|---|---|
| Time to first byte (cached) | < 200 ms worldwide |
| Largest Contentful Paint | < 1.8 s on 4G |
| JS on article page | < 100 KB |
| News freshness | Big stories on the site **≤ 30 min** after first reports |
| Uptime of reading | Independent of the pipeline: if the AI or ingestion fails, cached pages still serve |

---

## 10. Prototype roadmap

| Week | Deliverable |
|---|---|
| **1** | Move DB to Neon · new Prisma models (Source, RawItem, Story, StoryUpdate, article JSON fields) · `data/sources.json` with ~150 feeds · `ingest` + `normalize` in GitHub Actions |
| **2** | Local embeddings + clustering · ranking · tier selection · `/status` page |
| **3** | LLM provider chain + article/brief prompts + Zod schemas · verify checks · publish to `PENDING` |
| **4** | New article page (§1, §7 rules) · Paper theme · readable body font · story timeline |
| **5** | New homepage (§8) · region pages · revalidation webhook · sitemap + Google News sitemap + `NewsArticle` JSON-LD |
| **6** | Auto-publish for high-confidence stories · newsletter · PWA + push · Perspective Lens |
| **Beta** | Oracle Always Free VM: Postgres warm store + self-hosted LLM + pipeline cron · R2 archive · Hugging Face dataset · public API + MCP server |

---

## 11. Risks and how to handle them

| Risk | Mitigation |
|---|---|
| Free AI limits shrink again | Provider chain + self-hosted model on Oracle + tiered output |
| AI hallucination | Write only from source text, deterministic number/quote/citation checks, human queue for sensitive topics |
| Copyright | Synthesis from ≥ 2 sources, short quotes only, always link, no copied photos |
| A source blocks scraping | Fall back to RSS snippet + GDELT metadata; respect robots.txt |
| Free host terms | Vercel Hobby is non-commercial; move to Cloudflare Pages before any ads |
| Oracle reclaims the VM | Nightly backup to R2; the pipeline can fall back to GitHub Actions + Neon |
| Spam/duplicate stories | Canonical URLs + embedding clustering + source reliability scores |

---

## 12. Existing code to reuse

| Existing | New role |
|---|---|
| `Post` / admin moderation | Review queue for AI drafts (`PENDING`) |
| `/api/og` | Copyright-safe image for every story |
| `BroadcastTicker` | Breaking/developing stories |
| `/api/feed` (curl/ANSI), RSS | Developer distribution |
| Comments / boosts / profiles | Community layer that pure AI sites lack |
| Themes in `globals.css` | Add the "Paper" light reading theme |

---

### Sources for the numbers in this plan
- Cloudflare D1 limits: https://developers.cloudflare.com/d1/platform/limits · R2 pricing: https://developers.cloudflare.com/r2/pricing/
- Cloudflare Workers AI pricing: https://developers.cloudflare.com/workers-ai/platform/pricing/
- Neon free plan FAQ: https://neon.com/faqs/managed-postgres-databases-free-tier · Neon vs Supabase: https://neon.com/guides/neon-vs-supabase-free-plan
- Oracle Always Free resources: https://docs.oracle.com/iaas/Content/FreeTier/resourceref.htm
- Groq rate limits: https://console.groq.com/docs/rate-limits
- Gemini rate limits: https://ai.google.dev/gemini-api/docs/rate-limits
- OpenRouter limits: https://openrouter.ai/docs/api/reference/limits
- Google News UX Playbook: https://services.google.com/fh/files/events/pdf_news_ux_playbook.pdf
- NN/g Web UX study guide: https://www.nngroup.com/articles/web-ux-study-guide/
- Improving the online reading experience: https://inpublishing.co.uk/articles/improving-the-online-reading-experience-20870
- Seven UX lessons on reader retention: https://www.usertesting.com/blog/ux-lessons-on-reader-retention-for-news-websites
