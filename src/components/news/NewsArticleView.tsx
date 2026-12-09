import React from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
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
  if (c >= 85) return "High";
  if (c >= 65) return "Medium";
  return "Low";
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
      <div className="flex items-center justify-between text-sm text-[var(--text-dim)]">
        <nav aria-label="Breadcrumb" className="inline-flex items-center gap-1.5 py-1">
          <ArrowLeft className="h-3.5 w-3.5" />
          <Link href="/" className="transition-colors hover:text-[var(--text-main)]">News</Link>
          {section && (
            <>
              <span aria-hidden>/</span>
              <Link href={`/section/${section.slug}`} className="transition-colors hover:text-[var(--text-main)]">{section.label}</Link>
            </>
          )}
        </nav>
        <ShareCommandButton postId={post.id} />
      </div>

      {/* ---------- Header ---------- */}
      <header className="measure space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--text-dim)]">
          <CategoryBadge category={post.category} />
          {developing && (
            <>
              <span aria-hidden>·</span>
              <span>Developing</span>
            </>
          )}
          <span aria-hidden>·</span>
          {article.checks.singleSource ? (
            <span>Unconfirmed · single source</span>
          ) : (
            <span>{article.sources.length} sources</span>
          )}
          {article.tier === "BRIEF" && (
            <>
              <span aria-hidden>·</span>
              <span>Brief</span>
            </>
          )}
        </div>

        <h1 className="text-3xl leading-tight font-bold tracking-tight text-[var(--text-main)] sm:text-4xl">{article.headline}</h1>
        <p className="text-lg leading-relaxed text-[var(--text-dim)] sm:text-xl">
          <strong className="font-semibold text-[var(--text-main)]">Why it matters: </strong>
          {article.dek}
        </p>

        <div className="space-y-1 border-t border-[var(--border-subtle)] pt-3 text-sm text-[var(--text-dim)]">
          <div>
            By <span className="font-medium text-[var(--text-main)]">Sudo Update AI Desk</span> · written by AI from {article.sources.length} source
            {article.sources.length === 1 ? "" : "s"} · {minutes} min read
          </div>
          <div>
            Published {utcStamp(post.createdAt)} ({timeAgo(post.createdAt)})
            {post.updatedAt.getTime() - post.createdAt.getTime() > 60_000 && (
              <> · Updated {timeAgo(post.updatedAt)}</>
            )}
          </div>
          <div>
            Transmitted by{" "}
            <Link
              href={`/operator/${post.author?.id || post.authorId || "root"}`}
              className="font-medium text-[var(--text-main)] hover:underline"
            >
              @{post.author?.name || post.author?.email || "anon"}
            </Link>
          </div>
          <div>
            {regions.join(" · ")} · Confidence {conf} ({article.checks.confidence}%)
          </div>
        </div>
        <ShareBar url={url} title={article.headline} />
      </header>

      {/* ---------- Key points ---------- */}
      <section className="measure" aria-label="Key points">
        <h2 className="mb-3 text-base font-semibold text-[var(--text-main)]">Key points</h2>
        <ul className="reading space-y-2">
          {article.keyPoints.map((k, i) => (
            <li key={i} className="flex gap-2">
              <span aria-hidden>•</span>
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
                  <strong className="mr-1 font-semibold">{article.dateline.toUpperCase()} —</strong>
                ) : null}
                {b.text}
                <Cites cites={b.cites} />
              </p>
            );
          })}
        </div>
      )}

      {article.tier === "BRIEF" && (
        <p className="measure text-sm text-[var(--text-dim)]">
          This is a short brief. A full article is written automatically once more outlets report on the story.
        </p>
      )}

      {/* ---------- Perspective lens ---------- */}
      {article.perspectives.length > 0 && (
        <section className="measure space-y-3" aria-label="How the world is reporting it">
          <h2 className="text-base font-semibold text-[var(--text-main)]">How the world is reporting it</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {article.perspectives.map((p, i) => (
              <div key={i}>
                <div className="mb-1 text-xs font-medium text-[var(--text-dim)]">{p.region}</div>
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
        <section className="measure grid gap-6 sm:grid-cols-2">
          {article.unknowns.length > 0 && (
            <div>
              <h2 className="mb-2 text-base font-semibold text-[var(--text-main)]">What we don&apos;t know yet</h2>
              <ul className="reading !text-base list-disc space-y-1 pl-5">
                {article.unknowns.map((u, i) => (
                  <li key={i}>{u}</li>
                ))}
              </ul>
            </div>
          )}
          {article.whatNext && (
            <div>
              <h2 className="mb-2 text-base font-semibold text-[var(--text-main)]">What happens next</h2>
              <p className="reading !text-base">{article.whatNext}</p>
            </div>
          )}
        </section>
      )}

      {/* ---------- Timeline ---------- */}
      {article.timeline.length > 0 && (
        <section className="measure" aria-label="Story timeline">
          <h2 className="mb-3 text-base font-semibold text-[var(--text-main)]">Timeline</h2>
          <ol className="space-y-2 border-l border-[var(--border-bright)] pl-4 text-sm text-[var(--text-main)]">
            {article.timeline.map((t, i) => (
              <li key={i}>
                <span className="text-[var(--text-dim)]">{utcStamp(t.at)}</span> · {t.text}
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* ---------- Sources ---------- */}
      <section className="measure" aria-label="Sources">
        <h2 className="mb-3 text-base font-semibold text-[var(--text-main)]">Sources</h2>
        <ol className="space-y-2">
          {article.sources.map((s) => (
            <li key={s.n} id={`src-${s.n}`} className="flex scroll-mt-24 gap-3 text-sm">
              <span className="shrink-0 text-[var(--text-dim)]">{s.n}.</span>
              <div className="min-w-0">
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-start gap-1 text-[var(--text-main)] hover:underline"
                >
                  {s.title}
                  <ExternalLink className="mt-1 h-3 w-3 shrink-0 text-[var(--text-dim)]" />
                </a>
                <div className="text-xs text-[var(--text-dim)]">
                  {s.outlet} · {s.region} · {timeAgo(s.publishedAt)}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Transparency ---------- */}
      <section className="measure space-y-2 text-sm text-[var(--text-dim)]">
        <h2 className="text-base font-semibold text-[var(--text-main)]">About this article</h2>
        <p>
          Written automatically by an AI model ({article.provider}/{article.model}) using only the sources listed above.
          Every number, name and quote was checked against those sources before publishing.
          {article.checks.removedQuotes > 0 && ` ${article.checks.removedQuotes} unverifiable quote(s) were removed.`}
        </p>
        {article.checks.unverifiedNumbers.length > 0 && (
          <p>Figures not found verbatim in sources: {article.checks.unverifiedNumbers.join(", ")}</p>
        )}
        <p>Spotted an error? Leave a note in the comments below and an editor will review it.</p>
        <div className="pt-2">
          <BoostButton postId={post.id} initialCount={post._count?.boosts ?? 0} initialHasBoosted={post.hasBoosted ?? false} />
        </div>
      </section>

      <section className="measure space-y-2">
        <h2 className="text-base font-semibold text-[var(--text-main)]">Share this story</h2>
        <ShareBar url={url} title={article.headline} />
      </section>

      {/* ---------- Related ---------- */}
      {related.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-[var(--text-main)]">More on this topic</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {related.map((rel) => (
              <Link key={rel.id} href={`/dispatch/${rel.id}`} className="group block">
                <div className="mb-1.5 flex items-center gap-2 text-xs text-[var(--text-dim)]">
                  <CategoryBadge category={rel.category} />
                  <span>{timeAgo(rel.createdAt)}</span>
                </div>
                <h3 className="text-base leading-snug font-medium text-[var(--text-main)] group-hover:underline group-hover:underline-offset-4">{rel.title}</h3>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Newsletter ---------- */}
      <section className="measure space-y-3">
        <h2 className="text-base font-semibold text-[var(--text-main)]">Get the daily briefing</h2>
        <p className="text-base text-[var(--text-dim)]">
          The day&apos;s most important stories, each with sources and citations, delivered every morning.
        </p>
        <form className="flex gap-2" onSubmit={(e) => e.preventDefault()}>
          <input
            type="email"
            placeholder="you@example.com"
            className="flex-1 rounded-full border border-[var(--border-bright)] bg-transparent px-4 py-2 text-sm text-[var(--text-main)] outline-none placeholder:text-[var(--text-dim)] focus:border-[var(--text-dim)]"
            aria-label="Email address"
          />
          <button
            type="submit"
            className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--bg-primary)] transition-opacity hover:opacity-80"
          >
            Subscribe
          </button>
        </form>
      </section>
    </article>
  );
}