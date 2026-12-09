"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Radio, X, AlertTriangle } from "lucide-react";

interface TickerItem {
  id: string;
  category: string;
  title: string;
  status?: "BREAKING" | "DEVELOPING" | "VERIFIED" | "UNCONFIRMED";
}

interface BroadcastTickerProps {
  items?: TickerItem[];
}

const DEFAULT_ITEMS: TickerItem[] = [
  {
    id: "cmv2pm43o0002joizgulo4o12",
    category: "TECH",
    title: "Linux Kernel 6.14 Merges Real-Time PREEMPT_RT Mainline Support",
    status: "VERIFIED",
  },
  {
    id: "cmv2pm4jy0004joiz9afsfrwt",
    category: "AI",
    title: "DeepMind Open-Sources AlphaGeometry 2 Verification Weights",
    status: "DEVELOPING",
  },
  {
    id: "cmv2pm6cr000cjoizlowhxn28",
    category: "GLOBAL",
    title: "Subsea Quantum Key Distribution Cable Established Across English Channel",
    status: "BREAKING",
  },
  {
    id: "cmv2pm5050006joiz0nk4xkod",
    category: "ESPORTS",
    title: "VCT Champions Grand Finals Smashes Global Peak Concurrent Viewership",
    status: "VERIFIED",
  },
];

function statusStyle(status: TickerItem["status"]) {
  switch (status) {
    case "BREAKING":
      return "text-[var(--color-danger)] border-[var(--color-danger)]/60 bg-[var(--color-danger)]/10 animate-pulse";
    case "DEVELOPING":
      return "text-[var(--status-developing)] border-[var(--status-developing)]/40 bg-[var(--status-developing)]/10 animate-pulse";
    case "UNCONFIRMED":
      return "text-[var(--color-danger)] border-[var(--color-danger)]/50";
    case "VERIFIED":
    default:
      return "text-[var(--status-verified)] border-[var(--status-verified)]/40 bg-[var(--status-verified)]/10";
  }
}

export default function BroadcastTicker({ items = DEFAULT_ITEMS }: BroadcastTickerProps) {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible || items.length === 0) return null;

  return (
    <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] text-xs font-mono select-none overflow-hidden relative">
      <div className="flex items-center">
        {/* Static Prefix Tag */}
        <div className="flex items-center gap-2 px-3 py-1.5 bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] text-[var(--accent)] shrink-0 z-10 shadow-md">
          <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-ping" />
          <span className="font-extrabold tracking-wider text-[11px] hidden sm:inline">
            NETWORK_BROADCAST
          </span>
          <span className="font-extrabold tracking-wider text-[11px] sm:hidden">
            LIVE
          </span>
        </div>

        {/* Marquee Ticker Track */}
        <div className="flex-1 overflow-hidden relative whitespace-nowrap py-1.5 group">
          <div className="inline-block animate-marquee group-hover:[animation-play-state:paused] text-[11px]">
            {items.concat(items).map((item, idx) => (
              <span key={`${item.id}-${idx}`} className="inline-flex items-center mx-6">
                {item.status && (
                  <span
                    className={`px-1.5 py-0.5 text-[9px] font-bold border rounded-md mr-2 ${statusStyle(item.status)}`}
                  >
                    [{item.status}]
                  </span>
                )}
                <span className="text-[var(--text-dim)] font-bold mr-1.5">
                  [#{item.category}]
                </span>
                <Link
                  href={`/dispatch/${item.id}`}
                  className="text-[var(--text-main)] hover:text-[var(--accent)] transition-colors hover:underline"
                >
                  {item.title}
                </Link>
                <span className="text-[var(--text-dim)] mx-4 select-none">///</span>
              </span>
            ))}
          </div>
        </div>

        {/* Dismiss Button */}
        <button
          onClick={() => setIsVisible(false)}
          className="px-2 py-1.5 text-[var(--text-dim)] hover:text-[var(--color-danger)] transition-colors border-l border-[var(--border-subtle)] bg-[var(--bg-primary)] z-10 shrink-0 cursor-pointer"
          title="Dismiss Live Broadcast"
          aria-label="Dismiss Live Broadcast"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}