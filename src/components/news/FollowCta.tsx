import React from "react";
import Link from "next/link";
import { Rss } from "lucide-react";

// There is no email newsletter yet, so point readers to the working RSS feed and Today page
// instead of showing a subscribe form that does nothing.
export default function FollowCta() {
  return (
    <section className="measure space-y-3">
      <h2 className="text-base font-semibold text-[var(--text-main)]">Follow the news</h2>
      <p className="text-base text-[var(--text-dim)]">
        The day&apos;s most important stories, each with sources and citations.
      </p>
      <div className="flex flex-wrap gap-2">
        <Link
          href="/today"
          className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--bg-primary)] transition-opacity hover:opacity-80"
        >
          Today&apos;s briefing
        </Link>
        <a
          href="/feed.xml"
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-bright)] px-4 py-2 text-sm text-[var(--text-main)] transition-colors hover:border-[var(--text-dim)]"
        >
          <Rss className="h-3.5 w-3.5" /> RSS feed
        </a>
      </div>
    </section>
  );
}
