"use client";

import React, { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { ArrowBigUp } from "lucide-react";
import { soundEngine } from "@/lib/sound";

interface BoostButtonProps {
  postId: string;
  initialCount?: number;
  initialHasBoosted?: boolean;
}

export default function BoostButton({
  postId,
  initialCount = 0,
  initialHasBoosted = false,
}: BoostButtonProps) {
  const { data: session } = useSession();
  const router = useRouter();

  const [count, setCount] = useState(initialCount);
  const [hasBoosted, setHasBoosted] = useState(initialHasBoosted);
  const [isPending, setIsPending] = useState(false);

  const handleToggleBoost = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!session?.user) {
      router.push(`/auth/signin?callbackUrl=/`);
      return;
    }

    if (isPending) return;

    const previousState = hasBoosted;
    const previousCount = count;
    const nextState = !previousState;
    const nextCount = nextState ? previousCount + 1 : Math.max(0, previousCount - 1);

    if (nextState) {
      soundEngine.playBoostChirp();
    } else {
      soundEngine.playKeyClick();
    }

    setHasBoosted(nextState);
    setCount(nextCount);
    setIsPending(true);

    try {
      const res = await fetch(`/api/posts/${postId}/boost`, {
        method: "POST",
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setHasBoosted(previousState);
        setCount(previousCount);
      } else {
        setCount(data.totalBoosts);
        setHasBoosted(data.hasBoosted);
      }
    } catch {
      setHasBoosted(previousState);
      setCount(previousCount);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <button
      id={`boost-btn-${postId}`}
      onClick={handleToggleBoost}
      disabled={isPending}
      className={`inline-flex items-center gap-1 text-xs transition-colors select-none ${
        hasBoosted
          ? "font-medium text-[var(--text-main)]"
          : "text-[var(--text-dim)] hover:text-[var(--text-main)]"
      }`}
      title={hasBoosted ? "Remove boost" : "Boost this story"}
      aria-pressed={hasBoosted}
    >
      <ArrowBigUp
        className={`h-4 w-4 transition-transform ${
          hasBoosted ? "fill-[var(--text-main)] text-[var(--text-main)]" : "text-current"
        }`}
      />
      <span>{count}</span>
    </button>
  );
}