// Every tunable of the pipeline lives here and can be overridden with an
// environment variable (GitHub Actions secrets/variables or a local .env).

function num(name: string, fallback: number): number {
  const v = process.env[name];
  const n = v ? Number(v) : NaN;
  return Number.isFinite(n) ? n : fallback;
}

function bool(name: string, fallback: boolean): boolean {
  const v = process.env[name];
  if (v === undefined || v === "") return fallback;
  return ["1", "true", "yes", "on"].includes(v.toLowerCase());
}

export const config = {
  // Ingestion
  maxItemAgeHours: num("MAX_ITEM_AGE_HOURS", 36),
  fetchTimeoutMs: num("FETCH_TIMEOUT_MS", 15000),
  fetchConcurrency: num("FETCH_CONCURRENCY", 8),
  disableSourceAfterFailures: num("DISABLE_SOURCE_AFTER_FAILURES", 8),
  hnMinScore: num("HN_MIN_SCORE", 150),

  // Clustering
  clusterWindowHours: num("CLUSTER_WINDOW_HOURS", 48),
  clusterMinShared: num("CLUSTER_MIN_SHARED", 3),
  clusterMinRatio: num("CLUSTER_MIN_RATIO", 0.5),

  // Writing budget per run (the run happens every 30 min)
  maxFullPerRun: num("MAX_FULL_PER_RUN", 3),
  maxBriefBatchesPerRun: num("MAX_BRIEF_BATCHES_PER_RUN", 2),
  briefBatchSize: num("BRIEF_BATCH_SIZE", 8),
  minSourcesFull: num("MIN_SOURCES_FULL", 3),
  minSourcesBrief: num("MIN_SOURCES_BRIEF", 2),
  rewriteAfterNewSources: num("REWRITE_AFTER_NEW_SOURCES", 3),
  maxSourcesPerArticle: num("MAX_SOURCES_PER_ARTICLE", 6),
  maxCharsPerSource: num("MAX_CHARS_PER_SOURCE", 2200),

  // Publishing
  autoPublish: bool("AUTO_PUBLISH", true),
  autoPublishMinConfidence: num("AUTO_PUBLISH_MIN_CONFIDENCE", 70),
  reviewSensitive: bool("REVIEW_SENSITIVE", true),

  // Retention
  /** How long news stays on the site before it is deleted (articles, stories, raw headlines). */
  newsRetentionHours: num("NEWS_RETENTION_HOURS", 72),

  siteUrl: (process.env.SITE_URL || "").replace(/\/$/, ""),
  revalidateSecret: process.env.REVALIDATE_SECRET || "",
  userAgent:
    process.env.PIPELINE_USER_AGENT ||
    "Mozilla/5.0 (compatible; SudoUpdateNewsBot/1.0; +https://github.com/codebyaminul/sudo-update)",
};
