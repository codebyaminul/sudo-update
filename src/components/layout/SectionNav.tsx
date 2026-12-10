"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SECTIONS } from "@/lib/sections";

/** Section menu: the front page, Today and the four desks. Scrolls sideways on narrow phones. */
export default function SectionNav() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : !!pathname?.startsWith(href));

  const items = [
    { href: "/", label: "Top stories", hideOnPhone: false },
    // Today is in the phone's bottom bar, so the top bar skips it there.
    { href: "/today", label: "Today", hideOnPhone: true },
    ...SECTIONS.map((s) => ({ href: `/section/${s.slug}`, label: s.navLabel ?? s.label, hideOnPhone: false })),
  ];

  return (
    <nav aria-label="Sections" className="border-b border-[var(--border-subtle)]">
      <ul className="grid-container flex items-center gap-1 overflow-x-auto whitespace-nowrap [scrollbar-width:none]">
        {items.map((it) => {
          const active = isActive(it.href);
          return (
            <li key={it.href} className={it.hideOnPhone ? "hidden sm:block" : undefined}>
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
