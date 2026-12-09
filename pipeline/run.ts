// Entry point:  npx tsx pipeline/run.ts [all|ingest|cluster|rank|write|social|prune]
// Runs every 30 minutes in GitHub Actions (.github/workflows/pipeline.yml).

import { db } from "./lib/db";
import { syncSources, ingest } from "./steps/ingest";
import { cluster } from "./steps/cluster";
import { rank } from "./steps/rank";
import { write } from "./steps/write";
import { prune } from "./steps/prune";
import { social } from "./steps/social";
import { revalidateSite } from "./steps/publish";
import { usage, availableProviders } from "./llm/provider";

async function main() {
  const step = process.argv[2] || "all";
  if (!process.env.DATABASE_URL) {
    console.log("DATABASE_URL is not set: add it as a GitHub Actions secret. Nothing to do.");
    return;
  }

  const run = await db.pipelineRun.create({ data: {} });
  const stats: Record<string, unknown> = { step, providers: availableProviders() };
  const t0 = Date.now();
  const time = async <T>(name: string, fn: () => Promise<T>) => {
    const s = Date.now();
    console.log(`▶ ${name}`);
    const out = await fn();
    console.log(`  ${name} done in ${((Date.now() - s) / 1000).toFixed(1)}s →`, JSON.stringify(out));
    stats[name] = out;
    return out;
  };

  try {
    if (step === "all" || step === "ingest") {
      await time("sources", syncSources);
      await time("ingest", ingest);
    }
    if (step === "all" || step === "cluster") await time("cluster", cluster);
    if (step === "all" || step === "rank") await time("rank", rank);
    if (step === "all" || step === "write") {
      const w = await time("write", write);
      if (w.postIds.length) await revalidateSite(w.postIds);
    }
    if (step === "all" || step === "social") await time("social", social);
    // Prune once a day (the 03:xx UTC run) or when asked explicitly.
    if (step === "prune" || (step === "all" && new Date().getUTCHours() === 3 && new Date().getUTCMinutes() < 30)) {
      await time("prune", prune);
    }
    stats.llmUsage = usage;
    stats.seconds = Math.round((Date.now() - t0) / 1000);
    await db.pipelineRun.update({ where: { id: run.id }, data: { finishedAt: new Date(), stats: stats as object } });
    console.log(`✔ pipeline finished in ${stats.seconds}s`);
  } catch (err) {
    const message = err instanceof Error ? err.stack || err.message : String(err);
    await db.pipelineRun.update({ where: { id: run.id }, data: { finishedAt: new Date(), stats: stats as object, error: message } });
    throw err;
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
