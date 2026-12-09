import React from "react";
import prisma from "@/lib/prisma";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { timeAgo, utcStamp } from "@/components/news/time";

export const revalidate = 60;

export const metadata = {
  title: "Pipeline status // sudo update",
  description: "Live health of the Sudo Update news pipeline: runs, sources and AI providers.",
};

async function load() {
  const day = new Date(Date.now() - 24 * 3600_000);
  const [runs, sources, itemsToday, storiesToday, published, pending] = await Promise.all([
    prisma.pipelineRun.findMany({ orderBy: { startedAt: "desc" }, take: 12 }),
    prisma.source.findMany({ orderBy: [{ enabled: "asc" }, { failCount: "desc" }, { name: "asc" }] }),
    prisma.rawItem.count({ where: { createdAt: { gte: day } } }),
    prisma.story.count({ where: { firstSeenAt: { gte: day } } }),
    prisma.post.count({ where: { origin: "AI", status: "APPROVED", createdAt: { gte: day } } }),
    prisma.post.count({ where: { origin: "AI", status: "PENDING" } }),
  ]);
  return { runs, sources, itemsToday, storiesToday, published, pending };
}

export default async function StatusPage() {
  let data: Awaited<ReturnType<typeof load>>;
  try {
    data = await load();
  } catch {
    return <p className="text-sm text-[var(--color-danger)]">Database not reachable: check DATABASE_URL.</p>;
  }
  const { runs, sources, itemsToday, storiesToday, published, pending } = data;
  const healthy = sources.filter((s) => s.enabled && s.failCount === 0).length;
  const last = runs[0];
  const lastStats = (last?.stats ?? {}) as { providers?: string[] };

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-main)]">Newsroom status</h1>

      <div className="grid grid-cols-2 gap-6 text-center sm:grid-cols-5">
        {[
          ["Last run", last ? timeAgo(last.startedAt) : "never"],
          ["Items / 24h", itemsToday],
          ["Stories / 24h", storiesToday],
          ["Published / 24h", published],
          ["Awaiting review", pending],
        ].map(([label, value]) => (
          <div key={String(label)}>
            <div className="text-sm text-[var(--text-dim)]">{label}</div>
            <div className="mt-1 text-lg font-semibold text-[var(--text-main)]">{value}</div>
          </div>
        ))}
      </div>

      <div className="text-sm text-[var(--text-dim)]">
        AI providers configured: {lastStats.providers?.length ? lastStats.providers.join(", ") : "none yet (collecting news only)"} ·
        Sources healthy: {healthy}/{sources.length}
      </div>

      <section>
        <h2 className="mb-2 text-base font-semibold text-[var(--text-main)]">Recent runs</h2>
        <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] text-sm">
          {runs.map((r) => {
            const st = (r.stats ?? {}) as { ingest?: { inserted?: number }; write?: { full?: number; briefs?: number }; seconds?: number };
            return (
              <div key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                {r.error ? <AlertTriangle className="h-4 w-4 text-[var(--color-danger)]" /> : <CheckCircle2 className="h-4 w-4 text-[var(--status-verified)]" />}
                <span className="text-[var(--text-main)]">{utcStamp(r.startedAt)}</span>
                <span className="text-[var(--text-dim)]">new items: {st.ingest?.inserted ?? 0}</span>
                <span className="text-[var(--text-dim)]">full: {st.write?.full ?? 0}</span>
                <span className="text-[var(--text-dim)]">briefs: {st.write?.briefs ?? 0}</span>
                <span className="text-[var(--text-dim)]">{st.seconds ?? "?"}s</span>
                {r.error && <span className="max-w-full truncate text-[var(--color-danger)]">{r.error.split("\n")[0]}</span>}
              </div>
            );
          })}
          {!runs.length && <div className="py-2 text-[var(--text-dim)]">No runs yet. The GitHub Action runs every 30 minutes.</div>}
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-base font-semibold text-[var(--text-main)]">Sources ({sources.length})</h2>
        <div className="grid gap-x-6 text-sm sm:grid-cols-2">
          {sources.map((s) => (
            <div key={s.id} className="flex justify-between gap-2 border-b border-[var(--border-subtle)] py-1.5">
              <span className={s.enabled ? (s.failCount ? "text-[var(--status-developing)]" : "text-[var(--text-main)]") : "text-[var(--color-danger)] line-through"}>
                {s.name} <span className="text-[var(--text-dim)]">· {s.region}</span>
              </span>
              <span className="shrink-0 text-[var(--text-dim)]">
                {s.lastFetchAt ? timeAgo(s.lastFetchAt) : "—"}
                {s.failCount ? ` · ${s.failCount} fails` : ""}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
