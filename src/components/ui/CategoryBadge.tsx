import React from "react";
import { PostCategory } from "@prisma/client";
import { cn } from "@/lib/utils";
import { CATEGORY_LABELS } from "@/types";

interface CategoryBadgeProps {
  category: PostCategory;
  className?: string;
}

/** Maps each category to its CSS-variable accent token (see globals.css). */
const CATEGORY_VAR: Record<PostCategory, string> = {
  TECH: "var(--cat-tech)",
  AI: "var(--cat-ai)",
  ESPORTS: "var(--cat-esports)",
  CINEMA: "var(--cat-cinema)",
  SPORTS: "var(--cat-sports)",
  GLOBAL_NEWS: "var(--cat-global)",
  SCIENCE: "var(--cat-science)",
  BUSINESS: "var(--cat-business)",
  CLIMATE: "var(--cat-climate)",
  HEALTH: "var(--cat-health)",
  CYBERSECURITY: "var(--cat-cyber)",
  MARKETS: "var(--cat-markets)",
};

export default function CategoryBadge({
  category,
  className,
}: CategoryBadgeProps) {
  const color = CATEGORY_VAR[category] ?? "var(--text-dim)";

  return (
    <span
      className={cn(
        "inline-flex items-center px-1.5 py-0.5 text-[9px] font-mono tracking-widest uppercase border select-none font-bold",
        className
      )}
      style={{
        color,
        borderColor: color,
        backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)`,
      }}
    >
      #{CATEGORY_LABELS[category] ?? category}
    </span>
  );
}
