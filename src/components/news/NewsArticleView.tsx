import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, AlertTriangle, Globe2, Clock, Sparkles, ExternalLink, History, HelpCircle, ArrowRight } from "lucide-react";
import CategoryBadge from "@/components/ui/CategoryBadge";
import BoostButton from "@/components/feed/BoostButton";
import ShareCommandButton from "@/components/dispatch/ShareCommandButton";
import type { PostWithAuthor } from "@/types";
import { type StoredArticle, readingMinutes } from "@/lib/article";
import { timeAgo, utcStamp, isWithinHours } from "./time";
import { SITE_URL, SITE_NAME } from "@/lib/site";
import { sectionByCategory } from "@/lib/sections";
import ReadingProgress from "./ReadingProgress";
import ShareBar from "./ShareBar";

function Cites({ cites }: { cites: number[] }) {
  if (!cites.length) return null;
  return (
    <>
      {cites.map((n) => (
        <a key={n} href={`#src-${n}`} className="cite" aria-label={`Source ${n}`}>
          [{n}]
        </a>
      ))}
    </>
  );
}

function confidenceLabel(c: number) {
  if (c >= 85) return { text: "HIGH", color: "text-[#00ff66] border-[#00ff66]/40" };
  if (c >= 65) return { text: "MEDIUM", color: "text-[#ffb454] border-[#ffb454]/40" };
  return { text: "LOW", color: "text-[#ff5555] border-[#ff5555]/40" };
}

export default function NewsArticleView({
  post,
  article,
  related,
}: {
  post: PostWithAuthor;
  article: StoredArticle;
  related: PostWithAuthor[];
}) {
  const conf = confidenceLabel(article.checks.confidence);
  const regions = post.regions?.length ? post.regions : [...new Set(article.sources.map((s) => s.region))];
  const developing = article.timeline.length > 1 && isWithinHours(article.timeline[0].at, 6);
  const minutes = readingMinutes(article);
  const firstParagraph = article.body.findIndex((b) => b.type === "p");
  const section = sectionByCategory(post.category);
  const url = `${SITE_URL}/dispatch/${post.id}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.headline,
    description: article.dek,
    datePublished: post.createdAt.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    mainEntityOfPage: `${SITE_URL}/dispatch/${post.id}`,
    image: [`${SITE_URL}/api/og?title=${encodeURIComponent(article.headline)}&category=${post.category}`],
    author: { "@type": "Organization", name: `${SITE_NAME} AI Desk`, url: SITE_URL },
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    isBasedOn: article.sources.map((s) => s.url),
    articleSection: section?.label ?? post.category,
    keywords: article.entities.map((e) => e.name).join(", "),
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
      ...(section ? [{ "@type": "ListItem", position: 2, name: section.label, item: `${SITE_URL}/section/${section.slug}` }] : []),
    ],
  };

  return (
    <article className="space-y-8">
      <script
        type="application/ld+json"
        // JSON.stringify output with "<" escaped cannot break out of the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd).replace(/</g, "\\u003c") }}
      />
      <ReadingProgress />
      <div className="flex items-center justify-between text-xs text-[#8b949e] font-mono">
        <nav aria-label="Breadcrumb" className="inline-flex items-center gap-2 py-1">
          <ArrowLeft className="w-3.5 h-3.5 text-[var(--accent)]" />
          <Link href="/" className="hover:text-[var(--accent)]">News</Link>
          {section && (
            <>
              <span aria-hidden>/</span>
              <Link href={`/section/${section.slug}`} className="hover:text-[var(--accent)]">{section.label}</Link>
            </>
          )}
        </nav>
        <ShareCommandButton postId={post.id} />
      </div>

      {/* ---------- Header ---------- */}
      <header className="measure space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <CategoryBadge category={post.category} />
          {developing && (
            <span className="px-1.5 py-0.5 border border-[#ffb454]/50 text-[#ffb454] tracking-widest animate-pulse">● DEVELOPING</span>
          )}
          {article.checks.singleSource ? (
            <span className="px-1.5 py-0.5 border border-[#ff5555]/50 text-[#ff5555] tracking-widest">UNCONFIRMED · SINGLE SOURCE</span>
          ) : (
            <span className="px-1.5 py-0.5 border border-[#00ff66]/40 text-[#00ff66] tracking-widest">
              ✓ {article.sources.length} SOURCES
            </span>
          )}
          {article.tier === "BRIEF" && (
            <span className="px-1.5 py-0.5 border border-[#59c2ff]/40 text-[#59c2ff] tracking-widest">BRIEF</span>
          )}
        </div>

        <h1 className="reading !text-3xl sm:!text-4xl !leading-tight font-extrabold tracking-tight text-white">{article.headline}</h1>
        <p className="reading !text-lg sm:!text-xl text-[#c9d1d9]">
          <strong className="text-[var(--accent)] font-semibold">Why it matters: </strong>
          {article.dek}
        </p>

        <div className="font-mono text-[11px] text-[#8b949e] space-y-1.5 pt-2 border-t border-[#1f2638]">
          <div>
            By <span className="text-[#e6edf3]">Sudo Update AI Desk</span> · written by AI from {article.sources.length} source
            {article.sources.length === 1 ? "" : "s"} · {minutes} min read
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" /> Published {utcStamp(post.createdAt)}
            </span>
            {post.updatedAt.getTime() - post.createdAt.getTime() > 60_000 && (
              <span>Updated {timeAgo(post.updatedAt)}</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Globe2 className="w-3 h-3" />
            {regions.map((r) => (
              <span key={r} className="px-1.5 border border-[#2d3b55] text-[#c9d1d9]">{r}</span>
            ))}
            <span className={`px-1.5 border ${conf.color}`}>CONFIDENCE {conf.text} ({article.checks.confidence}%)</span>
          </div>
        </div>
        <ShareBar url={url} title={article.headline} />
      </header>

      {/* ---------- Key points ---------- */}
      <section className="measure border border-[#1f2638] bg-[#0c1018] p-5" aria-label="Key points">
        <h2 className="font-mono text-xs tracking-widest text-[var(--accent)] mb-3">KEY POINTS</h2>
        <ul className="reading space-y-2 list-none">
          {article.keyPoints.map((k, i) => (
            <li key={i} className="flex gap-2">
              <span className="text-[var(--accent)]">▸</span>
              <span>
                {k.text}
                <Cites cites={k.cites} />
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- Body ---------- */}
      {article.body.length > 0 && (
        <div className="reading measure">
          {article.body.map((b, i) => {
            if (b.type === "h2") return <h2 key={i}>{b.text}</h2>;
            if (b.type === "quote")
              return (
                <blockquote key={i}>
                  {b.text}
                  <Cites cites={b.cites} />
                </blockquote>
              );
            return (
              <p key={i}>
                {i === firstParagraph && article.dateline ? (
                  <strong className="font-mono text-sm text-[var(--accent)] mr-1">{article.dateline.toUpperCase()} —</strong>
                ) : null}
                {b.text}
                <Cites cites={b.cites} />
              </p>
            );
          })}
        </div>
      )}

      {article.tier === "BRIEF" && (
        <p className="measure font-mono text-xs text-[#8b949e] border border-dashed border-[#2d3b55] p-3">
          This is a short brief. A full article is written automatically once more outlets report on the story.
        </p>
      )}

      {/* ---------- Perspective lens ---------- */}
      {article.perspectives.length > 0 && (
        <section className="measure space-y-3" aria-label="How the world is reporting it">
          <h2 className="font-mono text-xs tracking-widest text-[var(--accent)] flex items-center gap-2">
            <Globe2 className="w-4 h-4" /> HOW THE WORLD IS REPORTING IT
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {article.perspectives.map((p, i) => (
              <div key={i} className="border border-[#1f2638] bg-[#0c1018] p-4">
                <div className="font-mono text-[11px] text-[#59c2ff] mb-1">{p.region.toUpperCase()}</div>
                <p className="reading !text-base">
                  {p.framing}
                  <Cites cites={p.cites} />
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Unknowns / next ---------- */}
      {(article.unknowns.length > 0 || article.whatNext) && (
        <section className="measure grid gap-3 sm:grid-cols-2">
          {article.unknowns.length > 0 && (
            <div className="border border-[#1f2638] p-4">
              <h2 className="font-mono text-xs tracking-widest text-[#ffb454] mb-2 flex items-center gap-2">
                <HelpCircle className="w-4 h-4" /> WHAT WE DON&apos;T KNOW YET
              </h2>
              <ul className="reading !text-base space-y-1 list-disc pl-5">
                {article.unknowns.map((u, i) => (
                  <li key={i}>{u}</li>
                ))}
              </ul>
            </div>
          )}
          {article.whatNext && (
            <div className="border border-[#1f2638] p-4">
              <h2 className="font-mono text-xs tracking-widest text-[#59c2ff] mb-2 flex items-center gap-2">
                <ArrowRight className="w-4 h-4" /> WHAT HAPPENS NEXT
              </h2>
              <p className="reading !text-base">{article.whatNext}</p>
            </div>
          )}
        </section>
      )}

      {/* ---------- Timeline ---------- */}
      {article.timeline.length > 0 && (
        <section className="measure" aria-label="Story timeline">
          <h2 className="font-mono text-xs tracking-widest text-[var(--accent)] mb-3 flex items-center gap-2">
            <History className="w-4 h-4" /> TIMELINE
          </h2>
          <ol className="border-l border-[#2d3b55] pl-4 space-y-2">
            {article.timeline.map((t, i) => (
              <li key={i} className="font-mono text-xs text-[#c9d1d9]">
                <span className="text-[#8b949e]">{utcStamp(t.at)}</span> · {t.text}
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* ---------- Sources ---------- */}
      <section className="measure" aria-label="Sources">
        <h2 className="font-mono text-xs tracking-widest text-[var(--accent)] mb-3">SOURCES</h2>
        <ol className="space-y-2">
          {article.sources.map((s) => (
            <li key={s.n} id={`src-${s.n}`} className="flex gap-3 text-sm scroll-mt-24">
              <span className="font-mono text-[var(--accent)] shrink-0">[{s.n}]</span>
              <div className="min-w-0">
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="reading !text-sm text-[#e6edf3] hover:text-[var(--accent)] inline-flex items-start gap-1"
                >
                  {s.title}
                  <ExternalLink className="w-3 h-3 mt-1 shrink-0" />
                </a>
                <div className="font-mono text-[11px] text-[#8b949e]">
                  {s.outlet} · {s.region} · {timeAgo(s.publishedAt)}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Transparency ---------- */}
      <section className="measure border border-[#1f2638] bg-[#0b0f17] p-4 font-mono text-[11px] text-[#8b949e] space-y-2">
        <div className="flex items-center gap-2 text-[#c9d1d9]">
          <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" /> ABOUT THIS ARTICLE
        </div>
        <p>
          Written automatically by an AI model ({article.provider}/{article.model}) using only the sources listed above.
          Every number, name and quote was checked against those sources before publishing.
          {article.checks.removedQuotes > 0 && ` ${article.checks.removedQuotes} unverifiable quote(s) were removed.`}
        </p>
        {article.checks.unverifiedNumbers.length > 0 && (
          <p className="flex items-center gap-1 text-[#ffb454]">
            <AlertTriangle className="w-3.5 h-3.5" /> Figures not found verbatim in sources: {article.checks.unverifiedNumbers.join(", ")}
          </p>
        )}
        <p className="flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
          Spotted an error? Leave a note in the comments below and an editor will review it.
        </p>
        <div className="pt-2">
          <BoostButton postId={post.id} initialCount={post._count?.boosts ?? 0} initialHasBoosted={post.hasBoosted ?? false} />
        </div>
      </section>

      <section className="measure space-y-2">
        <h2 className="font-mono text-xs tracking-widest text-[#8b949e]">SHARE THIS STORY</h2>
        <ShareBar url={url} title={article.headline} />
      </section>

      {/* ---------- Related ---------- */}
      {related.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-mono text-xs tracking-widest text-[#8b949e]">MORE ON THIS TOPIC</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {related.map((rel) => (
              <Link key={rel.id} href={`/dispatch/${rel.id}`} className="p-4 border border-[#1a2333] bg-[#0c1018] hover:border-[var(--accent)] transition-colors group">
                <div className="flex items-center justify-between text-[10px] text-[#6b7280] mb-2 font-mono">
                  <CategoryBadge category={rel.category} />
                  <span>{timeAgo(rel.createdAt)}</span>
                </div>
                <h3 className="reading !text-base !leading-snug font-semibold group-hover:text-[var(--accent)]">{rel.title}</h3>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
