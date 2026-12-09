import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ExternalLink, Radio, Rss } from "lucide-react";
import prisma from "@/lib/prisma";
import { SECTIONS, sectionBySlug, type Section } from "@/lib/sections";
import { isStoredArticle } from "@/lib/article";
import { timeAgo, isWithinHours } from "@/components/news/time";
import { SITE_URL } from "@/lib/site";

export const revalidate = 300;

export function generateStaticParams() {
  return SECTIONS.map((s) => ({ slug: s.slug }));
}

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const s = sectionBySlug(slug);
  if (!s) return {};
  return {
    title: `${s.label} news // sudo update`,
    description: s.blurb,
    alternates: { canonical: `${SITE_URL}/section/${s.slug}` },
  };
}

async function load(section: Section) {
  const [posts, wire] = await Promise.all([
    prisma.post.findMany({
      where: { origin: "AI", status: "APPROVED", category: section.category },
      orderBy: { updatedAt: "desc" },
      take: 40,
      select: {
        id: true,
        title: true,
        dek: true,
        regions: true,
        sourceCount: true,
        tier: true,
        article: true,
        updatedAt: true,
        story: { select: { score: true } },
      },
    }),
    prisma.story.findMany({
      where: { post: null, category: section.category, lastSeenAt: { gte: new Date(Date.now() - 24 * 3600_000) } },
      orderBy: { lastSeenAt: "desc" },
      take: 12,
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

type P = Awaited<ReturnType<typeof load>>["posts"][number];

function Meta({ p }: { p: P }) {
  return (
    <div className="font-mono text-[10px] text-[var(--text-dim)] flex flex-wrap gap-x-2">
      <span>{p.sourceCount} sources</span>
      {p.regions.slice(0, 3).length > 0 && <span>· {p.regions.slice(0, 3).join(", ")}</span>}
      <span>· {timeAgo(p.updatedAt)}</span>
    </div>
  );
}

export default async function SectionPage({ params }: Props) {
  const { slug } = await params;
  const section = sectionBySlug(slug);
  if (!section) notFound();

  let data: Awaited<ReturnType<typeof load>> = { posts: [], wire: [] };
  try {
    data = await load(section);
  } catch {
    // database unavailable: show the empty state
  }

  const ranked = [...data.posts].sort((a, b) => {
    const fresh = (p: P) => (isWithinHours(p.updatedAt.toISOString(), 24) ? 100 : 0) + (p.tier === "FULL" ? 10 : 0) + (p.story?.score ?? 0);
    return fresh(b) - fresh(a);
  });
  const [lead, ...rest] = ranked;
  const secondary = rest.slice(0, 4);
  const latest = rest.slice(4);
  const leadPoints = lead && isStoredArticle(lead.article) ? lead.article.keyPoints.slice(0, 3) : [];

  return (
    <div className="space-y-8">
      <header className="border-b border-[var(--border-subtle)] pb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="reading !text-3xl sm:!text-4xl font-extrabold text-[var(--text-main)]">{section.label}</h1>
          <p className="reading !text-base text-[var(--text-dim)] mt-1">{section.blurb}</p>
        </div>
        <a href={`/api/feed?category=${section.category}`} className="font-mono text-[11px] text-[var(--text-dim)] hover:text-[var(--accent)] inline-flex items-center gap-1">
          <Rss className="w-3.5 h-3.5" /> feed
        </a>
      </header>

      {!lead && data.wire.length === 0 && (
        <p className="font-mono text-sm text-[var(--text-dim)]">No {section.label} stories yet. The newsroom checks for news every 30 minutes.</p>
      )}

      {lead && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Link href={`/dispatch/${lead.id}`} className={`group ${secondary.length ? "lg:col-span-2" : "lg:col-span-3"} border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 hover:border-[var(--accent)] transition-colors`}>
            <h2 className="reading !text-2xl sm:!text-3xl !leading-tight font-extrabold text-[var(--text-main)] group-hover:text-[var(--accent)]">{lead.title}</h2>
            {lead.dek && <p className="reading !text-base text-[var(--text-dim)] mt-2">{lead.dek}</p>}
            <ul className="reading !text-sm mt-3 space-y-1">
              {leadPoints.map((k, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-[var(--accent)]">▸</span>
                  {k.text}
                </li>
              ))}
            </ul>
            <div className="mt-3"><Meta p={lead} /></div>
          </Link>
          {secondary.length > 0 && <div className="space-y-3">
            {secondary.map((p) => (
              <Link key={p.id} href={`/dispatch/${p.id}`} className="group block border-b border-[var(--border-subtle)] pb-3">
                <div className="reading !text-base !leading-snug font-semibold group-hover:text-[var(--accent)]">{p.title}</div>
                <div className="mt-1"><Meta p={p} /></div>
              </Link>
            ))}
          </div>}
        </div>
      )}

      {latest.length > 0 && (
        <section>
          <h2 className="font-mono text-xs tracking-widest text-[var(--accent)] mb-3">LATEST IN {section.label.toUpperCase()}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((p) => (
              <Link key={p.id} href={`/dispatch/${p.id}`} className="group border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 hover:border-[var(--accent)] transition-colors">
                <div className="reading !text-base !leading-snug font-semibold group-hover:text-[var(--accent)]">{p.title}</div>
                {p.dek && <p className="reading !text-sm text-[var(--text-dim)] mt-1 line-clamp-2">{p.dek}</p>}
                <div className="mt-2"><Meta p={p} /></div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {data.wire.length > 0 && (
        <section className="border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <h2 className="font-mono text-xs tracking-widest text-[var(--status-developing)] mb-3 flex items-center gap-2">
            <Radio className="w-4 h-4" /> {section.label.toUpperCase()} WIRE
            <span className="text-[var(--text-dim)] normal-case tracking-normal">· raw headlines, not yet written up</span>
          </h2>
          <ul className="divide-y divide-[var(--border-subtle)]">
            {data.wire.map((s) => (
              <li key={s.id} className="py-2 flex items-start justify-between gap-3">
                <a href={s.items[0]?.url} target="_blank" rel="noopener noreferrer nofollow" className="reading !text-sm hover:text-[var(--status-developing)] inline-flex gap-1">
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
        </section>
      )}

      {section.category === "MARKETS" && (
        <p className="font-mono text-[11px] text-[var(--text-dim)]">
          Markets coverage is news, not financial advice. Prices and figures are as reported by the linked sources at the time of writing.
        </p>
      )}
    </div>
  );
}