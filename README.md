# sudo update

**AI, cybersecurity & hacking, tech and markets news**, collected every 30 minutes from about 65 specialist
sources, grouped into stories, written as news articles by free AI models, fact-checked against the sources,
and published automatically. News is deleted after 3 days, so the site always shows what is happening now.
Sources live in [`data/sources.json`](data/sources.json); older world/science feeds are parked in
[`data/sources-archive.json`](data/sources-archive.json).

- **Turn it on:** [`docs/SETUP.md`](docs/SETUP.md) (about 15 minutes, works from a phone)
- **The plan and architecture:** [`docs/PLAN.md`](docs/PLAN.md)

## How it works

```
GitHub Actions (every 30 min)              Neon/Supabase Postgres            Next.js on Vercel
 ingest → cluster → rank → write → verify ──► Post / Story / RawItem ──► /, /dispatch/[id], /status
 (RSS, GDELT, HN, arXiv)  (Groq → Gemini → OpenRouter → Claude)        (pages cached, refreshed on publish)
```

| Folder | What |
|---|---|
| `pipeline/` | The newsroom: `run.ts` entry, `steps/` (ingest, cluster, rank, write, verify, publish, prune), `llm/` (providers, prompts, schemas) |
| `data/sources.json` | The news sources. Edit to add or remove. |
| `src/components/news/` | Article page, homepage front, shared time helpers |
| `src/app/status` | Pipeline health page |
| `.github/workflows/pipeline.yml` | The schedule |

## Local development

```bash
npm install
cp .env.example .env     # set DATABASE_URL and DIRECT_URL
npx prisma db push
npx tsx pipeline/run.ts  # one pipeline run (needs internet)
npm run dev
```
