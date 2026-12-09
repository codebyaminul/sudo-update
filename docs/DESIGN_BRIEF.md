You are redesigning the user interface of an existing, working web app called **Sudo Update**. You decide the entire visual design and layout yourself. This brief only gives you context: what the product is, who it is for, what data each page has, and the technical rules you must respect. Nothing below is a design instruction.

## The product
Sudo Update is an international, autonomous news website. Every 30 minutes a background pipeline reads about 110 open news sources from every world region (public broadcasters, newspapers, official agencies, research feeds, markets feeds), groups reports about the same event into a "story", and has an AI write one neutral article from those sources. Every sentence carries a numbered citation to the original reporting. Before publishing, software checks numbers and quotes against the sources and gives the article a confidence score.

What makes it different from other news sites:
1. **Perspective lens:** for each story, how outlets from different regions (Europe, Middle East, South Asia, Asia, Africa, Americas, Oceania) frame it.
2. **Source on every sentence:** numbered citations, a source list, a confidence score, and an "unconfirmed / single source" label when only one outlet reports something.
3. **The day in 3 minutes:** a short daily brief.
4. **Developer-friendly:** RSS, a JSON feed and a feed readable in a terminal with `curl`.
5. **Transparency:** every article is labelled as written by AI, with the model and the checks shown.

The project name and current branding come from developer culture ("sudo update"). The current UI has a terminal/hacker look; you are free to keep, change or drop that.

## Audience
- Developers and AI builders who want AI and tech news without hype.
- International readers, especially South Asia (Bangladesh, India), who want world news from more than one country's point of view.
- Students, researchers and journalists comparing coverage across regions.
- Most readers are on phones; many on slow or metered connections.

## Pages and the data each one has
Routes (keep these URLs):
- `/`: homepage. Data: AI articles from the last 72 h (title, dek, category, regions, sourceCount, tier FULL or BRIEF, keyPoints, updatedAt, story score), "live wire" (raw headlines of stories not yet written up: title, first source name and URL, sourceCount, lastSeenAt), plus an older community feed of user-submitted posts with search and category filter.
- `/section/[slug]`: one page per desk. Slugs: world, ai, tech, markets, business, science, climate, health, cyber. Data: the section's articles and its live wire, plus a one-line description of the section. Markets must carry a "news, not financial advice" note.
- `/dispatch/[id]`: an article. AI articles have the full data model below; community posts have title, content, image URL, source URL, author, boosts, comments.
- `/today`: the 10 top stories of the last 24 h, each with 3 key points.
- `/about`: editorial policy, how AI is used, how articles are checked, corrections, sources and copyright, independence.
- `/status`: pipeline health: recent runs (time, duration, counts, errors), totals, list of sources with enabled/disabled, failure count and last error.
- `/submit`: form for users to submit a news item (title, content, category, image URL, source URL).
- `/auth/signin`, `/profile`, `/operator/[id]` (public profile of a user), `/admin` (moderation table: approve/reject/edit pending posts).
- Machine routes you don't design: `/rss.xml`, `/feed.xml`, `/api/*`, `/sitemap.xml`, `/news-sitemap.xml`, `/robots.txt`, `/api/og` (generates a share image from a title and category).

Global elements that exist today: a header with navigation and sign-in, a section menu, a scrolling ticker of the latest headlines, a footer, a command palette (keyboard shortcut) and a keyboard-shortcuts modal, a theme context with several accent colours, sound effects toggle.

## AI article data model (`post.article`, type `StoredArticle` in `src/lib/article.ts`)
- `headline`, `dek` (one sentence on why it matters), `dateline` (city), `tier` (FULL or BRIEF)
- `keyPoints`: 2–5 items, each `{ text, cites: number[] }`
- `body`: blocks `{ type: "p" | "h2" | "quote", text, cites }`
- `perspectives`: `{ region, framing, cites }[]` (may be empty)
- `unknowns`: strings (what sources don't yet confirm)
- `whatNext`: string (next expected development)
- `entities`: `{ name, type: person | org | place | product }[]`
- `sources`: `{ n, title, url, outlet, region, publishedAt }[]`
- `timeline`: `{ at, text }[]` (how the story developed and when the article was updated)
- `checks`: `{ confidence 0–100, unverifiedNumbers[], removedQuotes, badCitations, singleSource, sensitive }`
- `provider`, `model`, `generatedAt`
Post fields also available: `category`, `regions[]`, `sourceCount`, `confidence`, `createdAt`, `updatedAt`, `origin` (AI or HUMAN), boosts and comments.

Categories: GLOBAL_NEWS (shown as "World"), AI, TECH, MARKETS, BUSINESS, SCIENCE, CLIMATE, HEALTH, CYBERSECURITY, plus legacy community categories ESPORTS, CINEMA, SPORTS.

## Coming soon (leave room for them, don't build them)
- An image per article: a licensed photo (Wikimedia Commons, Unsplash or Pexels) with a photographer credit line, or else the generated title card. News agency photos are never used.
- A "Live" area with live news TV (embedded YouTube live channels), internet radio stations by region, and short hourly audio bulletins, with a player that keeps playing while the reader browses.
- Newsletter signup, follow topics, Bangla and other language editions, an audio version of the daily brief.

## Requirements that are not design choices
- Every AI article must visibly say it was written by AI from the listed sources, show its confidence and its sources, and keep each citation number linked to its source entry (anchor `#src-{n}`).
- Single-source stories must be visibly marked as unconfirmed.
- Accessible: WCAG 2.2 AA contrast, keyboard navigation, focus states, semantic HTML, `prefers-reduced-motion` respected.
- Fast on phones and slow networks: no heavy client-side libraries, no web fonts beyond the two already loaded (Geist Sans and Geist Mono via `next/font`), no images that don't carry information.
- No pop-ups or interstitials.
- Keep the NewsArticle JSON-LD and breadcrumb JSON-LD on article pages, and the metadata on every page.

## Technical rules
- Next.js 16 (App Router, React 19, Server Components by default; `params` is a Promise), TypeScript, Tailwind CSS v4 (`src/app/globals.css`), `lucide-react` icons, `clsx` + `tailwind-merge` (`cn` in `src/lib/utils.ts`). Read `node_modules/next/dist/docs/` before using Next.js APIs: this version differs from older ones.
- Don't change the database schema (`prisma/schema.prisma`), the pipeline (`pipeline/`), API routes or URLs. Change only presentation: `src/app/**/page.tsx`, `layout.tsx`, `globals.css`, `src/components/**`, `src/lib/sections.ts` labels.
- Pages read data on the server with Prisma and must still render (with an empty state) when the database is unreachable or empty.
- Keep existing behaviour working: sign-in, submit, comments, boosts, admin moderation, search, category filter, command palette, revalidation.
- `npm run build`, `npx tsc --noEmit` and `npm run lint` must pass.
