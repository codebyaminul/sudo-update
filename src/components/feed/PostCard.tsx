import React from "react";
import Link from "next/link";
import TerminalImage from "@/components/ui/TerminalImage";
import SourceBadge from "@/components/feed/SourceBadge";
import CategoryBadge from "@/components/ui/CategoryBadge";
import BoostButton from "@/components/feed/BoostButton";
import { formatTerminalDate } from "@/lib/utils";
import { PostWithAuthor } from "@/types";
import { User, Clock, MessageSquare, ShieldCheck, Globe2 } from "lucide-react";
import { timeAgo } from "@/components/news/time";

interface PostCardProps {
  post: PostWithAuthor;
  isFocused?: boolean;
  cardId?: string;
}

export default function PostCard({ post, isFocused, cardId }: PostCardProps) {
  const authorName = post.author?.name || post.author?.email || "anon_op";
  const excerpt = post.dek || post.content;
  const regions = post.regions ?? [];

  return (
    <article
      id={cardId}
      className={`flex flex-col bg-[var(--bg-card)] border transition-colors duration-200 overflow-hidden group ${
        isFocused
          ? "border-[var(--accent)] ring-1 ring-[var(--accent)]"
          : "border-[var(--border-subtle)] hover:border-[var(--accent)]"
      }`}
    >
      {/* Card header: category, status, timestamp, author */}
      <div className="flex items-center justify-between px-3.5 py-2 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-dim)]">
        <div className="flex items-center gap-2">
          <CategoryBadge category={post.category} />
          {isFocused && (
            <span className="text-[9px] px-1 py-0.5 border border-[var(--accent)] text-[var(--accent)] bg-[var(--accent-muted)] font-bold animate-pulse">
              [FOCUSED]
            </span>
          )}
          <span className="text-[var(--text-dim)] select-none">|</span>
          <span className="flex items-center gap-1 text-[var(--text-dim)]">
            <Clock className="w-3 h-3 text-[var(--text-dim)]" />
            {formatTerminalDate(post.createdAt)}
          </span>
        </div>
        <Link
          href={`/operator/${post.author?.id || post.authorId || "root"}`}
          className="flex items-center gap-1 text-[var(--text-dim)] hover:text-[var(--accent)] transition-colors"
          title={`Inspect @${authorName} dossier`}
        >
          <User className="w-3 h-3 text-[var(--accent)]" />
          <span className="truncate max-w-[110px]">@{authorName}</span>
        </Link>
      </div>

      {/* Media thumbnail */}
      <Link href={`/dispatch/${post.id}`} className="relative block group/img">
        <TerminalImage src={post.imageUrl} alt={post.title} aspectRatio="video" />
      </Link>

      {/* Body: readable sans headline + excerpt */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <Link href={`/dispatch/${post.id}`} className="block">
            <h2
              className={`reading !text-lg !leading-snug font-bold transition-colors line-clamp-2 mb-2 ${
                isFocused
                  ? "text-[var(--accent)]"
                  : "text-[var(--text-main)] group-hover:text-[var(--accent)]"
              }`}
            >
              {post.title}
            </h2>
          </Link>

          <p className="reading !text-sm !leading-relaxed text-[var(--text-dim)] line-clamp-3 mb-3 whitespace-pre-line">
            {excerpt}
          </p>

          {/* Trust indicators */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-[var(--text-dim)] mb-3">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-[var(--status-verified)]" />
              {post.sourceCount} source{post.sourceCount === 1 ? "" : "s"}
            </span>
            {regions.length > 0 && (
              <span className="inline-flex items-center gap-1">
                <Globe2 className="w-3 h-3" />
                {regions.slice(0, 3).join(" · ")}
                {regions.length > 3 ? ` +${regions.length - 3}` : ""}
              </span>
            )}
            <span>{timeAgo(post.updatedAt)}</span>
            {post.confidence != null && (
              <span
                className={`px-1 border ${
                  post.confidence >= 85
                    ? "text-[var(--status-verified)] border-[var(--status-verified)]/40"
                    : post.confidence >= 65
                      ? "text-[var(--status-developing)] border-[var(--status-developing)]/40"
                      : "text-[var(--color-danger)] border-[var(--color-danger)]/40"
                }`}
              >
                CONF {post.confidence}%
              </span>
            )}
          </div>
        </div>

        {/* Footer: boost, comments, source */}
        <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <BoostButton
              postId={post.id}
              initialCount={post._count?.boosts ?? 0}
              initialHasBoosted={post.hasBoosted ?? false}
            />
            <Link
              href={`/dispatch/${post.id}#comments`}
              className="flex items-center gap-1 text-[11px] font-mono text-[var(--text-dim)] hover:text-[var(--accent)] transition-colors px-2 py-1 border border-[var(--border-subtle)] hover:border-[var(--accent)] bg-[var(--bg-primary)]"
              title="View Operator Field Notes"
            >
              <MessageSquare className="w-3 h-3" />
              <span>{post._count?.comments ?? 0}</span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <SourceBadge url={post.sourceUrl} />
            <span className="text-[10px] font-mono text-[var(--text-dim)] hidden sm:inline select-none">
              #{post.id.slice(-6)}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
