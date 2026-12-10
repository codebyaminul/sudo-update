import { db } from "../lib/db";
import { config } from "../lib/config";
import { inParallel } from "../lib/http";

/**
 * Scores each active story: many independent outlets from many regions,
 * reported recently by reliable sources, rank highest.
 */
export async function rank() {
  const since = new Date(Date.now() - config.clusterWindowHours * 3600_000);
  const stories = await db.story.findMany({
    where: { lastSeenAt: { gte: since } },
    select: {
      id: true,
      category: true,
      items: { select: { sourceId: true, region: true, publishedAt: true, source: { select: { reliability: true } } } },
    },
  });

  const updates: { id: string; score: number; sourceCount: number; regions: string[] }[] = [];
  for (const story of stories) {
    if (!story.items.length) continue;
    const sources = new Map<string, number>();
    for (const i of story.items) sources.set(i.sourceId, i.source.reliability);
    const regions = [...new Set(story.items.map((i) => i.region))];
    const latest = Math.max(...story.items.map((i) => i.publishedAt.getTime()));
    const hoursOld = (Date.now() - latest) / 3600_000;
    const avgReliability = [...sources.values()].reduce((a, b) => a + b, 0) / sources.size;

    const score =
      Math.log2(1 + sources.size) * 10 +
      regions.filter((r) => r !== "Global").length * 4 +
      avgReliability / 10 +
      Math.max(0, 24 - hoursOld) / 2 +
      (story.category === "AI" || story.category === "TECH" ? 3 : 0);

    updates.push({ id: story.id, score: Math.round(score * 10) / 10, sourceCount: sources.size, regions });
  }

  // 10 updates at a time: one by one took minutes on a large first run.
  await inParallel(updates, 10, (u) =>
    db.story.update({ where: { id: u.id }, data: { score: u.score, sourceCount: u.sourceCount, regions: u.regions } })
  );
  return { ranked: stories.length };
}
