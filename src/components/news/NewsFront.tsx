import React from "react";
import Link from "next/link";
import { Globe2, Radio, Cpu, Flame, ExternalLink, Telescope } from "lucide-react";
import prisma from "@/lib/prisma";
import CategoryBadge from "@/components/ui/CategoryBadge";
import TerminalImage from "@/components/ui/TerminalImage";
import { isStoredArticle, type StoredArticle } from "@/lib/article";
import { timeAgo } from "./time";
import { SECTIONS } from "@/lib/sections";
import { DEMO_POSTS } from "@/lib/mock-data";
import type { PostCategory } from "@prisma/client";

const REGIONS = ["Asia", "Middle East", "Africa", "Europe", "Americas", "Oceania"];

/** Unified shape for both DB stories and demo fallback posts. */
interface FrontPost {
  id: string;
  title: string;
  dek: string | null;
  category: PostCategory;
  regions: string[];
  sourceCount: number;
  tier: string | null;
  article: unknown;
  imageUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
  score: number;
}

interface WireItem {
  id: string;
  title: string;
  url: string | null;
  sourceName: string;
  sourceCount: number;
  at: Date;
}

async function loadFront(): Promise<{ posts: FrontPost[]; wire: WireItem[] }> {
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
        imageUrl: true,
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

  const mapped: FrontPost[] = posts.map((p) => {
    const ageH = (Date.now() - p.updatedAt.getTime()) / 3600_000;
    return {
      id: p.id,
      title: p.title,
      dek: p.dek,
      category: p.category,
      regions: p.regions,
      sourceCount: p.sourceCount,
      tier: p.tier,
      article: p.article,
      imageUrl: p.imageUrl,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      score: (p.story?.score ?? 0) + (p.tier === "FULL" ? 8 : 0) - ageH * 0.8,
    };
  });

  return {
    posts: mapped,
    wire: wire.map((s) => ({
      id: s.id,
      title: s.title,
      url: s.items[0]?.url ?? null,
      sourceName: s.items[0]?.source.name ?? "wire",
      sourceCount: s.sourceCount,
      at: s.lastSeenAt,
    })),
  };
}

/** Demo-mode region tags so the front page sections render without a database. */
const DEMO_REGIONS: Record<string, string[]> = {
  post_sample_001: ["Americas"],
  post_sample_002: ["Americas", "Europe"],
  post_sample_003: ["Asia", "Americas"],
  post_sample_004: ["Europe"],
  post_sample_005: ["Europe", "Middle East"],
  post_sample_006: ["Europe", "Global"],
};

function loadDemoFront(): { posts: FrontPost[]; wire: WireItem[] } {
  const posts: FrontPost[] = DEMO_POSTS.map((p) => {
    const ageH = (Date.now() - p.updatedAt.getTime()) / 3600_000;
    return {
      id: p.id,
      title: p.title,
      dek: p.content,
      category: p.category,
      regions: DEMO_REGIONS[p.id] ?? [],
      sourceCount: 1,
      tier: null,
      article: null,
      imageUrl: p.imageUrl,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      score: -ageH,
    };
  });
  const wire: WireItem[] = DEMO_POSTS.slice(0, 4).map((p) => ({
    id: `wire-${p.id}`,
    title: p.title,
    url: p.sourceUrl,
    sourceName: hostOf(p.sourceUrl),
    sourceCount: 1,
    at: p.updatedAt,
  }));
  return { posts, wire };
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "source";
  }
}

function keyPoints(p: FrontPost): StoredArticle["keyPoints"] {
  return isStoredArticle(p.article) ? p.article.keyPoints : [];
}

function perspectives(p: FrontPost): StoredArticle["perspectives"] {
  return isStoredArticle(p.article) ? p.article.perspectives : [];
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
    <span className="font-mono text-[10px] px-2 py-0.5 border border-[var(--border-bright)] text-[var(--text-dim)]">
      {region}
    </span>
  );
}

function SectionHeading({
  icon,
  children,
  right,
  accent = "text-[var(--accent)]",
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
  right?: React.ReactNode;
  accent?: string;
}) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className={`font-mono text-xs tracking-widest flex items-center gap-2 ${accent}`}>
        {icon}
        {children}
      </h2>
      {right}
    </div>
  );
}

export default async function NewsFront() {
  let posts: FrontPost[];
  let wire: WireItem[];
  try {
    const data = await loadFront();
    posts = data.posts;
    wire = data.wire;
    if (!posts.length && !wire.length) {
      const demo = loadDemoFront();
      posts = demo.posts;
      wire = demo.wire;
    }
  } catch {
    const demo = loadDemoFront();
    posts = demo.posts;
    wire = demo.wire;
  }
  if (!posts.length && !wire.length) return null;

  const ranked = [...posts].sort((a, b) => b.score - a.score);
  const lead = ranked.find((p) => p.tier === "FULL") ?? ranked[0];
  const top = ranked.filter((p) => p.id !== lead?.id).slice(0, 5);
  const used = new Set<string>([lead?.id, ...top.map((p) => p.id)]);

  // Perspective of the day: the story covered by the most regions.
  const perspective =
    [...ranked].sort((a, b) => b.regions.length - a.regions.length).find((p) => p.regions.length > 1) ??
    ranked.find((p) => p.category === "GLOBAL_NEWS");
  if (perspective) used.add(perspective.id);

  const byRegion = REGIONS.map((region) => ({
    region,
    post: ranked.find((p) => !used.has(p.id) && p.regions.includes(region)),
  })).filter((r): r is { region: string; post: FrontPost } => !!r.post);
  byRegion.forEach((r) => used.add(r.post.id));

  const aiDesk = ranked
    .filter((p) => (p.category === "AI" || p.category === "TECH") && !used.has(p.id))
    .slice(0, 6);
  aiDesk.forEach((p) => used.add(p.id));

  const deskBlocks = SECTIONS.filter((s) => !["GLOBAL_NEWS", "AI", "TECH"].includes(s.category))
    .map((section) => ({
      section,
      items: ranked.filter((p) => p.category === section.category && !used.has(p.id)).slice(0, 3),
    }))
    .filter((b) => b.items.length > 0);

  const perspectiveFrames = perspective ? perspectives(perspective) : [];

  return (
    <section className="space-y-10" aria-label="Top news">
      {/* ---------- Lead story + Top 5 ---------- */}
      {lead && (
        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <Link
            href={`/dispatch/${lead.id}`}
            className="group border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--accent)] transition-colors overflow-hidden"
          >
            {lead.imageUrl && (
              <div className="border-b border-[var(--border-subtle)]">
                <TerminalImage src={lead.imageUrl} alt={lead.title} aspectRatio="wide" />
              </div>
            )}
            <div className="p-5 sm:p-7">
              <div className="flex items-center gap-2 mb-3 font-mono text-[11px]">
                <span className="text-[var(--accent)] flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5" /> LEAD STORY
                </span>
                <CategoryBadge category={lead.category} />
              </div>
              <h2 className="reading !text-2xl sm:!text-3xl !leading-tight font-extrabold text-[var(--text-main)] group-hover:text-[var(--accent)]">
                {lead.title}
              </h2>
              {lead.dek && (
                <p className="reading !text-base sm:!text-lg text-[var(--text-dim)] mt-3 line-clamp-3">
                  {lead.dek}
                </p>
              )}
              {keyPoints(lead).length > 0 && (
                <ul className="reading !text-base mt-4 space-y-1.5">
                  {keyPoints(lead).slice(0, 3).map((k, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-[var(--accent)]">▸</span>
                      {k.text}
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Meta p={lead} />
                {lead.regions.slice(0, 4).map((r) => (
                  <RegionChip key={r} region={r} />
                ))}
              </div>
            </div>
          </Link>

          <div className="border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <h2 className="font-mono text-xs tracking-widest text-[var(--accent)] mb-3">
              TOP 5 RIGHT NOW
            </h2>
            <ol className="space-y-4">
              {top.map((p, i) => (
                <li key={p.id} className="flex gap-3">
                  <span className="font-mono text-lg text-[var(--border-bright)] leading-none">
                    {i + 1}
                  </span>
                  <Link href={`/dispatch/${p.id}`} className="group min-w-0">
                    <span className="reading !text-base !leading-snug font-semibold block group-hover:text-[var(--accent)]">
                      {p.title}
                    </span>
                    <Meta p={p} />
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {/* ---------- Around the world ---------- */}
      {byRegion.length > 0 && (
        <div>
          <SectionHeading
            icon={<Globe2 className="w-4 h-4" />}
            accent="text-[var(--cat-science)]"
            right={
              <div className="hidden sm:flex gap-1">
                {REGIONS.slice(0, 5).map((r) => (
                  <RegionChip key={r} region={r} />
                ))}
              </div>
            }
          >
            AROUND THE WORLD
          </SectionHeading>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {byRegion.map(({ region, post }) => (
              <Link
                key={region}
                href={`/dispatch/${post.id}`}
                className="group border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 hover:border-[var(--cat-science)] transition-colors"
              >
                <div className="font-mono text-[10px] tracking-widest text-[var(--cat-science)] mb-2">
                  {region.toUpperCase()}
                </div>
                <div className="reading !text-base !leading-snug font-semibold group-hover:text-[var(--cat-science)]">
                  {post.title}
                </div>
                <div className="mt-2">
                  <Meta p={post} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ---------- AI desk ---------- */}
      {aiDesk.length > 0 && (
        <div>
          <SectionHeading
            icon={<Cpu className="w-4 h-4" />}
            right={
              <Link
                href="/section/ai"
                className="font-mono text-[10px] text-[var(--text-dim)] hover:text-[var(--accent)] underline underline-offset-4"
              >
                see all →
              </Link>
            }
          >
            AI &amp; TECH DESK
          </SectionHeading>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {aiDesk.map((p) => (
              <Link
                key={p.id}
                href={`/dispatch/${p.id}`}
                className="group border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 hover:border-[var(--accent)] transition-colors"
              >
                <CategoryBadge category={p.category} />
                <div className="reading !text-base !leading-snug font-semibold mt-2 group-hover:text-[var(--accent)]">
                  {p.title}
                </div>
                {p.dek && (
                  <p className="reading !text-sm text-[var(--text-dim)] mt-1 line-clamp-2">{p.dek}</p>
                )}
                <div className="mt-2">
                  <Meta p={p} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ---------- Perspective of the day ---------- */}
      {perspective && (
        <div className="border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-6">
          <SectionHeading icon={<Telescope className="w-4 h-4" />} accent="text-[var(--cat-science)]">
            PERSPECTIVE OF THE DAY
          </SectionHeading>
          <Link href={`/dispatch/${perspective.id}`} className="group block">
            <h3 className="reading !text-xl !leading-snug font-bold group-hover:text-[var(--accent)]">
              {perspective.title}
            </h3>
          </Link>
          {perspectiveFrames.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 mt-4">
              {perspectiveFrames.slice(0, 6).map((f, i) => (
                <div key={i} className="border border-[var(--border-subtle)] p-3">
                  <div className="font-mono text-[10px] tracking-widest text-[var(--cat-science)] mb-1">
                    {f.region.toUpperCase()}
                  </div>
                  <p className="reading !text-sm">{f.framing}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] text-[var(--text-dim)]">
                One story, framed differently in each region:
              </span>
              {perspective.regions.map((r) => (
                <RegionChip key={r} region={r} />
              ))}
              <Meta p={perspective} />
            </div>
          )}
        </div>
      )}

      {/* ---------- Desk blocks ---------- */}
      {deskBlocks.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {deskBlocks.map(({ section, items }) => (
            <div key={section.slug}>
              <Link
                href={`/section/${section.slug}`}
                className="font-mono text-xs tracking-widest text-[var(--accent)] hover:underline mb-2 inline-block"
              >
                {section.label.toUpperCase()} →
              </Link>
              <ul className="space-y-2 border-t border-[var(--border-subtle)] pt-2">
                {items.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/dispatch/${p.id}`}
                      className="reading !text-base !leading-snug font-semibold hover:text-[var(--accent)]"
                    >
                      {p.title}
                    </Link>
                    <div className="mt-0.5">
                      <Meta p={p} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* ---------- Live wire ---------- */}
      {wire.length > 0 && (
        <div className="border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <SectionHeading
            icon={<Radio className="w-4 h-4" />}
            accent="text-[var(--status-developing)]"
          >
            LIVE WIRE
            <span className="text-[var(--text-dim)] normal-case tracking-normal">
              · raw headlines, not yet written up
            </span>
          </SectionHeading>
          <ul className="divide-y divide-[var(--border-subtle)]">
            {wire.map((s) => (
              <li key={s.id} className="py-2 flex items-start justify-between gap-3">
                {s.url ? (
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="reading !text-sm hover:text-[var(--status-developing)] inline-flex gap-1"
                  >
                    {s.title}
                    <ExternalLink className="w-3 h-3 mt-1 shrink-0 opacity-60" />
                  </a>
                ) : (
                  <span className="reading !text-sm">{s.title}</span>
                )}
                <span className="font-mono text-[10px] text-[var(--text-dim)] shrink-0 text-right">
                  {s.sourceName}
                  {s.sourceCount > 1 ? ` +${s.sourceCount - 1}` : ""} · {timeAgo(s.at)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
