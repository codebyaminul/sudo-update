"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X, Terminal } from "lucide-react";

export default function TerminalSearch() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const [query, setQuery] = useState(initialQuery);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setQuery(searchParams.get("q") || "");
  }, [searchParams]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === "Escape" && document.activeElement === inputRef.current) {
        handleClear();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSearch = (searchTerm: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (searchTerm.trim()) {
      params.set("q", searchTerm.trim());
    } else {
      params.delete("q");
    }
    router.push(`/?${params.toString()}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSearch(query);
    }
  };

  const handleClear = () => {
    setQuery("");
    const params = new URLSearchParams(searchParams.toString());
    params.delete("q");
    router.push(`/?${params.toString()}`);
    inputRef.current?.blur();
  };

  return (
    <div className="w-full font-mono">
      <div className="flex items-center w-full bg-[var(--bg-card)] border border-[var(--border-subtle)] px-3 py-2 transition-all focus-within:border-[var(--accent)] focus-within:shadow-[0_0_12px_rgba(0,255,102,0.2)]">
        <div className="flex items-center gap-1.5 text-[var(--accent)]/80 text-xs mr-2 select-none shrink-0 font-bold">
          <Terminal className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span className="hidden sm:inline">grep -i</span>
        </div>

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder='Query dispatches by keyword, technology, or host... (Press "/" to focus)'
          className="w-full bg-transparent text-sm text-[var(--text-main)] placeholder-[var(--text-dim)] outline-hidden font-mono"
        />

        <div className="flex items-center gap-2 shrink-0">
          {query ? (
            <button
              onClick={handleClear}
              className="text-[var(--text-dim)] hover:text-[var(--color-danger)] p-1 transition-colors cursor-pointer"
              title="Clear search query (Esc)"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] text-[var(--text-dim)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] select-none">
              /
            </kbd>
          )}

          <button
            onClick={() => handleSearch(query)}
            className="px-2 py-0.5 text-xs text-[var(--accent)] border border-[var(--accent)]/40 bg-[var(--accent-muted)] hover:bg-[var(--accent-muted)]/80 transition-all select-none cursor-pointer"
            title="Execute search"
          >
            [EXEC]
          </button>
        </div>
      </div>
    </div>
  );
}