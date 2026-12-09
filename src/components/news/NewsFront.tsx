import React from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import prisma from "@/lib/prisma";
import CategoryBadge from "@/components/ui/CategoryBadge";
import TerminalImage from "@/components/ui/TerminalImage";
import { isStoredArticle, type StoredArticle } from "@/lib/article";
import { timeAgo } from "./time";
import { SECTIONS } from "@/lib/sections";
import { DEMO_POSTS } from "@/lib/mock-data";
import Blog, { type BlogPost } from "@/components/ui/blog-01";
import { CATEGORY_LABELS } from "@/types";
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
    <span className="text-xs text-[var(--text-dim)]">
      {p.sourceCount} source{p.sourceCount === 1 ? "" : "s"} · {timeAgo(p.updatedAt)}
    </span>
  );
}

function RegionChip({ region }: { region: string }) {
  return (
    <span className="rounded-full bg-[var(--accent-muted)] px-2 py-0.5 text-xs text-[var(--text-dim)]">
      {region}
    </span>
  );
}

function SectionHeading({
  children,
  right,
}: {
  children: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h2 className="text-base font-semibold text-[var(--text-main)]">{children}</h2>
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

  // Editorial blog hero: lead + next two ranked stories with cover images.
  const blogPosts: BlogPost[] = [lead, ...top.slice(0, 2)]
    .filter((p): p is FrontPost => !!p)
    .map((p) => ({
      id: p.id,
      coverImage: p.imageUrl,
      title: p.title,
      date: p.updatedAt.toISOString(),
      href: `/dispatch/${p.id}`,
      categoryLabel: CATEGORY_LABELS[p.category],
    }));

  return (
    <section className="space-y-12" aria-label="Top news">
      {/* ---------- Editorial blog hero (blog-01) ---------- */}
      {blogPosts.length > 0 && (
        <Blog
          posts={blogPosts}
          badgeLabel="Latest"
          heading="Recent news"
          description="Explore the latest stories, bold projects, and creative insights from our newsroom — shaping the future of reporting, technology, and storytelling."
        />
      )}

      {/* ---------- Lead story detail + Top 5 ---------- */}
      {lead && (
        <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs text-[var(--text-dim)]">
              <span className="font-medium text-[var(--text-main)]">Lead story</span>
              <span aria-hidden>·</span>
              <CategoryBadge category={lead.category} />
            </div>
            <Link href={`/dispatch/${lead.id}`} className="group block">
              <h2 className="text-2xl leading-snug font-bold tracking-tight text-[var(--text-main)] group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4 sm:text-3xl">
                {lead.title}
              </h2>
            </Link>
            {lead.dek && (
              <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-[var(--text-dim)] line-clamp-3 sm:text-lg">
                {lead.dek}
              </p>
            )}
            {keyPoints(lead).length > 0 && (
              <ul className="mt-4 space-y-1.5 text-base text-[var(--text-main)]">
                {keyPoints(lead).slice(0, 3).map((k, i) => (
                  <li key={i} className="flex gap-2">
                    <span aria-hidden>•</span>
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

          <div>
            <h2 className="mb-4 text-base font-semibold text-[var(--text-main)]">
              Top 5 right now
            </h2>
            <ol className="space-y-4">
              {top.map((p, i) => (
                <li key={p.id} className="flex gap-3">
                  <span className="text-lg leading-none text-[var(--text-dim)]">{i + 1}</span>
                  <Link href={`/dispatch/${p.id}`} className="group min-w-0">
                    <span className="block text-base leading-snug font-medium text-[var(--text-main)] group-hover:underline group-hover:underline-offset-4">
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
            right={
              <div className="hidden gap-1 sm:flex">
                {REGIONS.slice(0, 5).map((r) => (
                  <RegionChip key={r} region={r} />
                ))}
              </div>
            }
          >
            Around the world
          </SectionHeading>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {byRegion.map(({ region, post }) => (
              <Link key={region} href={`/dispatch/${post.id}`} className="group block">
                {post.imageUrl && (
                  <div className="mb-3 overflow-hidden rounded-xl">
                    <TerminalImage src={post.imageUrl} alt={post.title} aspectRatio="video" />
                  </div>
                )}
                <div className="mb-1.5 text-xs font-medium text-[var(--text-dim)]">{region}</div>
                <div className="text-base leading-snug font-medium text-[var(--text-main)] group-hover:underline group-hover:underline-offset-4">
                  {post.title}
                </div>
                <div className="mt-1.5">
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
            right={
              <Link
                href="/section/ai"
                className="text-sm text-[var(--text-dim)] transition-colors hover:text-[var(--text-main)] hover:underline"
              >
                See all →
              </Link>
            }
          >
            AI &amp; tech desk
          </SectionHeading>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {aiDesk.map((p) => (
              <Link key={p.id} href={`/dispatch/${p.id}`} className="group block">
                {p.imageUrl && (
                  <div className="mb-3 overflow-hidden rounded-xl">
                    <TerminalImage src={p.imageUrl} alt={p.title} aspectRatio="video" />
                  </div>
                )}
                <CategoryBadge category={p.category} />
                <div className="mt-1.5 text-base leading-snug font-medium text-[var(--text-main)] group-hover:underline group-hover:underline-offset-4">
                  {p.title}
                </div>
                {p.dek && (
                  <p className="mt-1 text-sm leading-relaxed text-[var(--text-dim)] line-clamp-2">{p.dek}</p>
                )}
                <div className="mt-1.5">
                  <Meta p={p} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ---------- Perspective of the day ---------- */}
      {perspective && (
        <div>
          <SectionHeading>Perspective of the day</SectionHeading>
          <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
            <Link href={`/dispatch/${perspective.id}`} className="group block">
              {perspective.imageUrl && (
                <div className="overflow-hidden rounded-xl">
                  <TerminalImage src={perspective.imageUrl} alt={perspective.title} aspectRatio="wide" />
                </div>
              )}
              <h3 className="mt-4 text-xl leading-snug font-semibold text-[var(--text-main)] group-hover:underline group-hover:underline-offset-4">
                {perspective.title}
              </h3>
            </Link>
            <div>
              {perspectiveFrames.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {perspectiveFrames.slice(0, 6).map((f, i) => (
                    <div key={i}>
                      <div className="mb-1 text-xs font-medium text-[var(--text-dim)]">{f.region}</div>
                      <p className="text-sm leading-relaxed text-[var(--text-main)]">{f.framing}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm text-[var(--text-dim)]">
                    One story, framed differently in each region:
                  </span>
                  {perspective.regions.map((r) => (
                    <RegionChip key={r} region={r} />
                  ))}
                  <Meta p={perspective} />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ---------- Desk blocks ---------- */}
      {deskBlocks.length > 0 && (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {deskBlocks.map(({ section, items }) => (
            <div key={section.slug}>
              <Link
                href={`/section/${section.slug}`}
                className="mb-3 inline-block text-base font-semibold text-[var(--text-main)] hover:underline"
              >
                {section.label} →
              </Link>
              <ul className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
                {items.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/dispatch/${p.id}`}
                      className="group flex items-start gap-3"
                    >
                      {p.imageUrl && (
                        <div className="w-20 shrink-0 overflow-hidden rounded-lg">
                          <TerminalImage src={p.imageUrl} alt={p.title} aspectRatio="video" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <span className="block text-base leading-snug font-medium text-[var(--text-main)] group-hover:underline group-hover:underline-offset-4">
                          {p.title}
                        </span>
                        <span className="mt-0.5 block">
                          <Meta p={p} />
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* ---------- Live wire ---------- */}
      {wire.length > 0 && (
        <div>
          <SectionHeading>
            Live wire
            <span className="font-normal text-[var(--text-dim)]"> · raw headlines, not yet written up</span>
          </SectionHeading>
          <ul className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
            {wire.map((s) => (
              <li key={s.id} className="flex items-start justify-between gap-3 py-2.5">
                {s.url ? (
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex gap-1 text-sm text-[var(--text-main)] hover:underline"
                  >
                    {s.title}
                    <ExternalLink className="mt-1 h-3 w-3 shrink-0 text-[var(--text-dim)]" />
                  </a>
                ) : (
                  <span className="text-sm text-[var(--text-main)]">{s.title}</span>
                )}
                <span className="shrink-0 text-right text-xs text-[var(--text-dim)]">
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
