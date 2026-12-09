import type { PostCategory } from "@prisma/client";
import { db } from "../lib/db";
import { config } from "../lib/config";
import { slugify } from "../lib/text";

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
};

const AI_WORDS = /\b(ai|a\.i\.|artificial intelligence|llm|chatbot|openai|anthropic|claude|gemini|deepmind|chatgpt|gpt|machine learning|neural|nvidia|model release|agentic)\b/i;

function guessCategory(title: string, sourceCategory?: string | null): PostCategory {
  if (AI_WORDS.test(title)) return "AI";
  return CATEGORY_MAP[sourceCategory ?? ""] ?? "GLOBAL_NEWS";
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
  let created = 0;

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
      const story = await db.story.create({
        data: {
          slug: slugify(item.title, item.id.slice(-6)),
          title: item.title,
          keywords: item.tokens.slice(0, KEYWORD_CAP),
          category: guessCategory(item.title, item.source.category),
          regions: [item.region],
          firstSeenAt: item.publishedAt,
          lastSeenAt: item.publishedAt,
        },
      });
      best = { id: story.id, keywords: new Set(item.tokens), isNew: true };
      active.push(best);
      created++;
    } else if (best.keywords.size < KEYWORD_CAP) {
      for (const t of item.tokens) best.keywords.add(t);
    }
    const list = assignments.get(best.id) ?? [];
    list.push(item.id);
    assignments.set(best.id, list);
  }

  for (const [storyId, itemIds] of assignments) {
    await db.rawItem.updateMany({ where: { id: { in: itemIds } }, data: { storyId } });
    const story = active.find((s) => s.id === storyId)!;
    await db.story.update({
      where: { id: storyId },
      data: { keywords: [...story.keywords].slice(0, KEYWORD_CAP), lastSeenAt: new Date() },
    });
  }

  return { items: items.length, storiesCreated: created, storiesTouched: assignments.size };
}
