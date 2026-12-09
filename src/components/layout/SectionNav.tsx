"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SECTIONS } from "@/lib/sections";

/** Horizontal section menu: scrolls sideways on phones instead of hiding in a hamburger. */
export default function SectionNav() {
  const pathname = usePathname();
  const items = [
    { href: "/", label: "Top stories" },
    { href: "/today", label: "Today" },
    ...SECTIONS.map((s) => ({ href: `/section/${s.slug}`, label: s.label })),
  ];
  return (
    <nav
      aria-label="Sections"
      className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] font-mono"
    >
      <ul className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-1 overflow-x-auto whitespace-nowrap [scrollbar-width:none]">
        {items.map((it) => {
          const active =
            it.href === "/" ? pathname === "/" : pathname?.startsWith(it.href);
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`inline-block px-3 py-2.5 text-xs font-mono font-bold border-b-2 transition-colors ${
                  active
                    ? "border-[var(--accent)] text-[var(--text-main)]"
                    : "border-transparent text-[var(--text-dim)] hover:text-[var(--text-main)] hover:border-[var(--border-bright)]"
                }`}
              >
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}