"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Terminal, ImageOff } from "lucide-react";

interface TerminalImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  aspectRatio?: "video" | "square" | "wide";
}

export default function TerminalImage({
  src,
  alt,
  className = "",
  aspectRatio = "video",
}: TerminalImageProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const aspectClass =
    aspectRatio === "square"
      ? "aspect-square"
      : aspectRatio === "wide"
      ? "aspect-21/9"
      : "aspect-video";

  if (!src || hasError) {
    return (
      <div
        className={`w-full ${aspectClass} bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col items-center justify-center text-[var(--text-dim)] p-4 select-none ${className}`}
      >
        {src ? (
          <ImageOff className="w-8 h-8 text-[var(--color-danger)]/60 mb-2" />
        ) : (
          <Terminal className="w-8 h-8 text-[var(--accent)]/40 mb-2" />
        )}
        <span className="text-[11px] font-mono tracking-widest uppercase text-center text-[var(--text-dim)]">
          {src ? "[ PACKET_PAYLOAD: IMG_LOAD_ERROR ]" : "[ NO_GRAPHIC_ATTACHED ]"}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${aspectClass} bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden group ${className}`}
    >
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg-surface)] z-10">
          <span className="text-[11px] font-mono text-[var(--accent)]/70 animate-pulse">
            [ DECODING_BUFFER... ]
          </span>
        </div>
      )}
      <Image
        src={src}
        alt={alt}
        fill
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        unoptimized
        onError={() => setHasError(true)}
        onLoad={() => setIsLoading(false)}
        className="object-cover transition-opacity duration-300 filter group-hover:brightness-105"
      />
      <div className="absolute top-1 left-1 px-1.5 py-0.5 bg-black/80 border border-[var(--border-subtle)] text-[9px] font-mono text-[var(--accent)]/80 backdrop-blur-xs pointer-events-none">
        RAW_PAYLOAD
      </div>
    </div>
  );
}