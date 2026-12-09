import React from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Metadata } from "next";
import prisma from "@/lib/prisma";
import { PostStatus } from "@prisma/client";
import { DEMO_POSTS } from "@/lib/mock-data";
import { getCurrentUser } from "@/lib/auth-utils";
import CategoryBadge from "@/components/ui/CategoryBadge";
import TerminalImage from "@/components/ui/TerminalImage";
import SourceBadge from "@/components/feed/SourceBadge";
import BoostButton from "@/components/feed/BoostButton";
import CommentSection from "@/components/dispatch/CommentSection";
import ShareCommandButton from "@/components/dispatch/ShareCommandButton";
import NewsArticleView from "@/components/news/NewsArticleView";
import { isStoredArticle } from "@/lib/article";
import { PostWithAuthor } from "@/types";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { timeAgo, utcStamp } from "@/components/news/time";

interface DispatchPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: DispatchPageProps): Promise<Metadata> {
  const { id } = await params;
  let title = "Dispatch Briefing // sudo update";
  let description = "Community-verified intelligence briefing on sudo update.";
  let ogImageUrl = `/api/og?title=${encodeURIComponent(title)}`;

  try {
    const post = await prisma.post.findUnique({
      where: { id },
      select: {
        title: true,
        content: true,
        dek: true,
        category: true,
        author: { select: { name: true, email: true } },
        _count: { select: { boosts: true } },
      },
    });
    if (post) {
      title = `${post.title} // sudo update`;
      description = (post.dek || post.content).slice(0, 160);
      const author = post.author?.name || post.author?.email || "anonymous_operator";
      ogImageUrl = `/api/og?title=${encodeURIComponent(post.title)}&category=${post.category}&author=${encodeURIComponent(author)}&boosts=${post._count?.boosts ?? 0}`;
    }
  } catch {
    const demo = DEMO_POSTS.find((p) => p.id === id);
    if (demo) {
      title = `${demo.title} // sudo update`;
      description = demo.content.slice(0, 160);
      ogImageUrl = `/api/og?title=${encodeURIComponent(demo.title)}&category=${demo.category}&author=root_operator&boosts=18`;
    }
  }

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

async function getPostData(
  id: string,
  userId?: string
): Promise<{ post: PostWithAuthor | null; related: PostWithAuthor[] }> {
  try {
    const dbPost = await prisma.post.findUnique({
      where: { id },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            isAdmin: true,
          },
        },
        _count: {
          select: {
            boosts: true,
            comments: true,
          },
        },
        boosts: userId
          ? {
              where: { userId },
              select: { userId: true },
            }
          : false,
        comments: {
          include: {
            author: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
                isAdmin: true,
              },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (dbPost && dbPost.status === PostStatus.APPROVED) {
      const post: PostWithAuthor = {
        ...dbPost,
        hasBoosted: Boolean(dbPost.boosts && dbPost.boosts.length > 0),
      };

      const related = await prisma.post.findMany({
        where: {
          category: dbPost.category,
          status: PostStatus.APPROVED,
          id: { not: dbPost.id },
        },
        include: {
          author: {
            select: { id: true, name: true, email: true, image: true, isAdmin: true },
          },
          _count: { select: { boosts: true, comments: true } },
        },
        take: 3,
        orderBy: { createdAt: "desc" },
      });

      return { post, related: related as any };
    }
  } catch (err) {
    console.error("Database lookup error:", err);
  }

  const demoPost = DEMO_POSTS.find((p) => p.id === id);
  if (demoPost) {
    const related = DEMO_POSTS.filter(
      (p) => p.category === demoPost.category && p.id !== demoPost.id
    ).slice(0, 3);
    return {
      post: {
        ...demoPost,
        _count: { boosts: 18, comments: 2 },
        hasBoosted: false,
        comments: [
          {
            id: "cmt_demo_01",
            content: "Corroborated by downstream kernel mailing lists. Mainline latency tests show <10µs jitter.",
            postId: demoPost.id,
            authorId: "usr_root_admin_001",
            author: {
              id: "usr_root_admin_001",
              name: "root_operator",
              email: "root@sudoupdate.dev",
              image: null,
              isAdmin: true,
            },
            createdAt: new Date(Date.now() - 1000 * 60 * 20),
            updatedAt: new Date(Date.now() - 1000 * 60 * 20),
          },
        ],
      },
      related,
    };
  }

  return { post: null, related: [] };
}

export default async function DispatchDetailPage({ params }: DispatchPageProps) {
  const { id } = await params;
  const user = await getCurrentUser();
  const { post, related } = await getPostData(id, user?.id);

  if (!post) {
    notFound();
  }

  if (post.origin === "AI" && isStoredArticle(post.article)) {
    return (
      <div className="space-y-10">
        <NewsArticleView post={post} article={post.article} related={related} />
        <div id="comments">
          <CommentSection postId={post.id} initialComments={post.comments || []} />
        </div>
      </div>
    );
  }

  const authorName = post.author?.name || post.author?.email || "anonymous";
  const wordCount = post.content.split(/\s+/).filter(Boolean).length;

  const regions = post.regions ?? [];
  const readingMinutes = Math.max(1, Math.round(wordCount / 200));

  return (
    <article className="space-y-8">
      <div className="flex items-center justify-between text-sm text-[var(--text-dim)]">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 transition-colors hover:text-[var(--text-main)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All stories</span>
        </Link>
        <ShareCommandButton postId={post.id} />
      </div>

      {/* ---------- Header ---------- */}
      <header className="measure space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--text-dim)]">
          <CategoryBadge category={post.category} />
          <span aria-hidden>·</span>
          <span>Verified</span>
          <span aria-hidden>·</span>
          <span>
            {post.sourceCount} source{post.sourceCount === 1 ? "" : "s"}
          </span>
          {post.confidence != null && (
            <>
              <span aria-hidden>·</span>
              <span>{post.confidence}% confidence</span>
            </>
          )}
        </div>

        <h1 className="text-3xl leading-tight font-bold tracking-tight text-[var(--text-main)] sm:text-4xl">
          {post.title}
        </h1>

        {post.dek && (
          <p className="text-lg leading-relaxed text-[var(--text-dim)] sm:text-xl">{post.dek}</p>
        )}

        <div className="space-y-1 border-t border-[var(--border-subtle)] pt-3 text-sm text-[var(--text-dim)]">
          <div>
            By{" "}
            <Link
              href={`/operator/${post.author?.id || post.authorId || "root"}`}
              className="font-medium text-[var(--text-main)] hover:underline"
              title={`More from @${authorName}`}
            >
              @{authorName}
            </Link>{" "}
            · {readingMinutes} min read
          </div>
          <div>
            Published {utcStamp(post.createdAt)} ({timeAgo(post.createdAt)})
            {post.updatedAt.getTime() - post.createdAt.getTime() > 60_000 && (
              <> · Updated {timeAgo(post.updatedAt)}</>
            )}
          </div>
          {regions.length > 0 && <div>{regions.join(" · ")}</div>}
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1 text-sm">
          <BoostButton
            postId={post.id}
            initialCount={post._count?.boosts ?? 0}
            initialHasBoosted={post.hasBoosted ?? false}
          />
          <a
            href={post.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[var(--text-dim)] transition-colors hover:text-[var(--text-main)] hover:underline"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Original source</span>
          </a>
          <SourceBadge url={post.sourceUrl} />
        </div>
      </header>

      {/* ---------- Hero image ---------- */}
      {post.imageUrl && (
        <figure className="measure overflow-hidden rounded-xl">
          <TerminalImage src={post.imageUrl} alt={post.title} aspectRatio="wide" />
        </figure>
      )}

      {/* ---------- Body ---------- */}
      <div className="reading measure whitespace-pre-line">{post.content}</div>

      {/* ---------- About ---------- */}
      <section className="measure space-y-2 text-sm text-[var(--text-dim)]">
        <h2 className="text-base font-semibold text-[var(--text-main)]">About this story</h2>
        <p>
          Community-submitted and verified by an editor before publishing. Spotted an error?
          Leave a note in the comments below and an editor will review it.
        </p>
      </section>

      {/* ---------- Sources ---------- */}
      <section className="measure" aria-label="Sources">
        <h2 className="mb-3 text-base font-semibold text-[var(--text-main)]">Sources</h2>
        <ol className="space-y-2">
          <li className="flex gap-3 text-sm">
            <span className="shrink-0 text-[var(--text-dim)]">1.</span>
            <div className="min-w-0">
              <a
                href={post.sourceUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex items-start gap-1 text-[var(--text-main)] hover:underline"
              >
                {post.sourceUrl}
                <ExternalLink className="mt-1 h-3 w-3 shrink-0 text-[var(--text-dim)]" />
              </a>
              <div className="text-xs text-[var(--text-dim)]">
                Primary source · {timeAgo(post.createdAt)}
              </div>
            </div>
          </li>
        </ol>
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
                <h3 className="text-base leading-snug font-medium text-[var(--text-main)] group-hover:underline group-hover:underline-offset-4 line-clamp-2">
                  {rel.title}
                </h3>
                <div className="mt-1.5 text-xs text-[var(--text-dim)]">
                  {rel._count?.boosts ?? 0} boosts
                </div>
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

      <CommentSection
        postId={post.id}
        initialComments={post.comments || []}
      />
    </article>
  );
}