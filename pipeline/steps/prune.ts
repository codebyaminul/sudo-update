import { db } from "../lib/db";
import { config } from "../lib/config";

/**
 * News on Sudo Update is short-lived: articles, stories and raw headlines older than
 * NEWS_RETENTION_HOURS (default 72 = 3 days) are deleted, so their links stop working and the
 * site always shows fresh news. Comments and boosts on a deleted article are removed with it.
 * Runs at the end of every pipeline run.
 */
export async function prune() {
  const cutoff = new Date(Date.now() - config.newsRetentionHours * 3600_000);

  const posts = await db.post.deleteMany({ where: { createdAt: { lt: cutoff } } });
  // Stories that are still getting new coverage stay, so a developing story isn't cut off mid-way.
  const stories = await db.story.deleteMany({ where: { lastSeenAt: { lt: cutoff }, post: null } });
  const items = await db.rawItem.deleteMany({ where: { createdAt: { lt: cutoff } } });
  const runs = await db.pipelineRun.deleteMany({ where: { startedAt: { lt: new Date(Date.now() - 14 * 24 * 3600_000) } } });

  return { posts: posts.count, stories: stories.count, rawItems: items.count, runs: runs.count };
}
