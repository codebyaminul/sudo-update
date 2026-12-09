import React from "react";
import Link from "next/link";

export default function TerminalFooter() {
  return (
    <footer className="border-t border-[var(--border-subtle)] py-8">
      <div className="grid-container flex flex-col items-center justify-between gap-3 text-sm text-[var(--text-dim)] sm:flex-row">
        <span>sudo update — news with sources, cited.</span>
        <nav className="flex items-center gap-5" aria-label="Footer">
          <Link href="/about" className="transition-colors hover:text-[var(--text-main)]">
            About
          </Link>
          <Link href="/submit" className="transition-colors hover:text-[var(--text-main)]">
            Submit a story
          </Link>
          <Link href="/status" className="transition-colors hover:text-[var(--text-main)]">
            Status
          </Link>
        </nav>
      </div>
    </footer>
  );
}
