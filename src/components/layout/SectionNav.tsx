"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SECTIONS } from "@/lib/sections";

/** Horizontal section menu (BBC/Guardian style): scrolls sideways on phones instead of hiding in a hamburger. */
export default function SectionNav() {
  const pathname = usePathname();
  const items = [{ href: "/", label: "Top stories" }, { href: "/today", label: "Today" }, ...SECTIONS.map((s) => ({ href: `/section/${s.slug}`, label: s.label }))];
  return (
    <nav aria-label="Sections" className="border-b border-[#1f2638] bg-[#0a0e14]">
      <ul className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-1 overflow-x-auto whitespace-nowrap [scrollbar-width:none]">
        {items.map((it) => {
          const active = it.href === "/" ? pathname === "/" : pathname?.startsWith(it.href);
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`inline-block px-3 py-2.5 text-sm font-sans font-medium border-b-2 transition-colors ${
                  active ? "border-[var(--accent)] text-white" : "border-transparent text-[#8b949e] hover:text-white"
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
