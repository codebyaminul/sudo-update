"use client";

import { useState } from "react";
import { Share2, Link2, Check } from "lucide-react";

/** Share buttons for the networks our readers use most, plus the phone's own share sheet. */
export default function ShareBar({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const links = [
    { name: "WhatsApp", href: `https://wa.me/?text=${t}%20${u}`, mobile: true },
    { name: "Telegram", href: `https://t.me/share/url?url=${u}&text=${t}` },
    { name: "X", href: `https://x.com/intent/post?url=${u}&text=${t}` },
    { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { name: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { name: "Bluesky", href: `https://bsky.app/intent/compose?text=${t}%20${u}` },
  ];

  async function nativeShare() {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // user closed the share sheet
      }
    } else {
      await copy();
    }
  }

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const btn = "items-center gap-1 rounded-full border border-[var(--border-bright)] px-3 py-1.5 text-[var(--text-dim)] transition-colors hover:border-[var(--text-dim)] hover:text-[var(--text-main)]";
  return (
    <div className="flex flex-wrap items-center gap-2 font-sans text-xs" aria-label="Share this article">
      <button type="button" onClick={nativeShare} className={`${btn} inline-flex sm:hidden`}>
        <Share2 className="w-3.5 h-3.5" /> Share
      </button>
      {links.map((l) => (
        <a key={l.name} href={l.href} target="_blank" rel="noopener noreferrer" className={`${btn} ${"mobile" in l ? "inline-flex" : "hidden sm:inline-flex"}`}>
          {l.name}
        </a>
      ))}
      <button type="button" onClick={copy} className={`${btn} inline-flex`}>
        {copied ? <Check className="w-3.5 h-3.5 text-[var(--accent)]" /> : <Link2 className="w-3.5 h-3.5" />}
        {copied ? "Copied" : "Copy link"}
      </button>
    </div>
  );
}