import React from "react";
import { cn } from "@/lib/utils";

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  promptPrefix?: string;
  error?: string;
  options: { value: string; label: string }[];
}

export default function Select({
  promptPrefix,
  error,
  options,
  className,
  ...props
}: SelectProps) {
  return (
    <div className="w-full">
      <select
        className={cn(
          "min-h-[44px] w-full cursor-pointer rounded-xl border bg-transparent px-3 py-2 text-sm text-[var(--text-main)] outline-none transition-colors focus:border-[var(--text-dim)]",
          error ? "border-[var(--color-danger)]" : "border-[var(--border-bright)]",
          className
        )}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-xs text-[var(--color-danger)]">{error}</p>}
    </div>
  );
}
