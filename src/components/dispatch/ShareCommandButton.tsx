"use client";

import React, { useState } from "react";
import { Share2, Check } from "lucide-react";

interface ShareCommandButtonProps {
  postId: string;
}

export default function ShareCommandButton({ postId }: ShareCommandButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const url = `${window.location.origin}/dispatch/${postId}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 text-sm text-[var(--text-dim)] transition-colors hover:text-[var(--text-main)]"
      title="Copy link"
    >
      {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
      <span>{copied ? "Copied" : "Share"}</span>
    </button>
  );
}
