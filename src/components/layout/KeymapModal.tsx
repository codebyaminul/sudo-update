"use client";

import React, { useState, useEffect } from "react";
import { X, Keyboard } from "lucide-react";

export default function KeymapModal() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) {
        return;
      }

      if (e.key === "?" || (e.shiftKey && e.key === "/")) {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const keybindings = [
    { key: "j / ↓", desc: "Next story" },
    { key: "k / ↑", desc: "Previous story" },
    { key: "Enter", desc: "Open focused story" },
    { key: "b", desc: "Boost focused story" },
    { key: "o", desc: "Open source in a new tab" },
    { key: "/", desc: "Jump to search" },
    { key: "c", desc: "Submit a story" },
    { key: "Ctrl + K", desc: "Quick actions" },
    { key: "?", desc: "Toggle this shortcut list" },
    { key: "Esc", desc: "Close" },
  ];

  return (
    <>
      <div className="fixed right-4 bottom-4 z-30 hidden md:block">
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-1.5 rounded-full border border-[var(--border-bright)] bg-[var(--bg-card)]/90 px-3 py-1.5 text-xs text-[var(--text-dim)] shadow-sm backdrop-blur transition-colors hover:text-[var(--text-main)]"
          title="Keyboard shortcuts (?)"
        >
          <Keyboard className="h-3.5 w-3.5" />
          <span>Shortcuts</span>
        </button>
      </div>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
              <span className="text-sm font-medium text-[var(--text-main)]">Keyboard shortcuts</span>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 text-[var(--text-dim)] transition-colors hover:text-[var(--text-main)]"
                aria-label="Close shortcuts"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[70vh] space-y-2 overflow-y-auto p-4">
              <p className="border-b border-[var(--border-subtle)] pb-2 text-sm text-[var(--text-dim)]">
                You can browse the feed entirely from the keyboard:
              </p>

              <div className="divide-y divide-[var(--border-subtle)]">
                {keybindings.map((item) => (
                  <div key={item.key} className="flex items-center justify-between py-2 text-sm">
                    <span className="text-[var(--text-dim)]">{item.desc}</span>
                    <kbd className="ml-3 shrink-0 rounded-md border border-[var(--border-bright)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs text-[var(--text-main)]">
                      {item.key}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-4 py-2.5 text-xs text-[var(--text-dim)]">
              <span>Press ? anytime to toggle</span>
              <span>Esc to close</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
