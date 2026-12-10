import { randomUUID } from "node:crypto";
import type { PostCategory, Prisma } from "@prisma/client";
import { db } from "../lib/db";
import { config } from "../lib/config";
import { slugify } from "../lib/text";
import { inParallel } from "../lib/http";

interface ActiveStory {
  id: string;
  keywords: Set<string>;
  isNew: boolean;
}

const KEYWORD_CAP = 40;

const CATEGORY_MAP: Record<string, PostCategory> = {
  WORLD: "GLOBAL_NEWS",
  AI: "AI",
  TECH: "TECH",
  SCIENCE: "SCIENCE",
  BUSINESS: "BUSINESS",
  CLIMATE: "CLIMATE",
  HEALTH: "HEALTH",
  CYBERSECURITY: "CYBERSECURITY",
  MARKETS: "MARKETS",
};

/** Keyword signals per desk. A headline's matches are weighed against the source's own desk. */
const SIGNALS: [PostCategory, RegExp][] = [
  ["AI", /\b(ai|a\.i\.|artificial intelligence|llms?|chatbots?|openai|anthropic|claude|gemini|deepmind|chatgpt|gpt-?\d*|machine learning|neural|generative|agentic|copilot|deepseek|mistral|hugging ?face)\b/gi],
  ["MARKETS", /\b(stocks?|shares?|equities|nasdaq|dow jones|s&p ?500|ftse|nikkei|sensex|nifty|dax|hang seng|bonds?|yields?|treasur(y|ies)|forex|dollar|euro|yen|rupee|currency|crypto|bitcoin|ethereum|ipo|earnings|dividend|investors?|rate (cut|hike)s?|interest rates?|federal reserve|ecb|central bank|inflation|oil prices?|brent|gold prices?|market rally|sell-?off|wall street)\b/gi],
  ["CYBERSECURITY", /\b(hack(ed|ers?|ing)?|breach(es)?|ransomware|malware|phishing|vulnerabilit(y|ies)|zero-day|cyber ?attacks?|cybersecurity|exploit(ed)?|ddos|data leak|spyware)\b/gi],
  ["CLIMATE", /\b(climate|emissions?|carbon|net zero|glaciers?|renewables?|solar|wind power|cop\d+|fossil fuels?|el ni[nñ]o)\b/gi],
  ["HEALTH", /\b(health|disease|virus|outbreak|vaccines?|hospitals?|cancer|malaria|cholera|mpox|measles|pandemic|drug approval|fda|mental health)\b/gi],
  ["SCIENCE", /\b(scientists?|study finds|researchers?|astronom\w*|nasa|esa|spacex|telescope|asteroid|planet|physics|fossil|species|genome|quantum|moon|mars|rocket launch)\b/gi],
  ["TECH", /\b(apple|google|microsoft|meta|amazon|samsung|tesla|smartphones?|iphone|android|chips?|semiconductors?|software|app|startup|gadget|broadband|5g|robot(s|ics)?|nvidia|tsmc)\b/gi],
  ["BUSINESS", /\b(economy|gdp|trade|tariffs?|exports?|imports?|merger|acquisition|layoffs?|ceo|company|profits?|revenue|recession|jobs report|unemployment)\b/gi],
];

export function guessCategory(title: string, sourceCategory?: string | null): PostCategory {
  const base = CATEGORY_MAP[sourceCategory ?? ""] ?? "GLOBAL_NEWS";
  const scores = new Map<PostCategory, number>();
  for (const [cat, re] of SIGNALS) {
    const hits = title.match(re)?.length ?? 0;
    // AI is the narrowest desk, so an AI headline from a general tech feed still lands on AI.
    if (hits) scores.set(cat, cat === "AI" ? hits * 2 : hits);
  }
  // The source's own desk is a strong prior (a markets feed stays MARKETS even if it mentions Nvidia).
  if (base !== "GLOBAL_NEWS") scores.set(base, (scores.get(base) ?? 0) + 1.5);
  let best: PostCategory = base;
  let bestScore = 0;
  for (const [cat, sc] of scores) {
    if (sc > bestScore) {
      best = cat;
      bestScore = sc;
    }
  }
  return best;
}

function similarity(tokens: string[], keywords: Set<string>) {
  let shared = 0;
  for (const t of tokens) if (keywords.has(t)) shared++;
  return { shared, ratio: tokens.length ? shared / tokens.length : 0 };
}

/**
 * Groups un-clustered raw items into stories. Two headlines belong to the same
 * story when they share enough distinctive words. This is deliberately
 * dependency-free; it can later be swapped for embeddings (pgvector).
 */
export async function cluster() {
  const since = new Date(Date.now() - config.clusterWindowHours * 3600_000);
  const stories = await db.story.findMany({
    where: { lastSeenAt: { gte: since } },
    select: { id: true, keywords: true },
  });
  const active: ActiveStory[] = stories.map((s) => ({ id: s.id, keywords: new Set(s.keywords), isNew: false }));

  const items = await db.rawItem.findMany({
    where: { storyId: null },
    orderBy: { publishedAt: "asc" },
    include: { source: { select: { category: true } } },
    take: 5000,
  });

  const assignments = new Map<string, string[]>(); // storyId -> itemIds
  // New stories are built in memory and saved in bulk at the end. Saving them one by one
  // meant thousands of database round trips on a busy run, which blew the 25-minute job limit.
  const newStories = new Map<string, Prisma.StoryCreateManyInput>();

  for (const item of items) {
    if (item.tokens.length < 3) continue;
    let best: ActiveStory | null = null;
    let bestShared = 0;
    for (const s of active) {
      const { shared, ratio } = similarity(item.tokens, s.keywords);
      if (shared >= config.clusterMinShared && ratio >= config.clusterMinRatio && shared > bestShared) {
        best = s;
        bestShared = shared;
      }
    }
    if (!best) {
      const id = `st_${randomUUID().replace(/-/g, "")}`;
      newStories.set(id, {
        id,
        slug: slugify(item.title, item.id.slice(-6)),
        title: item.title,
        keywords: [],
        category: guessCategory(item.title, item.source.category),
        regions: [item.region],
        firstSeenAt: item.publishedAt,
        lastSeenAt: item.publishedAt,
      });
      best = { id, keywords: new Set(item.tokens), isNew: true };
      active.push(best);
    } else if (best.keywords.size < KEYWORD_CAP) {
      for (const t of item.tokens) best.keywords.add(t);
    }
    const list = assignments.get(best.id) ?? [];
    list.push(item.id);
    assignments.set(best.id, list);
  }

  const now = new Date();
  const keywordsOf = (id: string) => [...active.find((s) => s.id === id)!.keywords].slice(0, KEYWORD_CAP);

  // 1. Create all new stories (a few queries instead of one per story).
  const created = [...newStories].map(([id, st]) => ({ ...st, keywords: keywordsOf(id), lastSeenAt: now }));
  for (let i = 0; i < created.length; i += 500) {
    await db.story.createMany({ data: created.slice(i, i + 500), skipDuplicates: true });
  }

  // 2. Point every raw item at its story: one UPDATE per 1,000 items.
  const pairs = [...assignments].flatMap(([storyId, itemIds]) => itemIds.map((id) => [id, storyId] as const));
  for (let i = 0; i < pairs.length; i += 1000) {
    const chunk = pairs.slice(i, i + 1000);
    await db.$executeRaw`
      UPDATE "RawItem" AS r SET "storyId" = v.sid
      FROM unnest(${chunk.map((p) => p[0])}::text[], ${chunk.map((p) => p[1])}::text[]) AS v(id, sid)
      WHERE r.id = v.id`;
  }

  // 3. Refresh keywords and lastSeenAt on existing stories that got new items, 10 at a time.
  const touchedExisting = [...assignments.keys()].filter((id) => !newStories.has(id));
  await inParallel(touchedExisting, 10, (storyId) =>
    db.story.update({ where: { id: storyId }, data: { keywords: keywordsOf(storyId), lastSeenAt: now } })
  );

  return { items: items.length, storiesCreated: created.length, storiesTouched: assignments.size };
}
