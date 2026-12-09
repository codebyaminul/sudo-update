import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, AlertTriangle, Globe2, Clock, Sparkles, ExternalLink, History, HelpCircle, ArrowRight, Mail, User } from "lucide-react";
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
  if (c >= 85) return { text: "HIGH", color: "text-[var(--status-verified)] border-[var(--status-verified)]/40" };
  if (c >= 65) return { text: "MEDIUM", color: "text-[var(--status-developing)] border-[var(--status-developing)]/40" };
  return { text: "LOW", color: "text-[var(--color-danger)] border-[var(--color-danger)]/40" };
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd).replace(/</g, "\\u003c") }}
      />
      <ReadingProgress />
      <div className="flex items-center justify-between text-xs text-[var(--text-dim)] font-mono">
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
            <span className="px-1.5 py-0.5 border border-[var(--status-developing)]/50 text-[var(--status-developing)] tracking-widest animate-pulse">● DEVELOPING</span>
          )}
          {article.checks.singleSource ? (
            <span className="px-1.5 py-0.5 border border-[var(--status-unconfirmed)]/50 text-[var(--status-unconfirmed)] tracking-widest">UNCONFIRMED · SINGLE SOURCE</span>
          ) : (
            <span className="px-1.5 py-0.5 border border-[var(--status-verified)]/40 text-[var(--status-verified)] tracking-widest">
              ✓ {article.sources.length} SOURCES
            </span>
          )}
          {article.tier === "BRIEF" && (
            <span className="px-1.5 py-0.5 border border-[var(--cat-science)]/40 text-[var(--cat-science)] tracking-widest">BRIEF</span>
          )}
        </div>

        <h1 className="reading !text-3xl sm:!text-4xl !leading-tight font-extrabold tracking-tight text-[var(--text-main)]">{article.headline}</h1>
        <p className="reading !text-lg sm:!text-xl text-[var(--text-dim)]">
          <strong className="text-[var(--accent)] font-semibold">Why it matters: </strong>
          {article.dek}
        </p>

        <div className="font-mono text-[11px] text-[var(--text-dim)] space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
          <div>
            By <span className="text-[var(--text-main)]">Sudo Update AI Desk</span> · written by AI from {article.sources.length} source
            {article.sources.length === 1 ? "" : "s"} · {minutes} min read
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" /> Published {utcStamp(post.createdAt)}
            </span>
            <span>({timeAgo(post.createdAt)})</span>
            {post.updatedAt.getTime() - post.createdAt.getTime() > 60_000 && (
              <span>Updated {timeAgo(post.updatedAt)}</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <User className="w-3 h-3" />
            <span>Transmitted by</span>
            <Link
              href={`/operator/${post.author?.id || post.authorId || "root"}`}
              className="text-[var(--text-main)] hover:text-[var(--accent)] hover:underline"
            >
              @{post.author?.name || post.author?.email || "anon_op"}
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Globe2 className="w-3 h-3" />
            {regions.map((r) => (
              <span key={r} className="px-1.5 border border-[var(--border-bright)] text-[var(--text-main)]">{r}</span>
            ))}
            <span className={`px-1.5 border ${conf.color}`}>CONFIDENCE {conf.text} ({article.checks.confidence}%)</span>
          </div>
        </div>
        <ShareBar url={url} title={article.headline} />
      </header>

      {/* ---------- Key points ---------- */}
      <section className="measure border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5" aria-label="Key points">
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
        <p className="measure font-mono text-xs text-[var(--text-dim)] border border-dashed border-[var(--border-bright)] p-3">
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
              <div key={i} className="border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                <div className="font-mono text-[11px] text-[var(--cat-science)] mb-1">{p.region.toUpperCase()}</div>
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
            <div className="border border-[var(--border-subtle)] p-4">
              <h2 className="font-mono text-xs tracking-widest text-[var(--status-developing)] mb-2 flex items-center gap-2">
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
            <div className="border border-[var(--border-subtle)] p-4">
              <h2 className="font-mono text-xs tracking-widest text-[var(--cat-science)] mb-2 flex items-center gap-2">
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
          <ol className="border-l border-[var(--border-bright)] pl-4 space-y-2">
            {article.timeline.map((t, i) => (
              <li key={i} className="font-mono text-xs text-[var(--text-main)]">
                <span className="text-[var(--text-dim)]">{utcStamp(t.at)}</span> · {t.text}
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
                  className="reading !text-sm text-[var(--text-main)] hover:text-[var(--accent)] inline-flex items-start gap-1"
                >
                  {s.title}
                  <ExternalLink className="w-3 h-3 mt-1 shrink-0" />
                </a>
                <div className="font-mono text-[11px] text-[var(--text-dim)]">
                  {s.outlet} · {s.region} · {timeAgo(s.publishedAt)}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Transparency ---------- */}
      <section className="measure border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 font-mono text-[11px] text-[var(--text-dim)] space-y-2">
        <div className="flex items-center gap-2 text-[var(--text-main)]">
          <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" /> ABOUT THIS ARTICLE
        </div>
        <p>
          Written automatically by an AI model ({article.provider}/{article.model}) using only the sources listed above.
          Every number, name and quote was checked against those sources before publishing.
          {article.checks.removedQuotes > 0 && ` ${article.checks.removedQuotes} unverifiable quote(s) were removed.`}
        </p>
        {article.checks.unverifiedNumbers.length > 0 && (
          <p className="flex items-center gap-1 text-[var(--status-developing)]">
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
        <h2 className="font-mono text-xs tracking-widest text-[var(--text-dim)]">SHARE THIS STORY</h2>
        <ShareBar url={url} title={article.headline} />
      </section>

      {/* ---------- Related ---------- */}
      {related.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-mono text-xs tracking-widest text-[var(--text-dim)]">MORE ON THIS TOPIC</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {related.map((rel) => (
              <Link key={rel.id} href={`/dispatch/${rel.id}`} className="p-4 border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--accent)] transition-colors group">
                <div className="flex items-center justify-between text-[10px] text-[var(--text-dim)] mb-2 font-mono">
                  <CategoryBadge category={rel.category} />
                  <span>{timeAgo(rel.createdAt)}</span>
                </div>
                <h3 className="reading !text-base !leading-snug font-semibold group-hover:text-[var(--accent)]">{rel.title}</h3>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Newsletter ---------- */}
      <section className="measure border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Mail className="w-4 h-4 text-[var(--accent)]" />
          <h2 className="font-mono text-xs tracking-widest text-[var(--text-main)]">GET THE DAILY BRIEFING</h2>
        </div>
        <p className="reading !text-base text-[var(--text-dim)]">
          The day&apos;s most important stories, each with sources and citations, delivered every morning.
        </p>
        <form className="flex gap-2" onSubmit={(e) => e.preventDefault()}>
          <input
            type="email"
            placeholder="you@example.com"
            className="flex-1 bg-[var(--bg-primary)] border border-[var(--border-subtle)] px-3 py-2 text-sm font-mono text-[var(--text-main)] placeholder-[var(--text-dim)] outline-none focus:border-[var(--accent)]"
            aria-label="Email address"
          />
          <button
            type="submit"
            className="px-4 py-2 text-xs font-mono border border-[var(--accent)] text-[var(--accent)] bg-[var(--accent-muted)] hover:brightness-125 transition-all cursor-pointer"
          >
            [SUBSCRIBE]
          </button>
        </form>
      </section>
    </article>
  );
}