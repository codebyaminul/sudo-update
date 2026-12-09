"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Globe2, Cpu, Bookmark, User } from "lucide-react";

/** Mobile bottom navigation: Home · World · AI · Saved · Me (thumb-reachable). */
export default function MobileBottomNav() {
  const pathname = usePathname();

  const items = [
    { href: "/", label: "Home", icon: Home },
    { href: "/section/world", label: "World", icon: Globe2 },
    { href: "/section/ai", label: "AI", icon: Cpu },
    { href: "/today", label: "Saved", icon: Bookmark },
    { href: "/profile", label: "Me", icon: User },
  ];

  return (
    <nav
      aria-label="Mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-primary)]/95 backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-5">
        {items.map((it) => {
          const Icon = it.icon;
          const active =
            it.href === "/" ? pathname === "/" : pathname?.startsWith(it.href);
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-2 text-[10px] transition-colors ${
                  active
                    ? "text-[var(--text-main)]"
                    : "text-[var(--text-dim)] hover:text-[var(--text-main)]"
                }`}
              >
                <Icon className="h-4 w-4" />
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
