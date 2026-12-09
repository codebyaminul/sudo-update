import React from "react";
import prisma from "@/lib/prisma";
import { Activity, AlertTriangle, CheckCircle2 } from "lucide-react";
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
    return <p className="font-mono text-sm text-[var(--color-danger)]">Database not reachable: check DATABASE_URL.</p>;
  }
  const { runs, sources, itemsToday, storiesToday, published, pending } = data;
  const healthy = sources.filter((s) => s.enabled && s.failCount === 0).length;
  const last = runs[0];
  const lastStats = (last?.stats ?? {}) as { providers?: string[] };

  return (
    <div className="space-y-8 font-mono">
      <h1 className="text-xl font-bold text-[var(--text-main)] flex items-center gap-2">
        <Activity className="w-5 h-5 text-[var(--accent)]" /> $ systemctl status newsroom
      </h1>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
        {[
          ["LAST RUN", last ? timeAgo(last.startedAt) : "never"],
          ["ITEMS / 24H", itemsToday],
          ["STORIES / 24H", storiesToday],
          ["PUBLISHED / 24H", published],
          ["AWAITING REVIEW", pending],
        ].map(([label, value]) => (
          <div key={String(label)} className="border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3">
            <div className="text-[10px] text-[var(--text-dim)] tracking-widest">{label}</div>
            <div className="text-lg text-[var(--accent)] mt-1">{value}</div>
          </div>
        ))}
      </div>

      <div className="text-xs text-[var(--text-dim)]">
        AI providers configured: {lastStats.providers?.length ? lastStats.providers.join(", ") : "none yet (collecting news only)"} ·
        Sources healthy: {healthy}/{sources.length}
      </div>

      <section>
        <h2 className="text-xs tracking-widest text-[var(--accent)] mb-2">RECENT RUNS</h2>
        <div className="border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] text-xs">
          {runs.map((r) => {
            const st = (r.stats ?? {}) as { ingest?: { inserted?: number }; write?: { full?: number; briefs?: number }; seconds?: number };
            return (
              <div key={r.id} className="p-2 flex flex-wrap gap-x-4 gap-y-1">
                {r.error ? <AlertTriangle className="w-3.5 h-3.5 text-[var(--color-danger)]" /> : <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent)]" />}
                <span className="text-[var(--text-main)]">{utcStamp(r.startedAt)}</span>
                <span>new items: {st.ingest?.inserted ?? 0}</span>
                <span>full: {st.write?.full ?? 0}</span>
                <span>briefs: {st.write?.briefs ?? 0}</span>
                <span>{st.seconds ?? "?"}s</span>
                {r.error && <span className="text-[var(--color-danger)] truncate max-w-full">{r.error.split("\n")[0]}</span>}
              </div>
            );
          })}
          {!runs.length && <div className="p-2 text-[var(--text-dim)]">No runs yet. The GitHub Action runs every 30 minutes.</div>}
        </div>
      </section>

      <section>
        <h2 className="text-xs tracking-widest text-[var(--accent)] mb-2">SOURCES ({sources.length})</h2>
        <div className="grid sm:grid-cols-2 gap-x-6 text-xs">
          {sources.map((s) => (
            <div key={s.id} className="flex justify-between gap-2 py-1 border-b border-[var(--border-subtle)]">
              <span className={s.enabled ? (s.failCount ? "text-[var(--status-developing)]" : "text-[var(--text-main)]") : "text-[var(--color-danger)] line-through"}>
                {s.name} <span className="text-[var(--text-dim)]">· {s.region}</span>
              </span>
              <span className="text-[var(--text-dim)] shrink-0">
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