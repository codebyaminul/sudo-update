import React from "react";
import { cn } from "@/lib/utils";

interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  promptPrefix?: string;
  error?: string;
}

export default function Textarea({
  promptPrefix = "cat << EOF",
  error,
  className,
  ...props
}: TextareaProps) {
  return (
    <div className="w-full">
      <div
        className={cn(
          "w-full bg-[var(--bg-card)] border p-3 font-mono text-sm transition-colors focus-within:border-[var(--accent)] focus-within:shadow-[0_0_8px_rgba(0,255,102,0.2)]",
          error ? "border-[var(--color-danger)]" : "border-[var(--border-subtle)]"
        )}
      >
        {promptPrefix && (
          <div className="text-[var(--text-dim)] text-xs mb-2 select-none font-bold">
            {promptPrefix}
          </div>
        )}
        <textarea
          className={cn(
            "w-full bg-transparent text-[var(--text-main)] placeholder-[var(--text-dim)] outline-hidden font-mono text-sm resize-y min-h-[120px]",
            className
          )}
          {...props}
        />
        <div className="text-[var(--text-dim)] text-xs mt-1 select-none text-right font-bold">
          EOF
        </div>
      </div>
      {error && (
        <p className="mt-1 text-xs font-mono text-[var(--color-danger)] flex items-center gap-1">
          <span>[!]</span> {error}
        </p>
      )}
    </div>
  );
}