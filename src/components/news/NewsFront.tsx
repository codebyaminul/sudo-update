import React from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import prisma from "@/lib/prisma";
import CategoryBadge from "@/components/ui/CategoryBadge";
import TerminalImage from "@/components/ui/TerminalImage";
import { isStoredArticle, type StoredArticle } from "@/lib/article";
import { timeAgo } from "./time";
import { extractHost } from "@/lib/utils";
import { SECTIONS } from "@/lib/sections";
import { DEMO_POSTS } from "@/lib/mock-data";
import Blog, { type BlogPost } from "@/components/ui/blog-01";
import { CATEGORY_LABELS } from "@/types";
import type { PostCategory } from "@prisma/client";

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
    sourceName: extractHost(p.sourceUrl),
    sourceCount: 1,
    at: p.updatedAt,
  }));
  return { posts, wire };
}

function keyPoints(p: FrontPost): StoredArticle["keyPoints"] {
  return isStoredArticle(p.article) ? p.article.keyPoints : [];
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
  // Demo stories are for local development only: production never shows made-up news.
  try {
    ({ posts, wire } = await loadFront());
  } catch {
    posts = [];
    wire = [];
  }
  if (process.env.NODE_ENV !== "production" && !posts.length && !wire.length) {
    ({ posts, wire } = loadDemoFront());
  }
  if (!posts.length && !wire.length) return null;

  const ranked = [...posts].sort((a, b) => b.score - a.score);
  const lead = ranked.find((p) => p.tier === "FULL") ?? ranked[0];
  const top = ranked.filter((p) => p.id !== lead?.id).slice(0, 5);
  const used = new Set<string>([lead?.id, ...top.map((p) => p.id)]);

  // One block per desk (AI, Cyber, Tech, Markets) with its best stories not shown above.
  const deskBlocks = SECTIONS.map((section) => ({
    section,
    items: ranked.filter((p) => p.category === section.category && !used.has(p.id)).slice(0, 3),
  })).filter((b) => b.items.length > 0);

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
          heading="Top stories"
          description="AI, cybersecurity, tech and markets: the last 3 days, written from multiple sources with every claim cited."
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

      {/* ---------- Desks ---------- */}
      {deskBlocks.map(({ section, items }) => (
        <div key={section.slug}>
          <SectionHeading
            right={
              <Link
                href={`/section/${section.slug}`}
                className="text-sm text-[var(--text-dim)] transition-colors hover:text-[var(--text-main)] hover:underline"
              >
                See all →
              </Link>
            }
          >
            {section.label}
          </SectionHeading>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((p) => (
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
      ))}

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
