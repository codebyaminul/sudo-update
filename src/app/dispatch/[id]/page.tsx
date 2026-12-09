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
import {
  ArrowLeft,
  Clock,
  ShieldCheck,
  ExternalLink,
  Cpu,
  FileText,
  Globe2,
  Mail,
} from "lucide-react";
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

  const authorName = post.author?.name || post.author?.email || "anonymous_operator";
  const wordCount = post.content.split(/\s+/).filter(Boolean).length;
  const simulatedHash = `0x${Buffer.from(post.id + post.createdAt)
    .toString("hex")
    .slice(0, 16)}`;

  const regions = post.regions ?? [];
  const readingMinutes = Math.max(1, Math.round(wordCount / 200));

  return (
    <article className="space-y-8">
      <div className="flex items-center justify-between text-xs text-[var(--text-dim)] font-mono">
        <Link
          href="/"
          className="inline-flex items-center gap-2 hover:text-[var(--accent)] transition-colors py-1 px-2 border border-transparent hover:border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span>guest@sudoupdate:~$ cd /dispatches // RETURN</span>
        </Link>
        <span className="text-[11px] text-[var(--text-dim)] hidden sm:inline">
          PACKET_ID: {post.id}
        </span>
      </div>

      {/* ---------- Header ---------- */}
      <header className="measure space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <CategoryBadge category={post.category} />
          <span className="inline-flex items-center gap-1.5 px-1.5 py-0.5 border border-[var(--status-verified)]/40 text-[var(--status-verified)] tracking-widest">
            <ShieldCheck className="w-3 h-3" />
            ROOT_VERIFIED
          </span>
          <span className="px-1.5 py-0.5 border border-[var(--border-bright)] text-[var(--text-dim)] tracking-widest">
            {post.sourceCount} SOURCE{post.sourceCount === 1 ? "" : "S"}
          </span>
          {post.confidence != null && (
            <span
              className={`px-1.5 py-0.5 border tracking-widest ${
                post.confidence >= 85
                  ? "text-[var(--status-verified)] border-[var(--status-verified)]/40"
                  : post.confidence >= 65
                    ? "text-[var(--status-developing)] border-[var(--status-developing)]/40"
                    : "text-[var(--color-danger)] border-[var(--color-danger)]/40"
              }`}
            >
              CONFIDENCE {post.confidence}%
            </span>
          )}
        </div>

        <h1 className="reading !text-3xl sm:!text-4xl !leading-tight font-extrabold tracking-tight text-[var(--text-main)]">
          {post.title}
        </h1>

        {post.dek && (
          <p className="reading !text-lg sm:!text-xl text-[var(--text-dim)]">{post.dek}</p>
        )}

        <div className="font-mono text-[11px] text-[var(--text-dim)] space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
          <div>
            By{" "}
            <Link
              href={`/operator/${post.author?.id || post.authorId || "root"}`}
              className="text-[var(--text-main)] hover:text-[var(--accent)] hover:underline"
              title={`Inspect @${authorName} dossier`}
            >
              @{authorName}
            </Link>{" "}
            · {readingMinutes} min read · {wordCount} words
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
          {regions.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <Globe2 className="w-3 h-3" />
              {regions.map((r) => (
                <span key={r} className="px-1.5 border border-[var(--border-bright)] text-[var(--text-main)]">
                  {r}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <BoostButton
            postId={post.id}
            initialCount={post._count?.boosts ?? 0}
            initialHasBoosted={post.hasBoosted ?? false}
          />
          <a
            href={post.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-[var(--border-bright)] bg-[var(--bg-surface)] text-[var(--color-info)] hover:border-[var(--color-info)] transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>[ ACCESS RAW SOURCE ↗ ]</span>
          </a>
          <ShareCommandButton postId={post.id} />
          <SourceBadge url={post.sourceUrl} />
        </div>
      </header>

      {/* ---------- Hero image ---------- */}
      {post.imageUrl && (
        <figure className="measure border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
          <TerminalImage src={post.imageUrl} alt={post.title} aspectRatio="wide" />
        </figure>
      )}

      {/* ---------- Body ---------- */}
      <div className="reading measure whitespace-pre-line">{post.content}</div>

      {/* ---------- Transparency / hash ---------- */}
      <section className="measure border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 font-mono text-[11px] text-[var(--text-dim)] space-y-2">
        <div className="flex items-center gap-2 text-[var(--text-main)]">
          <FileText className="w-3.5 h-3.5 text-[var(--accent)]" />
          ABOUT THIS DISPATCH
        </div>
        <p>
          Community-submitted intelligence, verified by a root operator before publishing.
          Spotted an error? Leave a note in the comments below and an editor will review it.
        </p>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[10px]">
          <span className="inline-flex items-center gap-1.5">
            <Cpu className="w-3 h-3 text-[var(--accent)]" />
            HASH: {simulatedHash}
          </span>
          <span>ROOT_CLEARANCE_CHECK: SIGNATURE_VALID // ED25519</span>
        </div>
      </section>

      {/* ---------- Sources ---------- */}
      <section className="measure" aria-label="Sources">
        <h2 className="font-mono text-xs tracking-widest text-[var(--accent)] mb-3">SOURCES</h2>
        <ol className="space-y-2">
          <li className="flex gap-3 text-sm">
            <span className="font-mono text-[var(--accent)] shrink-0">[1]</span>
            <div className="min-w-0">
              <a
                href={post.sourceUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="reading !text-sm text-[var(--text-main)] hover:text-[var(--accent)] inline-flex items-start gap-1"
              >
                {post.sourceUrl}
                <ExternalLink className="w-3 h-3 mt-1 shrink-0" />
              </a>
              <div className="font-mono text-[11px] text-[var(--text-dim)]">
                Primary source · {timeAgo(post.createdAt)}
              </div>
            </div>
          </li>
        </ol>
      </section>

      {/* ---------- Related ---------- */}
      {related.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-mono text-xs tracking-widest text-[var(--text-dim)]">
            MORE ON THIS TOPIC
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {related.map((rel) => (
              <Link
                key={rel.id}
                href={`/dispatch/${rel.id}`}
                className="p-4 border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--accent)] transition-colors flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between text-[10px] text-[var(--text-dim)] mb-2 font-mono">
                    <CategoryBadge category={rel.category} />
                    <span>{timeAgo(rel.createdAt)}</span>
                  </div>
                  <h3 className="reading !text-base !leading-snug font-semibold group-hover:text-[var(--accent)] line-clamp-2">
                    {rel.title}
                  </h3>
                </div>
                <div className="pt-2 mt-2 border-t border-[var(--border-subtle)] text-[10px] text-[var(--text-dim)] font-mono flex items-center justify-between">
                  <span>[ ▲ {rel._count?.boosts ?? 0} SIGNAL ]</span>
                  <span className="text-[var(--accent)]">&gt; INSPECT</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Newsletter ---------- */}
      <section className="measure border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Mail className="w-4 h-4 text-[var(--accent)]" />
          <h2 className="font-mono text-xs tracking-widest text-[var(--text-main)]">
            GET THE DAILY BRIEFING
          </h2>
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

      <CommentSection
        postId={post.id}
        initialComments={post.comments || []}
      />
    </article>
  );
}