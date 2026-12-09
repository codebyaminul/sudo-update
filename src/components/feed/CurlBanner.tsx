"use client";

import React, { useState } from "react";
import { Copy, Check } from "lucide-react";

export default function CurlBanner() {
  const [copied, setCopied] = useState(false);

  const command = "curl -s https://sudo-update.vercel.app/api/feed";

  const handleCopy = () => {
    navigator.clipboard.writeText(command);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col justify-between gap-2 text-sm text-[var(--text-dim)] sm:flex-row sm:items-center">
      <div className="flex items-center gap-2 overflow-x-auto">
        <span>Read this feed from your terminal:</span>
        <code className="rounded bg-[var(--accent-muted)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-[var(--text-main)]">
          {command}
        </code>
      </div>
      <button
        onClick={handleCopy}
        className="inline-flex shrink-0 items-center gap-1.5 self-start text-[var(--text-dim)] transition-colors hover:text-[var(--text-main)] sm:self-auto"
        title="Copy curl command"
      >
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        <span>{copied ? "Copied" : "Copy"}</span>
      </button>
    </div>
  );
}
