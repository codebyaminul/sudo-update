"use client";

import React, { useState, useEffect } from "react";
import { Terminal, X, Keyboard } from "lucide-react";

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
    { key: "j / ↓", desc: "Focus next dispatch packet in feed" },
    { key: "k / ↑", desc: "Focus previous dispatch packet in feed" },
    { key: "Enter", desc: "Inspect focused dispatch debrief & notes" },
    { key: "b", desc: "Signal boost currently focused dispatch" },
    { key: "o", desc: "Open raw source in new browser tab" },
    { key: "/", desc: "Jump to terminal grep search bar" },
    { key: "c", desc: "Navigate to transmit intel portal (/submit)" },
    { key: "Ctrl + K", desc: "Open system HUD command palette" },
    { key: "?", desc: "Toggle this terminal keybindings cheat sheet" },
    { key: "Esc", desc: "Close open modal or cancel active focus" },
  ];

  return (
    <>
      <div className="fixed bottom-4 right-4 z-30 select-none">
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono border border-[var(--border-bright)] bg-[var(--bg-card)]/90 hover:border-[var(--accent)] hover:text-[var(--accent)] text-[var(--text-dim)] backdrop-blur-md shadow-lg transition-all cursor-pointer"
          title="Terminal Keybindings Cheat Sheet (?)"
        >
          <Keyboard className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span>[ ? KEYMAP ]</span>
        </button>
      </div>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm font-mono select-none"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-[var(--bg-card)] border border-[var(--accent)] shadow-[0_0_35px_rgba(0,255,102,0.2)] hud-chamfer"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--accent)]">
                <Terminal className="w-4 h-4" />
                <span>TERMINAL_KEYMAP // CHEAT_SHEET</span>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-[var(--text-dim)] hover:text-[var(--color-danger)] transition-colors p-1"
                aria-label="Close keymap cheat sheet"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-2 max-h-[70vh] overflow-y-auto">
              <div className="text-[11px] text-[var(--text-dim)] pb-2 border-b border-[var(--border-subtle)]">
                Operators can navigate the intelligence feed entirely via keyboard:
              </div>

              <div className="divide-y divide-[var(--border-subtle)]">
                {keybindings.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between py-2 text-xs"
                  >
                    <span className="text-[var(--text-dim)]">{item.desc}</span>
                    <kbd className="px-2 py-0.5 bg-[var(--bg-surface)] border border-[var(--border-bright)] text-[var(--accent)] text-[11px] font-bold rounded-none shrink-0 ml-3">
                      {item.key}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-4 py-2.5 bg-[var(--bg-primary)] border-t border-[var(--border-subtle)] flex items-center justify-between text-[10px] text-[var(--text-dim)]">
              <span>HINT: PRESS '?' ANYTIME TO TOGGLE</span>
              <span className="text-[var(--accent)]">[ESC TO DISMISS]</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}