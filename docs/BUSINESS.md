# Sudo Update — business, audience & marketing analysis (honest version)

_Last updated: December 2026_

## 1. The hard question first: why would anyone come here instead of CNN, BBC, Facebook or X?

Most people **won't**, and that's fine. A general news site run by one person and an AI cannot beat CNN or BBC on
reporting, trust or brand. It has no reporters and breaks no stories. Facebook and X win on habit, and a chatbot
answers "what happened today?" in seconds.

So Sudo Update shouldn't compete on **reporting**. It should compete on **what no single outlet gives you**:

| Need | CNN / BBC | Facebook / X | ChatGPT etc. | **Sudo Update** |
|---|---|---|---|---|
| How is this story covered in other regions? | One country's view | Algorithm bubble | Not shown | **Perspective lens on every story** |
| Can I check each claim? | Trust the brand | Rarely | Weak citations | **Numbered source on every sentence + confidence score** |
| The whole day in 3 minutes, no ads, no doomscroll | No | No | Only if you ask | **/today** |
| Is this widely confirmed or one outlet? | No | No | No | **Source count + "single source" label** |
| AI/tech news for builders, in the terminal, by API | No | No | Partly | **curl feed, RSS, API (next: MCP)** |

**The one-line pitch:** _"Every story, from every side of the world, with a source on every sentence: in 3 minutes."_

People already behave this way. Ground News built a paid business purely on showing coverage from different
sides. Techmeme has stayed profitable for nearly 20 years as a one-page **aggregator** of tech news. TLDR grew a
large paid-ad newsletter business by summarising tech news. None of them employ big newsrooms.

### Who the first 1,000 readers are (start narrow)
1. **Developers and AI builders** who want AI/tech news without hype, in the terminal, RSS or newsletter.
2. **South Asian and Bangladeshi readers** (your home advantage) who want world news with a non-Western lens,
   later in Bangla.
3. **Students, researchers and journalists** who want a quick way to compare coverage across regions.

Don't try to be "news for everyone". Be **the best for one group**, then widen.

## 2. Will it make a real impact on people's lives?

Honestly: **small at first, but real for the right people.**
- **News avoidance is at record levels** (Reuters Digital News Report 2026): many people stop reading because news
  is depressing, endless and one-sided. A calm 3-minute brief with no ads or popups helps exactly them.
- **Trust in AI answers is low** (only about a fifth trust chatbot news answers vs 37% who trust news in general).
  Showing the source for every sentence, and labelling uncertainty, is how an AI news site earns trust.
- **Seeing other regions' coverage** reduces bubble effects. That is a real social benefit, not just a feature.
- **Risk to manage:** if the AI gets facts wrong, the impact is negative. That's why the verify step,
  confidence scores, human review for sensitive stories and a visible corrections policy (now on `/about`) matter.

## 3. How will people find out it exists? (free marketing plan)

Search and social traffic to news sites is falling, so **don't rely on Google alone**. Go to where people
already read news and bring them a habit.

### Channels, in priority order
| # | Channel | Why | What to do | Cost |
|---|---|---|---|---|
| 1 | **Email newsletter** (beehiiv free plan, up to 2,500 subscribers) | You own the audience; it's also the best money-maker | Send the daily "/today" brief by email at a fixed time | $0 |
| 2 | **Telegram channel** (auto-posting already built) | Huge in South Asia, Middle East, Eastern Europe | Add the bot token; it posts the best 2 stories per run | $0 |
| 3 | **WhatsApp Channel** | Biggest messaging app in Bangladesh/India | Post the daily brief by hand (2 min/day) | $0 |
| 4 | **Bluesky** (auto-posting built), **X, Threads, LinkedIn** | Tech/journalist crowd | Post 1 "perspective lens" comparison per day as an image or thread | $0 |
| 5 | **Hacker News "Show HN", Product Hunt, dev.to, Reddit** | Developers love "news in your terminal via curl" | Launch once with the technical story ("$0 autonomous newsroom"); be honest that it's AI | $0 |
| 6 | **Facebook page + groups** | Main platform for Bangladeshi readers | Share the daily brief; later in Bangla | $0 |
| 7 | **Google Search / Google News** | Long-term traffic | Sitemaps, news sitemap and NewsArticle data are done; submit the site in Google Search Console and Google News Publisher Center | $0 |

### Things that spread on their own
- **"How the world covered it"** images: one story, 4 regions' headlines side by side. Very shareable.
- **Build in public:** post weekly on LinkedIn/X about building an autonomous newsroom for $0. Founders' stories
  travel further than the product itself.
- **Developer hooks:** `curl sudo-update.vercel.app/api/feed`, RSS, a public API, an MCP server. Developers share
  tools, not websites.

### Google warning (important)
Google's spam policy targets **"scaled content abuse"**: many pages generated mainly to rank, with little value.
It is not against AI, but against low value. To stay safe:
- Publish fewer, better articles (the pipeline already only writes full articles for stories with 3+ sources).
- Keep sources, AI disclosure, editorial policy and corrections visible (all done).
- Don't publish thin one-source briefs as indexable pages if quality drops; keep them in the Live Wire.

## 4. Can it make money?

**Yes, but not mainly from website ads, and not soon.** Here are realistic numbers.

### Website ads: the weakest option
- News sites earn roughly **$0.50–$2 per 1,000 pageviews** with Google AdSense (news pays poorly).
  10,000 visits a month ≈ **$5–20/month**.
- Better ad networks need traffic first: Raptive needs about 25,000 pageviews a month and Mediavine 50,000 sessions.
  Mediavine's "Journey" programme starts at about 1,000.
- Ads also break your "calm, clean reading" promise, which is a key reason people would come.
- **Legal note:** Vercel's free plan is **non-commercial only**. Before any ads or sponsors, move hosting to
  Cloudflare Pages/Workers (free, commercial use allowed) or pay for Vercel Pro ($20/mo).

### Better options, in order
| Model | When | Realistic income | Notes |
|---|---|---|---|
| **Newsletter sponsorships** | From ~1,000–5,000 subscribers | Tech newsletters charge about **$40–100 per 1,000 subscribers per send** | One clearly labelled sponsor line a day. 5,000 subs × $50 CPM × 20 sends ≈ $5,000/month |
| **beehiiv ad network / Boosts** | From a few hundred subscribers | Small but automatic | Paid to recommend other newsletters |
| **Developer API / MCP plans** | Once the API is stable | $5–50/month per user | Free tier + paid tier for higher limits, history, webhooks |
| **B2B monitoring** | Later | $50–500/month per client | "Alert me when my company/topic is covered, from which regions" for PR teams, NGOs, researchers |
| **Reader support** | Anytime | Small | "Buy me a coffee", GitHub Sponsors, Patreon |
| **Website ads** | 50k+ monthly visits | $50–200/month at that size | Last priority |

### Rough timeline (if you post consistently)
- **Months 0–3:** prototype, launch on HN/Product Hunt/Reddit, Telegram + newsletter. Goal: **500 subscribers**. $0.
- **Months 3–9:** daily brief habit, perspective images, Bangla edition. Goal: **2,000–5,000 subscribers**. First sponsors.
- **Months 9–18:** paid API/MCP plan, B2B alerts. Possible **$500–5,000/month**. This is not guaranteed; most
  newsletters never reach this, and the difference is consistency and a clear niche.

### Cautionary tale
**Artifact** (by Instagram's founders, with millions in funding) shut down its AI news app in 2024 because it
couldn't build a daily habit. Features alone don't win; **a daily habit delivered where people already are** (inbox,
Telegram, WhatsApp) does.

## 5. Better solutions I considered

| Idea | Verdict |
|---|---|
| Mobile app instead of website | **No for now.** The website is already a PWA; newsletters and Telegram do the "app" job for free |
| Rewriting every RSS item into an article | **No.** That's scaled content abuse; cluster first, write only multi-source stories (done) |
| Paid Claude/GPT for writing | Optional later. Free Groq/Gemini are enough for the prototype; Claude can be the "premium" writer for top stories |
| Store full articles from publishers | **No.** Copyright risk; summarise + link (done) |
| Daily audio brief (text-to-speech) | **Yes, next.** Cheap, unique, good for commuters |
| Bangla/Hindi/Arabic editions | **Yes, next.** Huge underserved audience; same pipeline, one extra translation step |
| Public MCP server | **Yes, next.** Lets ChatGPT/Claude/Cursor users pull your stories; strong developer marketing |

## 6. Your next 7 days (after setup)
1. Finish setup (`docs/SETUP.md`) and confirm the first workflow run on `/status`.
2. Create the Telegram channel + bot, and a Bluesky account; add their secrets.
3. Create a free beehiiv newsletter; link it from the site (I can add the signup box once you have the URL).
4. Submit the site to Google Search Console (sitemap: `/sitemap.xml`, news sitemap: `/news-sitemap.xml`).
5. Write a "Show HN: I built a $0 autonomous newsroom that shows every story from every region" post.
6. Post one "how the world covered it" image every day for two weeks; see what people share.

## Sources
- [Reuters Institute Digital News Report 2026: executive summary](https://reutersinstitute.politics.ox.ac.uk/digital-news-report/2026/dnr-executive-summary)
- [Press Gazette: news publishing trends for 2026](https://pressgazette.co.uk/publishers/digital-journalism/news-publishing-trends-for-2026/)
- [DCU: news avoidance highest ever in Ireland (DNR 2026)](https://www.dcu.ie/commsteam/news/2026/jun/news-avoidance-highest-it-has-ever-been-ireland-reuters-digital-news-report)
- [Google Search spam policies (scaled content abuse)](https://developers.google.com/search/docs/essentials/spam-policies)
- [Google: March 2024 core update and spam policies](https://developers.google.com/search/blog/2024/03/core-update-spam-policies)
- [Newor Media: AdSense alternatives and RPMs](https://newormedia.com/blog/best-adsense-alternatives/)
- [PPC Land: premium ad network approval thresholds](https://ppc.land/is-your-site-finally-ready-the-new-math-behind-premium-ad-network-approvals/)
- [beehiiv: newsletter CPM](https://beehiiv.com/blog/newsletter-cpm)
- [Dupple: advertising in newsletters](https://dupple.com/blog/advertising-in-newsletters)
