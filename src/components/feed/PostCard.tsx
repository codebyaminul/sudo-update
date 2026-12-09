import React from "react";
import Link from "next/link";
import TerminalImage from "@/components/ui/TerminalImage";
import SourceBadge from "@/components/feed/SourceBadge";
import CategoryBadge from "@/components/ui/CategoryBadge";
import BoostButton from "@/components/feed/BoostButton";
import { PostWithAuthor } from "@/types";
import { MessageSquare } from "lucide-react";
import { timeAgo } from "@/components/news/time";
import { displayName } from "@/lib/utils";

interface PostCardProps {
  post: PostWithAuthor;
  isFocused?: boolean;
  cardId?: string;
}

export default function PostCard({ post, isFocused, cardId }: PostCardProps) {
  const authorName = displayName(post.author);
  const excerpt = post.dek || post.content;
  const regions = post.regions ?? [];

  return (
    <article
      id={cardId}
      className={`group flex flex-col ${isFocused ? "rounded-xl ring-2 ring-[var(--accent)]" : ""}`}
    >
      <Link href={`/dispatch/${post.id}`} className="block overflow-hidden rounded-xl">
        <TerminalImage src={post.imageUrl} alt={post.title} aspectRatio="video" />
      </Link>

      <div className="flex flex-1 flex-col pt-3">
        <div className="mb-1.5 flex items-center gap-2 text-xs text-[var(--text-dim)]">
          <CategoryBadge category={post.category} />
          <span>{timeAgo(post.createdAt)}</span>
          <span aria-hidden>·</span>
          <span>
            {post.sourceCount} source{post.sourceCount === 1 ? "" : "s"}
          </span>
          {regions.length > 0 && (
            <>
              <span aria-hidden>·</span>
              <span>
                {regions.slice(0, 2).join(", ")}
                {regions.length > 2 ? ` +${regions.length - 2}` : ""}
              </span>
            </>
          )}
        </div>

        <Link href={`/dispatch/${post.id}`} className="block">
          <h2 className="text-base leading-snug font-semibold text-[var(--text-main)] transition-colors group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4 line-clamp-2">
            {post.title}
          </h2>
        </Link>

        <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-dim)] line-clamp-3 whitespace-pre-line">
          {excerpt}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-xs text-[var(--text-dim)]">
          <div className="flex items-center gap-3">
            <BoostButton
              postId={post.id}
              initialCount={post._count?.boosts ?? 0}
              initialHasBoosted={post.hasBoosted ?? false}
            />
            <Link
              href={`/dispatch/${post.id}#comments`}
              className="inline-flex items-center gap-1 transition-colors hover:text-[var(--text-main)]"
              title="Comments"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>{post._count?.comments ?? 0}</span>
            </Link>
            <Link
              href={`/operator/${post.author?.id || post.authorId || "root"}`}
              className="transition-colors hover:text-[var(--text-main)] hover:underline"
              title={`More from @${authorName}`}
            >
              @{authorName}
            </Link>
          </div>
          <SourceBadge url={post.sourceUrl} />
        </div>
      </div>
    </article>
  );
}
