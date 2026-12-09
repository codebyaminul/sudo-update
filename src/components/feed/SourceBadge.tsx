import React from "react";
import { ExternalLink } from "lucide-react";
import { extractHost } from "@/lib/utils";

interface SourceBadgeProps {
  url: string;
  className?: string;
}

export default function SourceBadge({ url, className = "" }: SourceBadgeProps) {
  const host = extractHost(url);

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1 text-[var(--text-dim)] transition-colors hover:text-[var(--text-main)] hover:underline ${className}`}
      title={`Open original source: ${url}`}
    >
      <span>{host}</span>
      <ExternalLink className="h-3 w-3 opacity-60" />
    </a>
  );
}
