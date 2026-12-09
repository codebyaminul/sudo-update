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
    <nav aria-label="Sections" className="border-b border-[var(--border-subtle)]">
      <ul className="grid-container flex gap-1 overflow-x-auto whitespace-nowrap [scrollbar-width:none]">
        {items.map((it) => {
          const active =
            it.href === "/" ? pathname === "/" : pathname?.startsWith(it.href);
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`inline-block px-3 py-2.5 text-sm transition-colors ${
                  active
                    ? "font-medium text-[var(--text-main)] underline underline-offset-8 decoration-2"
                    : "text-[var(--text-dim)] hover:text-[var(--text-main)]"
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
