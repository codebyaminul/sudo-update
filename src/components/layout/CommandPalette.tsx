"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "@/components/layout/ThemeContext";
import {
  Compass,
  PlusCircle,
  Shield,
  Sun,
  Moon,
  X,
  Search,
  ArrowRight,
} from "lucide-react";

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSelectedIndex(0);
        setIsOpen((prev) => !prev);
      }
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const commands = [
    {
      id: "nav-feed",
      label: "Go to top stories",
      category: "Navigation",
      icon: Compass,
      action: () => router.push("/"),
    },
    {
      id: "nav-submit",
      label: "Submit a story",
      category: "Navigation",
      icon: PlusCircle,
      action: () => router.push("/submit"),
    },
    {
      id: "nav-admin",
      label: "Admin moderation",
      category: "Navigation",
      icon: Shield,
      action: () => router.push("/admin"),
    },
    {
      id: "nav-profile",
      label: "Your profile",
      category: "Navigation",
      icon: Compass,
      action: () => router.push("/profile"),
    },
    {
      id: "cat-tech",
      label: "Filter: Tech",
      category: "Filter",
      icon: Compass,
      action: () => router.push("/?category=TECH"),
    },
    {
      id: "cat-ai",
      label: "Filter: AI",
      category: "Filter",
      icon: Compass,
      action: () => router.push("/?category=AI"),
    },
    {
      id: "cat-esports",
      label: "Filter: Esports",
      category: "Filter",
      icon: Compass,
      action: () => router.push("/?category=ESPORTS"),
    },
    {
      id: "cat-cinema",
      label: "Filter: Cinema",
      category: "Filter",
      icon: Compass,
      action: () => router.push("/?category=CINEMA"),
    },
    {
      id: "theme-light",
      label: "Theme: Light",
      category: "Theme",
      icon: Sun,
      action: () => setTheme("light"),
    },
    {
      id: "theme-dark",
      label: "Theme: Dark",
      category: "Theme",
      icon: Moon,
      action: () => setTheme("dark"),
    },
  ];

  const filteredCommands = commands.filter((c) =>
    c.label.toLowerCase().includes(search.toLowerCase())
  );

  const executeCommand = (item: (typeof commands)[0]) => {
    item.action();
    setIsOpen(false);
    setSearch("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredCommands.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length);
    } else if (e.key === "Enter" && filteredCommands[selectedIndex]) {
      e.preventDefault();
      executeCommand(filteredCommands[selectedIndex]);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-20"
      onClick={() => setIsOpen(false)}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
          <span className="text-sm font-medium text-[var(--text-main)]">Quick actions</span>
          <button
            onClick={() => setIsOpen(false)}
            aria-label="Close"
            className="p-1 text-[var(--text-dim)] transition-colors hover:text-[var(--text-main)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--text-dim)]" />
          <input
            ref={inputRef}
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Type to search actions…"
            className="w-full bg-transparent text-sm text-[var(--text-main)] outline-none placeholder:text-[var(--text-dim)]"
          />
          <kbd className="rounded border border-[var(--border-bright)] px-1.5 py-0.5 text-[10px] text-[var(--text-dim)] select-none">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 divide-y divide-[var(--border-subtle)] overflow-y-auto p-1">
          {filteredCommands.length === 0 ? (
            <div className="p-6 text-center text-sm text-[var(--text-dim)]">
              No actions match “{search}”
            </div>
          ) : (
            filteredCommands.map((cmd, idx) => {
              const isSelected = idx === selectedIndex;
              const Icon = cmd.icon;
              return (
                <button
                  key={cmd.id}
                  onClick={() => executeCommand(cmd)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-sm transition-colors ${
                    isSelected
                      ? "rounded-lg bg-[var(--accent-muted)] text-[var(--text-main)]"
                      : "text-[var(--text-main)]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0 text-[var(--text-dim)]" />
                    <span>{cmd.label}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[var(--text-dim)]">
                    <span>{cmd.category}</span>
                    {isSelected && <ArrowRight className="h-3 w-3" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-4 py-2 text-xs text-[var(--text-dim)]">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>Esc Close</span>
          </div>
          <span>Theme: {theme === "dark" ? "Dark" : "Light"}</span>
        </div>
      </div>
    </div>
  );
}
