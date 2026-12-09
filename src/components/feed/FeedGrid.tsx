"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import PostCard from "@/components/feed/PostCard";
import { PostWithAuthor } from "@/types";
import { PlusCircle, X } from "lucide-react";
import Link from "next/link";

interface FeedGridProps {
  posts: PostWithAuthor[];
}

export default function FeedGrid({ posts }: FeedGridProps) {
  const router = useRouter();
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) {
        return;
      }

      if (posts.length === 0) return;

      if (e.key === "j" || e.key === "ArrowDown") {
        e.preventDefault();
        setFocusedIndex((prev) => {
          const next = prev === null ? 0 : Math.min(prev + 1, posts.length - 1);
          scrollToCard(next);
          return next;
        });
      }

      if (e.key === "k" || e.key === "ArrowUp") {
        e.preventDefault();
        setFocusedIndex((prev) => {
          const next = prev === null ? 0 : Math.max(prev - 1, 0);
          scrollToCard(next);
          return next;
        });
      }

      if (e.key === "Enter" && focusedIndex !== null && posts[focusedIndex]) {
        e.preventDefault();
        router.push(`/dispatch/${posts[focusedIndex].id}`);
      }

      if (e.key === "o" && focusedIndex !== null && posts[focusedIndex]) {
        e.preventDefault();
        window.open(posts[focusedIndex].sourceUrl, "_blank", "noopener,noreferrer");
      }

      if (e.key === "b" && focusedIndex !== null && posts[focusedIndex]) {
        e.preventDefault();
        const boostBtn = document.getElementById(
          `boost-btn-${posts[focusedIndex].id}`
        );
        boostBtn?.click();
      }

      if (e.key === "c") {
        e.preventDefault();
        router.push("/submit");
      }

      if (e.key === "/") {
        e.preventDefault();
        const searchInput = document.querySelector<HTMLInputElement>(
          'input[placeholder*="grep"], input[placeholder*="search"]'
        );
        searchInput?.focus();
      }

      if (e.key === "Escape" && focusedIndex !== null) {
        setFocusedIndex(null);
      }
    };

    const scrollToCard = (index: number) => {
      setTimeout(() => {
        const card = document.getElementById(`dispatch-card-${index}`);
        card?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 20);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [posts, focusedIndex, router]);

  if (posts.length === 0) {
    return (
      <div className="my-8 flex w-full flex-col items-center justify-center p-12 text-center">
        <h3 className="mb-1 text-base font-semibold text-[var(--text-main)]">
          No stories found
        </h3>
        <p className="mb-4 max-w-md text-sm leading-relaxed text-[var(--text-dim)]">
          Nothing matches the current filters. Try a different search, or submit a story yourself.
        </p>
        <Link
          href="/submit"
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--bg-primary)] transition-opacity hover:opacity-80"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Submit a story</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Keyboard focus indicator (j/k navigation) */}
      {focusedIndex !== null && (
        <div className="sticky top-16 z-30 flex items-center justify-between rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 py-2 text-xs text-[var(--text-dim)] backdrop-blur">
          <span>
            {focusedIndex + 1} of {posts.length} —{" "}
            <span className="font-medium text-[var(--text-main)]">
              {posts[focusedIndex]?.title.slice(0, 45)}…
            </span>
          </span>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline">Enter to read · B to boost · O for source</span>
            <button
              onClick={() => setFocusedIndex(null)}
              className="p-0.5 text-[var(--text-dim)] transition-colors hover:text-[var(--text-main)]"
              title="Dismiss focus (Esc)"
              aria-label="Dismiss focus"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 my-6">
        {posts.map((post, idx) => (
          <PostCard
            key={post.id}
            post={post}
            cardId={`dispatch-card-${idx}`}
            isFocused={idx === focusedIndex}
          />
        ))}
      </div>
    </div>
  );
}