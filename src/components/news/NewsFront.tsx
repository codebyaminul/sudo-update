import React from "react";
import Link from "next/link";
import { Globe2, Radio, Cpu, Flame, ExternalLink, History } from "lucide-react";
import prisma from "@/lib/prisma";
import CategoryBadge from "@/components/ui/CategoryBadge";
import { isStoredArticle, type StoredArticle } from "@/lib/article";
import { timeAgo } from "./time";
import { SECTIONS } from "@/lib/sections";

const REGIONS = ["Asia", "Middle East", "Africa", "Europe", "Americas", "Oceania"];

async function loadFront() {
  const since = new Date(Date.now() - 72 * 3600_000);
  const [posts, wire] = await Promise.all([
    prisma.post.findMany({
      where: { origin: "AI", status: "APPROVED", updatedAt: { gte: since } },
      select: {
        id: true,
        title: true,
        dek: true,
        category: true,
        regions: true,
        sourceCount: true,
        tier: true,
        article: true,
        createdAt: true,
        updatedAt: true,
        story: { select: { score: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 80,
    }),
    prisma.story.findMany({
      where: { post: null, lastSeenAt: { gte: new Date(Date.now() - 24 * 3600_000) } },
      orderBy: { lastSeenAt: "desc" },
      take: 20,
      select: {
        id: true,
        title: true,
        sourceCount: true,
        lastSeenAt: true,
        items: { take: 1, orderBy: { publishedAt: "desc" }, select: { url: true, source: { select: { name: true } } } },
      },
    }),
  ]);
  return { posts, wire };
}

type FrontPost = Awaited<ReturnType<typeof loadFront>>["posts"][number];

function score(p: FrontPost) {
  const ageH = (Date.now() - p.updatedAt.getTime()) / 3600_000;
  return (p.story?.score ?? 0) + (p.tier === "FULL" ? 8 : 0) - ageH * 0.8;
}

function keyPoints(p: FrontPost): StoredArticle["keyPoints"] {
  return isStoredArticle(p.article) ? p.article.keyPoints : [];
}

function Meta({ p }: { p: FrontPost }) {
  return (
    <span className="font-mono text-[11px] text-[var(--text-dim)]">
      {p.sourceCount} src · {timeAgo(p.updatedAt)}
    </span>
  );
}

function RegionChip({ region }: { region: string }) {
  return (
    <span className="font-mono text-[10px] px-2 py-0.5 border border-[var(--border-bright)] text-[var(--text-dim)] rounded-none">
      {region}
    </span>
  );
}

export default async function NewsFront() {
  let data: Awaited<ReturnType<typeof loadFront>>;
  try {
    data = await loadFront();
  } catch {
    return null;
  }
  const { posts, wire } = data;
  if (!posts.length && !wire.length) return null;

  const ranked = [...posts].sort((a, b) => score(b) - score(a));
  const lead = ranked.find((p) => p.tier === "FULL") ?? ranked[0];
  const top = ranked.filter((p) => p.id !== lead?.id).slice(0, 5);
  const used = new Set([lead?.id, ...top.map((p) => p.id)]);

  const byRegion = REGIONS.map((region) => ({
    region,
    post: ranked.find((p) => !used.has(p.id) && p.regions.includes(region)),
  })).filter((r): r is { region: string; post: FrontPost } => !!r.post);
  byRegion.forEach((r) => used.add(r.post.id));

  const aiDesk = ranked.filter((p) => (p.category === "AI" || p.category === "TECH") && !used.has(p.id)).slice(0, 6);
  aiDesk.forEach((p) => used.add(p.id));

  const deskBlocks = SECTIONS.filter((s) => !["GLOBAL_NEWS", "AI", "TECH"].includes(s.category))
    .map((section) => ({ section, items: ranked.filter((p) => p.category === section.category && !used.has(p.id)).slice(0, 3) }))
    .filter((b) => b.items.length > 0);

  return (
    <section className="space-y-8" aria-label="Top news">
      {lead && (
        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          {/* Lead story */}
          <Link href={`/dispatch/${lead.id}`} className="group border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-7 hover:border-[var(--accent)] transition-colors">
            <div className="flex items-center gap-2 mb-3 font-mono text-[11px]">
              <span className="text-[var(--accent)] flex items-center gap-1"><Flame className="w-3.5 h-3.5" /> LEAD STORY</span>
              <CategoryBadge category={lead.category} />
            </div>
            <h2 className="reading !text-2xl sm:!text-3xl !leading-tight font-extrabold text-[var(--text-main)] group-hover:text-[var(--accent)]">{lead.title}</h2>
            {lead.dek && <p className="reading !text-base sm:!text-lg text-[var(--text-dim)] mt-3">{lead.dek}</p>}
            <ul className="reading !text-base mt-4 space-y-1.5">
              {keyPoints(lead).slice(0, 3).map((k, i) => (
                <li key={i} className="flex gap-2"><span className="text-[var(--accent)]">▸</span>{k.text}</li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Meta p={lead} />
              {lead.regions.slice(0, 4).map((r) => (
                <RegionChip key={r} region={r} />
              ))}
            </div>
          </Link>

          {/* Top 5 */}
          <div className="border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <h2 className="font-mono text-xs tracking-widest text-[var(--accent)] mb-3">TOP 5 RIGHT NOW</h2>
            <ol className="space-y-4">
              {top.map((p, i) => (
                <li key={p.id} className="flex gap-3">
                  <span className="font-mono text-lg text-[var(--border-bright)] leading-none">{i + 1}</span>
                  <Link href={`/dispatch/${p.id}`} className="group min-w-0">
                    <span className="reading !text-base !leading-snug font-semibold block group-hover:text-[var(--accent)]">{p.title}</span>
                    <Meta p={p} />
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {byRegion.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-mono text-xs tracking-widest text-[#59c2ff] flex items-center gap-2">
              <Globe2 className="w-4 h-4" /> AROUND THE WORLD
            </h2>
            <div className="flex gap-1">
              {["Asia", "Middle East", "Africa", "Europe", "Americas"].map((r) => (
                <RegionChip key={r} region={r} />
              ))}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {byRegion.map(({ region, post }) => (
              <Link key={region} href={`/dispatch/${post.id}`} className="group border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 hover:border-[#59c2ff] transition-colors">
                <div className="font-mono text-[10px] tracking-widest text-[#59c2ff] mb-2">{region.toUpperCase()}</div>
                <div className="reading !text-base !leading-snug font-semibold group-hover:text-[#59c2ff]">{post.title}</div>
                <div className="mt-2"><Meta p={post} /></div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {aiDesk.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-mono text-xs tracking-widest text-[var(--accent)] flex items-center gap-2">
              <Cpu className="w-4 h-4" /> AI &amp; TECH DESK
            </h2>
            <Link href="/section/ai" className="font-mono text-[10px] text-[var(--text-dim)] hover:text-[var(--accent)] underline underline-offset-4">see all →</Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {aiDesk.map((p) => (
              <Link key={p.id} href={`/dispatch/${p.id}`} className="group border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 hover:border-[var(--accent)] transition-colors">
                <CategoryBadge category={p.category} />
                <div className="reading !text-base !leading-snug font-semibold mt-2 group-hover:text-[var(--accent)]">{p.title}</div>
                {p.dek && <p className="reading !text-sm text-[var(--text-dim)] mt-1 line-clamp-2">{p.dek}</p>}
                <div className="mt-2"><Meta p={p} /></div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {deskBlocks.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {deskBlocks.map(({ section, items }) => (
            <div key={section.slug}>
              <Link href={`/section/${section.slug}`} className="font-mono text-xs tracking-widest text-[var(--accent)] hover:underline mb-2 inline-block">
                {section.label.toUpperCase()} →
              </Link>
              <ul className="space-y-2 border-t border-[var(--border-subtle)] pt-2">
                {items.map((p) => (
                  <li key={p.id}>
                    <Link href={`/dispatch/${p.id}`} className="reading !text-base !leading-snug font-semibold hover:text-[var(--accent)]">{p.title}</Link>
                    <div className="mt-0.5"><Meta p={p} /></div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {wire.length > 0 && (
        <div className="border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-mono text-xs tracking-widest text-[#ffb454] flex items-center gap-2">
              <Radio className="w-4 h-4" /> LIVE WIRE
              <span className="text-[var(--text-dim)] normal-case tracking-normal">· raw headlines, not yet written up</span>
            </h2>
          </div>
          <ul className="divide-y divide-[var(--border-subtle)]">
            {wire.map((s) => (
              <li key={s.id} className="py-2 flex items-start justify-between gap-3">
                <a href={s.items[0]?.url} target="_blank" rel="noopener noreferrer nofollow" className="reading !text-sm hover:text-[#ffb454] inline-flex gap-1">
                  {s.title}
                  <ExternalLink className="w-3 h-3 mt-1 shrink-0 opacity-60" />
                </a>
                <span className="font-mono text-[10px] text-[var(--text-dim)] shrink-0 text-right">
                  {s.items[0]?.source.name}
                  {s.sourceCount > 1 ? ` +${s.sourceCount - 1}` : ""} · {timeAgo(s.lastSeenAt)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}