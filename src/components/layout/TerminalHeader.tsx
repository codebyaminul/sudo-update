"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Search, Sun, Moon } from "lucide-react";
import { useTheme } from "@/components/layout/ThemeContext";
import Logo from "@/components/layout/Logo";

export default function TerminalHeader() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";

  const utilityLinks = [
    { href: "/about", label: "About" },
    { href: "/submit", label: "Submit" },
    ...(session?.user?.isAdmin ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]">
      <div className="grid-container">
        <div className="flex h-14 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3 sm:gap-6">
            <Link href="/" aria-label="Sudo Update home" className="shrink-0">
              <Logo />
            </Link>

            <nav className="flex items-center gap-3 text-sm sm:gap-5" aria-label="Utility">
              {utilityLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`transition-colors hover:text-[var(--text-main)] ${
                    pathname === link.href ? "font-medium text-[var(--text-main)]" : "text-[var(--text-dim)]"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              onClick={() => {
                const event = new KeyboardEvent("keydown", { key: "k", ctrlKey: true });
                window.dispatchEvent(event);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-dim)] transition-colors hover:bg-[var(--accent-muted)] hover:text-[var(--text-main)]"
              title="Search (Ctrl+K)"
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              onClick={() => setTheme(isDark ? "light" : "dark")}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-dim)] transition-colors hover:bg-[var(--accent-muted)] hover:text-[var(--text-main)]"
              title={isDark ? "Switch to light" : "Switch to dark"}
              aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {status === "loading" ? (
              <span className="px-2 text-sm text-[var(--text-dim)]">…</span>
            ) : session?.user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/profile"
                  className="hidden max-w-[140px] truncate text-sm text-[var(--text-main)] hover:underline sm:block"
                  title="Your profile"
                >
                  {session.user.name || session.user.email}
                </Link>
                <button
                  onClick={() => signOut()}
                  className="rounded-full border border-[var(--border-bright)] px-3 py-1.5 text-sm text-[var(--text-dim)] transition-colors hover:border-[var(--text-dim)] hover:text-[var(--text-main)]"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <Link
                href="/auth/signin"
                className="hidden whitespace-nowrap rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-sm font-medium sm:inline-block text-[var(--bg-primary)] transition-opacity hover:opacity-80"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
