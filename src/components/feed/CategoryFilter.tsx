"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PostCategory } from "@prisma/client";
import { CATEGORY_LABELS } from "@/types";

export default function CategoryFilter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentCategory = searchParams.get("category");
  const currentSort = searchParams.get("sort") || "latest";

  const categories = Object.keys(CATEGORY_LABELS) as PostCategory[];

  const handleCategorySelect = (category: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (category) {
      params.set("category", category);
    } else {
      params.delete("category");
    }
    router.push(`/?${params.toString()}`);
  };

  const handleSortSelect = (sort: "latest" | "top") => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("sort", sort);
    router.push(`/?${params.toString()}`);
  };

  const pill = (active: boolean) =>
    `rounded-full px-3 py-1 text-sm whitespace-nowrap transition-colors ${
      active
        ? "bg-[var(--accent)] font-medium text-[var(--bg-primary)]"
        : "text-[var(--text-dim)] hover:bg-[var(--accent-muted)] hover:text-[var(--text-main)]"
    }`;

  return (
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div className="flex items-center gap-1 overflow-x-auto pb-1 [scrollbar-width:none]">
        <button onClick={() => handleCategorySelect(null)} className={pill(!currentCategory)}>
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => handleCategorySelect(cat)}
            className={pill(currentCategory === cat)}
          >
            {CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button onClick={() => handleSortSelect("latest")} className={pill(currentSort === "latest")}>
          Latest
        </button>
        <button onClick={() => handleSortSelect("top")} className={pill(currentSort === "top")}>
          Top
        </button>
      </div>
    </div>
  );
}
