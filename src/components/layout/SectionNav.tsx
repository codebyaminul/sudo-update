"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { SECTIONS } from "@/lib/sections";

// On phones Today and Markets move out of the bar (Today is in the bottom nav, Markets under More).
// The busiest desks stay in the bar; the rest live under "More" so the top stays short.
const PRIMARY = ["world", "ai", "tech", "markets"];

/** Section menu: a few main desks plus a "More" dropdown. */
export default function SectionNav() {
  const pathname = usePathname();
  const moreRef = useRef<HTMLDetailsElement>(null);
  const isActive = (href: string) => (href === "/" ? pathname === "/" : !!pathname?.startsWith(href));

  const main = [
    { href: "/", label: "Top stories" },
    { href: "/today", label: "Today" },
    ...SECTIONS.filter((s) => PRIMARY.includes(s.slug)).map((s) => ({ href: `/section/${s.slug}`, label: s.label })),
  ];
  const more = SECTIONS.filter((s) => !PRIMARY.includes(s.slug) || s.slug === "markets").map((s) => ({
    href: `/section/${s.slug}`,
    label: s.label,
    mobileOnly: s.slug === "markets",
  }));
  const moreActive = more.some((m) => isActive(m.href));

  // Close the dropdown after navigating.
  useEffect(() => {
    if (moreRef.current) moreRef.current.open = false;
  }, [pathname]);

  const linkClass = (active: boolean) =>
    `inline-block px-3 py-2.5 text-sm transition-colors ${
      active
        ? "font-medium text-[var(--text-main)] underline underline-offset-8 decoration-2"
        : "text-[var(--text-dim)] hover:text-[var(--text-main)]"
    }`;

  return (
    <nav aria-label="Sections" className="border-b border-[var(--border-subtle)]">
      <ul className="grid-container flex items-center gap-1 whitespace-nowrap">
        {main.map((it) => (
          <li key={it.href} className={it.href === "/today" || it.href === "/section/markets" ? "hidden sm:block" : undefined}>
            <Link href={it.href} aria-current={isActive(it.href) ? "page" : undefined} className={linkClass(isActive(it.href))}>
              {it.label}
            </Link>
          </li>
        ))}
        <li className="relative">
          <details ref={moreRef} className="group">
            <summary className={`${linkClass(moreActive)} !inline-flex cursor-pointer list-none items-center gap-1 [&::-webkit-details-marker]:hidden`}>
              More <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
            </summary>
            <ul className="absolute right-0 z-50 mt-1 min-w-40 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-1 shadow-lg sm:left-0 sm:right-auto">
              {more.map((m) => (
                <li key={m.href} className={m.mobileOnly ? "sm:hidden" : undefined}>
                  <Link
                    href={m.href}
                    className={`block rounded-lg px-3 py-2 text-sm hover:bg-[var(--accent-muted)] ${
                      isActive(m.href) ? "font-medium text-[var(--text-main)]" : "text-[var(--text-dim)]"
                    }`}
                  >
                    {m.label}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        </li>
      </ul>
    </nav>
  );
}
