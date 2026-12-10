"use client";

import React, { useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { CATEGORY_LABELS } from "@/types";
import type { PostCategory } from "@prisma/client";

interface TickerItem {
  id: string;
  category: PostCategory;
  title: string;
}

/** Scrolling strip of the latest real headlines. Pauses on hover; readers can dismiss it. */
export default function BroadcastTicker({ items }: { items: TickerItem[] }) {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible || items.length === 0) return null;

  return (
    <div className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] text-xs select-none">
      <div className="flex items-center">
        <div className="z-10 flex shrink-0 items-center gap-1.5 border-r border-[var(--border-subtle)] px-3 py-1.5 font-medium text-[var(--text-main)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-danger)]" aria-hidden />
          Live
        </div>

        <div className="group relative flex-1 overflow-hidden whitespace-nowrap py-1.5">
          <div className="inline-block animate-marquee group-hover:[animation-play-state:paused]">
            {items.concat(items).map((item, idx) => (
              <span key={`${item.id}-${idx}`} className="mx-5 inline-flex items-center gap-2" aria-hidden={idx >= items.length}>
                <span className="text-[var(--text-dim)]">{CATEGORY_LABELS[item.category]}</span>
                <Link
                  href={`/dispatch/${item.id}`}
                  tabIndex={idx >= items.length ? -1 : undefined}
                  className="text-[var(--text-main)] hover:underline"
                >
                  {item.title}
                </Link>
              </span>
            ))}
          </div>
        </div>

        <button
          onClick={() => setIsVisible(false)}
          className="z-10 shrink-0 border-l border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1.5 text-[var(--text-dim)] transition-colors hover:text-[var(--text-main)]"
          aria-label="Hide live headlines"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
