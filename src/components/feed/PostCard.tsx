import React from "react";
import Link from "next/link";
import TerminalImage from "@/components/ui/TerminalImage";
import SourceBadge from "@/components/feed/SourceBadge";
import CategoryBadge from "@/components/ui/CategoryBadge";
import BoostButton from "@/components/feed/BoostButton";
import { formatTerminalDate } from "@/lib/utils";
import { PostWithAuthor } from "@/types";
import { User, Clock, MessageSquare } from "lucide-react";

interface PostCardProps {
  post: PostWithAuthor;
  isFocused?: boolean;
  cardId?: string;
}

export default function PostCard({ post, isFocused, cardId }: PostCardProps) {
  const authorName = post.author?.name || post.author?.email || "anon_op";

  return (
    <article
      id={cardId}
      className={`flex flex-col bg-[var(--bg-card)] border transition-all duration-200 overflow-hidden group hud-chamfer relative ${
        isFocused
          ? "border-[var(--accent)] shadow-[0_0_25px_rgba(0,255,102,0.25)] ring-1 ring-[var(--accent)]"
          : "border-[var(--border-subtle)] hover:border-[var(--accent)] hover:shadow-[0_0_20px_rgba(0,255,102,0.12)]"
      }`}
    >
      {/* Top Corner HUD accent mark */}
      <div
        className={`absolute top-0 right-0 w-3 h-3 bg-[var(--accent)] transition-opacity pointer-events-none ${
          isFocused ? "opacity-100 animate-pulse" : "opacity-40 group-hover:opacity-100"
        }`}
        aria-hidden="true"
      />

      {/* Terminal Card Header */}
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

      {/* Media Thumbnail */}
      <Link href={`/dispatch/${post.id}`} className="relative block group/img">
        <TerminalImage src={post.imageUrl} alt={post.title} aspectRatio="video" />
      </Link>

      {/* Body Content */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <Link href={`/dispatch/${post.id}`} className="block">
            <h2
              className={`text-base font-bold font-mono transition-colors line-clamp-2 mb-2 leading-snug flex items-start gap-1.5 ${
                isFocused
                  ? "text-[var(--accent)] text-phosphor-glow"
                  : "text-[var(--text-main)] group-hover:text-[var(--accent)]"
              }`}
            >
              {isFocused && (
                <span className="text-[var(--accent)] shrink-0 animate-blink">&gt;</span>
              )}
              <span>{post.title}</span>
            </h2>
          </Link>

          <p className="text-xs font-mono text-[var(--text-dim)] line-clamp-3 mb-4 leading-relaxed whitespace-pre-line">
            {post.content}
          </p>
        </div>

        {/* Footer info: Boost Signal, Comments & Source Link */}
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