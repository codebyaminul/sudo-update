import React from "react";

/** Sudo Update mark: a terminal prompt (›) with a cursor block, in a rounded tile. */
export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--text-main)" />
      <path
        d="M9 11l5 5-5 5"
        fill="none"
        stroke="var(--bg-primary)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="16.5" y="19" width="7" height="2.6" rx="1.3" fill="#22c55e" className="animate-blink" />
    </svg>
  );
}

/** Mark + wordmark. "sudo" is set in mono like a command, "update" in the sans display face. */
export default function Logo() {
  return (
    <span className="group inline-flex items-center gap-2">
      <LogoMark className="h-7 w-7 transition-transform duration-300 group-hover:-rotate-6" />
      <span className="flex items-baseline gap-1 text-[17px] leading-none tracking-tight text-[var(--text-main)]">
        <span className="font-mono font-medium text-[var(--text-dim)]">sudo</span>
        <span className="font-bold">update</span>
      </span>
    </span>
  );
}
