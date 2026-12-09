import React from "react";
import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "warning" | "ghost";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
}

export default function Button({
  children,
  className,
  variant = "primary",
  size = "md",
  disabled,
  isLoading,
  ...props
}: ButtonProps) {
  const baseStyles =
    "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-opacity disabled:opacity-50 disabled:cursor-not-allowed select-none cursor-pointer";

  const sizeStyles = {
    sm: "px-3 py-1.5 text-xs min-h-[36px]",
    md: "px-4 py-2 text-sm min-h-[44px]",
    lg: "px-6 py-2.5 text-base min-h-[48px]",
  };

  const variantStyles = {
    primary:
      "bg-[var(--accent)] text-[var(--bg-primary)] hover:opacity-80",
    secondary:
      "border border-[var(--border-bright)] text-[var(--text-main)] hover:border-[var(--text-dim)]",
    danger:
      "border border-[var(--color-danger)] text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10",
    warning:
      "border border-[var(--status-developing)] text-[var(--status-developing)] hover:bg-[var(--status-developing)]/10",
    ghost:
      "text-[var(--text-dim)] hover:text-[var(--text-main)]",
  };

  return (
    <button
      className={cn(baseStyles, sizeStyles[size], variantStyles[variant], className)}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? <span className="animate-pulse">Working…</span> : children}
    </button>
  );
}
