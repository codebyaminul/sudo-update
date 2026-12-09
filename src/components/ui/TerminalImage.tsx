"use client";

import React, { useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";

interface TerminalImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  aspectRatio?: "video" | "square" | "wide";
  /** Load eagerly (above-the-fold images only). */
  priority?: boolean;
}

export default function TerminalImage({
  src,
  alt,
  className = "",
  aspectRatio = "video",
  priority = false,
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
        className={`flex w-full items-center justify-center bg-[var(--bg-surface)] p-4 ${aspectClass} ${className}`}
        aria-hidden="true"
      >
        <ImageOff className="h-6 w-6 text-[var(--border-bright)]" />
      </div>
    );
  }

  return (
    <div className={`relative w-full overflow-hidden bg-[var(--bg-surface)] ${aspectClass} ${className}`}>
      {isLoading && <div className="absolute inset-0 animate-pulse bg-[var(--accent-muted)]" />}
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        onError={() => setHasError(true)}
        onLoad={() => setIsLoading(false)}
        className="object-cover transition-opacity duration-300"
      />
    </div>
  );
}
