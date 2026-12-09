import React from "react";
import { PostCategory } from "@prisma/client";
import { cn } from "@/lib/utils";
import { CATEGORY_LABELS } from "@/types";

interface CategoryBadgeProps {
  category: PostCategory;
  className?: string;
}

export default function CategoryBadge({
  category,
  className,
}: CategoryBadgeProps) {
  const colorMap: Record<PostCategory, string> = {
    TECH: "text-[#00f0ff] border-[#00f0ff]/50 bg-[#00f0ff]/10 shadow-[0_0_8px_rgba(0,240,255,0.2)]",
    AI: "text-[#00ff66] border-[#00ff66]/50 bg-[#00ff66]/10 shadow-[0_0_8px_rgba(0,255,102,0.2)]",
    ESPORTS: "text-[#ff007f] border-[#ff007f]/50 bg-[#ff007f]/10 shadow-[0_0_8px_rgba(255,0,127,0.2)]",
    CINEMA: "text-[#ffb454] border-[#ffb454]/50 bg-[#ffb454]/10 shadow-[0_0_8px_rgba(255,180,84,0.2)]",
    SPORTS: "text-[#bd93f9] border-[#bd93f9]/50 bg-[#bd93f9]/10 shadow-[0_0_8px_rgba(189,147,249,0.2)]",
    GLOBAL_NEWS: "text-[#f1fa8c] border-[#f1fa8c]/50 bg-[#f1fa8c]/10 shadow-[0_0_8px_rgba(241,250,140,0.2)]",
    SCIENCE: "text-[#8be9fd] border-[#8be9fd]/50 bg-[#8be9fd]/10",
    BUSINESS: "text-[#ffd479] border-[#ffd479]/50 bg-[#ffd479]/10",
    CLIMATE: "text-[#50fa7b] border-[#50fa7b]/50 bg-[#50fa7b]/10",
    HEALTH: "text-[#ff79c6] border-[#ff79c6]/50 bg-[#ff79c6]/10",
    CYBERSECURITY: "text-[#ff5555] border-[#ff5555]/50 bg-[#ff5555]/10",
    MARKETS: "text-[#7ee787] border-[#7ee787]/50 bg-[#7ee787]/10",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center px-1.5 py-0.5 text-[9px] font-mono tracking-widest uppercase border select-none font-bold",
        colorMap[category] || "text-[#9ca3af] border-[#374151] bg-[#11161f]",
        className
      )}
    >
      #{CATEGORY_LABELS[category] ?? category}
    </span>
  );
}
