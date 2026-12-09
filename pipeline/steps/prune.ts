import { db } from "../lib/db";
import { config } from "../lib/config";

/** Keeps the free database small: old raw items and unwritten stories are removed. */
export async function prune() {
  const cutoff = new Date(Date.now() - config.rawRetentionDays * 24 * 3600_000);
  const items = await db.rawItem.deleteMany({ where: { createdAt: { lt: cutoff } } });
  const stories = await db.story.deleteMany({ where: { lastSeenAt: { lt: cutoff }, post: null } });
  const runs = await db.pipelineRun.deleteMany({ where: { startedAt: { lt: new Date(Date.now() - 30 * 24 * 3600_000) } } });
  return { rawItems: items.count, stories: stories.count, runs: runs.count };
}
