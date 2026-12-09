"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signIn, signOut } from "next-auth/react";
import {
  Terminal,
  Shield,
  PlusCircle,
  Info,
  LogIn,
  LogOut,
  Radio,
  Palette,
  Volume2,
  VolumeX,
  Menu,
  Search,
  Sun,
  Moon,
} from "lucide-react";
import { useTheme, TerminalTheme } from "@/components/layout/ThemeContext";
import { soundEngine } from "@/lib/sound";

const CATEGORY_LINKS = [
  { href: "/", label: "World" },
  { href: "/section/ai", label: "AI" },
  { href: "/section/tech", label: "Tech" },
  { href: "/section/science", label: "Science" },
  { href: "/section/business", label: "Business" },
  { href: "/section/climate", label: "Climate" },
];

export default function TerminalHeader() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const { theme, setTheme, scanlines, toggleScanlines } = useTheme();
  const [timecode, setTimecode] = useState("");
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [isPaper, setIsPaper] = useState(false);

  useEffect(() => {
    setIsPaper(theme === "paper");
    setSfxEnabled(soundEngine.isEnabled());
    const updateClock = () => {
      const now = new Date();
      setTimecode(now.toISOString().substring(11, 19) + "Z");
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, [theme]);

  const navLinks = [
    { href: "/", label: "NEWS", icon: Radio },
    { href: "/about", label: "ABOUT", icon: Info },
    { href: "/submit", label: "SUBMIT INTEL", icon: PlusCircle },
  ];

  if (session?.user?.isAdmin) {
    navLinks.push({ href: "/admin", label: "ROOT ADMIN", icon: Shield });
  }

  const themes: { id: TerminalTheme; label: string; dotColor: string }[] = [
    { id: "matrix", label: "MATRIX", dotColor: "#00ff66" },
    { id: "amber", label: "AMBER", dotColor: "#ffb454" },
    { id: "cyan", label: "CYAN", dotColor: "#00f0ff" },
    { id: "synthwave", label: "NEON", dotColor: "#ff007f" },
    { id: "paper", label: "PAPER", dotColor: "#1a1a1a" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md font-mono select-none transition-colors duration-300">
      <div className="grid-container">
        <div className="flex items-center justify-between h-16 gap-2">
          {/* Logo / Prompt */}
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-[var(--accent)] font-bold tracking-wider hover:opacity-90 transition-opacity"
            >
              <div className="w-8 h-8 border border-[var(--accent)] bg-[var(--accent-muted)] flex items-center justify-center hud-chamfer-top">
                <Terminal className="w-4 h-4 text-[var(--accent)]" />
              </div>
              <div className="flex flex-col">
                <span className="text-base font-extrabold tracking-tight text-phosphor-glow">
                  sudo update
                </span>
                <span className="text-[9px] text-[var(--text-dim)] tracking-widest font-normal uppercase">
                  COMMUNITY_INTEL_NET
                </span>
              </div>
            </Link>
          </div>

          {/* Category Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main Navigation">
            {CATEGORY_LINKS.map((link) => {
              const isActive =
                pathname === link.href ||
                pathname.startsWith(link.href + "/");
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-2.5 py-1.5 text-xs font-mono tracking-wider border transition-colors ${
                    isActive
                      ? "border-[var(--accent)] text-[var(--accent)] bg-[var(--accent-muted)]"
                      : "border-transparent text-[var(--text-dim)] hover:text-[var(--accent)] hover:border-[var(--border-bright)]"
                  }`}
                >
                  [{link.label}]
                </Link>
              );
            })}
          </nav>

          {/* HUD Utility Bar: Search, Theme, Menu */}
          <div className="flex items-center gap-2">
            {/* Quick Command Palette Button */}
            <button
              onClick={() => {
                const event = new KeyboardEvent("keydown", {
                  key: "k",
                  ctrlKey: true,
                });
                window.dispatchEvent(event);
              }}
              className="hidden sm:flex items-center gap-1 px-2 py-1 text-[11px] border border-[var(--border-bright)] bg-[var(--bg-card)] text-[var(--text-dim)] hover:text-[var(--accent)] hover:border-[var(--accent)] transition-colors cursor-pointer"
              title="Open Command Palette (Ctrl+K)"
            >
              <Search className="w-3 h-3" />
              <span>HUD</span>
              <kbd className="text-[9px] text-[var(--text-dim)] ml-0.5">^K</kbd>
            </button>

            {/* Theme Switcher */}
            <div className="flex items-center border border-[var(--border-subtle)] bg-[var(--bg-card)] p-0.5">
              {themes.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    soundEngine.playThemeSwitch();
                    setTheme(t.id);
                  }}
                  aria-label={`Switch to ${t.label} theme`}
                  className={`w-5 h-5 flex items-center justify-center transition-all cursor-pointer ${
                    theme === t.id
                      ? "bg-black/60 shadow-[0_0_8px_rgba(255,255,255,0.2)] border border-[var(--accent)]"
                      : "opacity-40 hover:opacity-80"
                  }`}
                  title={`${t.label} Phosphor CRT`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-none"
                    style={{ backgroundColor: t.dotColor }}
                  />
                </button>
              ))}
            </div>

            {/* Auth Controls */}
            {status === "loading" ? (
              <span className="text-xs text-[var(--text-dim)] animate-pulse">
                [ AUTH... ]
              </span>
            ) : session?.user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/profile"
                  className="hidden sm:flex flex-col text-right hover:opacity-85 transition-opacity"
                  title="Inspect Operator Dossier"
                >
                  <span className="text-xs text-[var(--text-main)]">
                    {session.user.name || session.user.email}
                  </span>
                  <span className="text-[9px] text-[var(--accent)] font-bold">
                    {session.user.isAdmin ? "[ROOT_ADMIN]" : "[OPERATOR]"}
                  </span>
                </Link>
                <button
                  onClick={() => signOut()}
                  className="px-2.5 py-1 text-xs border border-[var(--border-bright)] text-[var(--text-dim)] hover:text-[var(--color-danger)] hover:border-[var(--color-danger)] transition-colors flex items-center gap-1 cursor-pointer"
                  title="Disconnect session"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">[EXIT]</span>
                </button>
              </div>
            ) : (
              <Link
                href="/auth/signin"
                className="px-3 py-1.5 text-xs border border-[var(--accent)] text-[var(--accent)] bg-[var(--accent-muted)] hover:brightness-125 transition-all flex items-center gap-1.5 cursor-pointer shadow-[0_0_10px_rgba(0,255,102,0.15)]"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>[CONNECT]</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}