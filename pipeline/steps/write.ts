import type { StoredArticle, ArticleSource } from "../../src/lib/article";
import { db } from "../lib/db";
import { config } from "../lib/config";
import { mapLimit } from "../lib/http";
import { hostOf, truncate } from "../lib/text";
import { generateJson, hasQuotaLeft, availableProviders } from "../llm/provider";
import { fullArticlePrompt, briefBatchPrompt, type PromptSource, type BriefInput } from "../llm/prompts";
import { fullArticleSchema, briefBatchSchema } from "../llm/schemas";
import { extractArticleText } from "./extract";
import { verifyArticle, looksSensitive } from "./verify";
import { saveArticle } from "./publish";

/**
 * The model's desk wins, except when it falls back to the catch-all WORLD while
 * the clustering step already found a specific desk (e.g. MARKETS) from the
 * sources and headline keywords.
 */
const DESKS = ["AI", "TECH", "CYBERSECURITY", "MARKETS"];

/** The site has four desks only; anything else the AI suggests falls back to the story's desk. */
function pickCategory(llm: string, storyCategory: string): string {
  if (DESKS.includes(llm)) return llm;
  return DESKS.includes(storyCategory) ? storyCategory : "TECH";
}

const storyInclude = {
  post: { select: { id: true, tier: true, status: true, article: true } },
  items: {
    orderBy: { publishedAt: "asc" as const },
    select: {
      title: true,
      url: true,
      snippet: true,
      region: true,
      publishedAt: true,
      sourceId: true,
      source: { select: { name: true, reliability: true, kind: true } },
    },
  },
};

type StoryWithItems = Awaited<ReturnType<typeof loadCandidates>>[number];

async function loadCandidates() {
  const since = new Date(Date.now() - config.clusterWindowHours * 3600_000);
  return db.story.findMany({
    where: { lastSeenAt: { gte: since } },
    orderBy: { score: "desc" },
    take: 300,
    include: storyInclude,
  });
}

/** One item per outlet, most reliable outlets first. */
function pickSources(story: StoryWithItems, max: number) {
  const byOutlet = new Map<string, StoryWithItems["items"][number]>();
  for (const item of story.items) if (!byOutlet.has(item.sourceId)) byOutlet.set(item.sourceId, item);
  return [...byOutlet.values()].sort((a, b) => b.source.reliability - a.source.reliability).slice(0, max);
}

function outletName(item: StoryWithItems["items"][number]) {
  // Aggregators (GDELT, Hacker News) point to many outlets; show the real host.
  return item.source.kind === "GDELT" || item.source.kind === "HN" ? hostOf(item.url) : item.source.name;
}

function toArticleSources(items: StoryWithItems["items"]): ArticleSource[] {
  return items.map((it, i) => ({
    n: i + 1,
    title: it.title,
    url: it.url,
    outlet: outletName(it),
    region: it.region,
    publishedAt: it.publishedAt.toISOString(),
  }));
}

function needsFull(story: StoryWithItems): boolean {
  if (story.sourceCount < config.minSourcesFull) return false;
  if (!story.post) return true;
  if (story.post.tier === "BRIEF") return true;
  const grewEnough = story.sourceCount >= story.writtenCount + config.rewriteAfterNewSources;
  const oldEnough = !story.writtenAt || Date.now() - story.writtenAt.getTime() > 2 * 3600_000;
  return grewEnough && oldEnough;
}

function needsBrief(story: StoryWithItems): boolean {
  if (story.post) return false;
  if (story.sourceCount >= config.minSourcesBrief) return true;
  // Single-source primary announcements (e.g. an official AI lab blog post).
  const top = story.items[0]?.source.reliability ?? 0;
  return story.sourceCount === 1 && top >= 85 && (story.category === "AI" || story.category === "CYBERSECURITY");
}

async function writeFull(story: StoryWithItems) {
  const items = pickSources(story, config.maxSourcesPerArticle);
  const texts = await mapLimit(items, 4, (it) => extractArticleText(it.url, config.maxCharsPerSource));
  const promptSources: PromptSource[] = items.map((it, i) => {
    const extracted = texts[i] instanceof Error ? "" : (texts[i] as string);
    return {
      n: i + 1,
      outlet: outletName(it),
      region: it.region,
      published: it.publishedAt.toISOString().slice(0, 16).replace("T", " ") + " UTC",
      title: it.title,
      text: extracted || it.snippet || it.title,
    };
  });

  const { system, user } = fullArticlePrompt(promptSources);
  const { data, model, provider } = await generateJson(fullArticleSchema, { system, user, tier: "full", maxTokens: 3000 });

  const checks = verifyArticle(data, promptSources.map((s) => `${s.title}. ${s.text}`), items.length);
  const sensitive = data.sensitive || looksSensitive(`${data.headline} ${data.dek} ${data.body.map((b) => b.text).join(" ")}`);

  const previous = story.post?.article as StoredArticle | null | undefined;
  const timeline = previous?.timeline ? [...previous.timeline] : [];
  timeline.unshift({
    at: new Date().toISOString(),
    text: previous ? `Updated with ${items.length} sources: ${data.dek}` : `First published from ${items.length} sources.`,
  });

  const article: StoredArticle = {
    version: 1,
    tier: "FULL",
    headline: data.headline,
    dek: data.dek,
    dateline: data.dateline,
    keyPoints: data.keyPoints.slice(0, 3),
    body: data.body,
    perspectives: data.perspectives,
    unknowns: data.unknowns,
    whatNext: data.whatNext,
    entities: data.entities,
    sources: toArticleSources(items),
    timeline: timeline.slice(0, 20),
    checks: { ...checks, singleSource: items.length < 2, sensitive },
    provider,
    model,
    generatedAt: new Date().toISOString(),
  };

  const regions = [...new Set([...story.regions, ...data.regions])].filter(Boolean);
  const saved = await saveArticle(story.id, article, pickCategory(data.category, story.category), regions);
  await db.story.update({ where: { id: story.id }, data: { writtenCount: story.sourceCount, writtenAt: new Date() } });
  if (previous && saved.result === "updated") {
    await db.storyUpdate.create({ data: { storyId: story.id, summary: timeline[0].text } });
  }
  return { ...saved, headline: article.headline, confidence: checks.confidence };
}

async function writeBriefBatch(stories: StoryWithItems[]) {
  const inputs: (BriefInput & { story: StoryWithItems; items: StoryWithItems["items"] })[] = stories.map((story) => {
    const items = pickSources(story, 4);
    return {
      id: story.id,
      story,
      items,
      sources: items.map((it, i) => ({
        n: i + 1,
        outlet: outletName(it),
        region: it.region,
        published: it.publishedAt.toISOString(),
        title: it.title,
        text: it.snippet ? truncate(it.snippet, 350) : "",
      })),
    };
  });

  const { system, user } = briefBatchPrompt(inputs);
  const { data, model, provider } = await generateJson(briefBatchSchema, { system, user, tier: "brief", maxTokens: 4000 });

  const results = [];
  for (const brief of data.briefs) {
    const input = inputs.find((i) => i.id === brief.id);
    if (!input) continue;
    const checks = verifyArticle(brief, input.sources.map((s) => `${s.title}. ${s.text}`), input.items.length);
    const sensitive = brief.sensitive || looksSensitive(`${brief.headline} ${brief.keyPoints.map((k) => k.text).join(" ")}`);
    const article: StoredArticle = {
      version: 1,
      tier: "BRIEF",
      headline: brief.headline,
      dek: brief.dek,
      keyPoints: brief.keyPoints,
      body: [],
      perspectives: [],
      unknowns: [],
      entities: [],
      sources: toArticleSources(input.items),
      timeline: [{ at: new Date().toISOString(), text: `Brief published from ${input.items.length} source(s).` }],
      checks: { ...checks, singleSource: input.items.length < 2, sensitive },
      provider,
      model,
      generatedAt: new Date().toISOString(),
    };
    const saved = await saveArticle(input.story.id, article, pickCategory(brief.category, input.story.category), input.story.regions);
    await db.story.update({ where: { id: input.story.id }, data: { writtenCount: input.story.sourceCount, writtenAt: new Date() } });
    results.push({ ...saved, headline: brief.headline, confidence: checks.confidence });
  }
  return results;
}

export async function write() {
  const providers = availableProviders();
  if (!providers.length) {
    console.log("  No AI keys configured yet: skipping writing. News is still collected and shown in the Live Wire.");
    return { skipped: true, full: 0, briefs: 0, postIds: [] as string[] };
  }

  const candidates = await loadCandidates();
  const postIds: string[] = [];
  let full = 0;
  let briefs = 0;
  let errors = 0;
  const attempted = new Set<string>();

  for (const story of candidates.filter(needsFull).slice(0, config.maxFullPerRun)) {
    if (!hasQuotaLeft()) break;
    attempted.add(story.id);
    try {
      const r = await writeFull(story);
      full++;
      if (r.postId) postIds.push(r.postId);
      console.log(`  ✎ FULL  [${r.status ?? r.result}] (${r.confidence}%) ${r.headline}`);
    } catch (err) {
      errors++;
      console.warn(`  ✗ full article failed for "${story.title}": ${err instanceof Error ? err.message : err}`);
    }
  }

  const briefCandidates = candidates
    .filter((s) => !attempted.has(s.id) && needsBrief(s))
    .slice(0, config.briefBatchSize * config.maxBriefBatchesPerRun);
  for (let i = 0; i < briefCandidates.length; i += config.briefBatchSize) {
    if (!hasQuotaLeft()) break;
    try {
      const rs = await writeBriefBatch(briefCandidates.slice(i, i + config.briefBatchSize));
      for (const r of rs) {
        briefs++;
        if (r.postId) postIds.push(r.postId);
        console.log(`  ✎ BRIEF [${r.status ?? r.result}] (${r.confidence}%) ${r.headline}`);
      }
    } catch (err) {
      errors++;
      console.warn(`  ✗ brief batch failed: ${err instanceof Error ? err.message : err}`);
    }
  }

  return { skipped: false, full, briefs, errors, postIds: [...new Set(postIds)] };
}
