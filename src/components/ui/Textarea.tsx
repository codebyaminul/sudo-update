import React from "react";
import { cn } from "@/lib/utils";

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  promptPrefix?: string;
  error?: string;
}

export default function Textarea({
  promptPrefix,
  error,
  className,
  ...props
}: TextareaProps) {
  return (
    <div className="w-full">
      <textarea
        className={cn(
          "min-h-[120px] w-full resize-y rounded-xl border bg-transparent p-3 text-sm text-[var(--text-main)] outline-none transition-colors placeholder:text-[var(--text-dim)] focus:border-[var(--text-dim)]",
          error ? "border-[var(--color-danger)]" : "border-[var(--border-bright)]",
          className
        )}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-[var(--color-danger)]">{error}</p>}
    </div>
  );
}
