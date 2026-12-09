import React from "react";
import { cn } from "@/lib/utils";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  promptPrefix?: string;
  error?: string;
}

export default function Input({
  promptPrefix,
  error,
  className,
  ...props
}: InputProps) {
  return (
    <div className="w-full">
      <input
        className={cn(
          "min-h-[44px] w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm text-[var(--text-main)] outline-none transition-colors placeholder:text-[var(--text-dim)] focus:border-[var(--text-dim)]",
          error ? "border-[var(--color-danger)]" : "border-[var(--border-bright)]",
          className
        )}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-[var(--color-danger)]">{error}</p>}
    </div>
  );
}
