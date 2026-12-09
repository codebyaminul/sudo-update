import type { PostCategory, PostStatus } from "@prisma/client";
import type { StoredArticle } from "../../src/lib/article";
import { db, getBotUserId } from "../lib/db";
import { config } from "../lib/config";

const CATEGORY: Record<string, PostCategory> = {
  AI: "AI",
  TECH: "TECH",
  WORLD: "GLOBAL_NEWS",
  GLOBAL_NEWS: "GLOBAL_NEWS",
  SCIENCE: "SCIENCE",
  BUSINESS: "BUSINESS",
  CLIMATE: "CLIMATE",
  HEALTH: "HEALTH",
  CYBERSECURITY: "CYBERSECURITY",
  MARKETS: "MARKETS",
};

export function decideStatus(a: StoredArticle): PostStatus {
  if (!config.autoPublish) return "PENDING";
  if (a.checks.sensitive && config.reviewSensitive) return "PENDING";
  if (a.checks.confidence < config.autoPublishMinConfidence) return "PENDING";
  return "APPROVED";
}

function plainText(a: StoredArticle): string {
  const parts = [a.dek, ...a.keyPoints.map((k) => `• ${k.text}`)];
  for (const b of a.body) if (b.type === "p") parts.push(b.text);
  return parts.join("\n\n").slice(0, 20000);
}

export type SaveResult = "created" | "updated" | "kept-previous" | "skipped-rejected";

export async function saveArticle(
  storyId: string,
  article: StoredArticle,
  category: string,
  regions: string[]
): Promise<{ result: SaveResult; status?: PostStatus; postId?: string }> {
  const existing = await db.post.findUnique({ where: { storyId }, select: { id: true, status: true, article: true } });
  let status = decideStatus(article);

  if (existing?.status === "REJECTED") return { result: "skipped-rejected" };
  // Never pull a live article offline because a rewrite scored lower; keep the old one.
  if (existing?.status === "APPROVED" && status !== "APPROVED") return { result: "kept-previous" };
  if (existing?.status === "PENDING" && status === "APPROVED") status = "APPROVED";

  const data = {
    title: article.headline.slice(0, 160),
    content: plainText(article),
    sourceUrl: article.sources[0]?.url ?? "",
    category: CATEGORY[category] ?? "GLOBAL_NEWS",
    status,
    origin: "AI" as const,
    tier: article.tier,
    dek: article.dek,
    dateline: article.dateline || null,
    regions,
    sourceCount: article.sources.length,
    confidence: article.checks.confidence,
    aiModel: `${article.provider}/${article.model}`,
    article: article as unknown as object,
  };

  if (existing) {
    await db.post.update({ where: { id: existing.id }, data });
    return { result: "updated", status, postId: existing.id };
  }
  const post = await db.post.create({ data: { ...data, storyId, authorId: await getBotUserId() } });
  return { result: "created", status, postId: post.id };
}

/** Ask the website to rebuild its cached pages. No-op if SITE_URL is unset. */
export async function revalidateSite(postIds: string[]) {
  if (!config.siteUrl || !config.revalidateSecret) {
    console.log("  (SITE_URL / REVALIDATE_SECRET not set: site refreshes on its own within 60 s)");
    return;
  }
  try {
    const res = await fetch(`${config.siteUrl}/api/revalidate`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-revalidate-secret": config.revalidateSecret },
      body: JSON.stringify({ postIds }),
    });
    console.log(`  revalidate → HTTP ${res.status}`);
  } catch (err) {
    console.warn(`  revalidate failed: ${err instanceof Error ? err.message : err}`);
  }
}
