import React from "react";
import { PostStatus } from "@prisma/client";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: PostStatus;
  className?: string;
}

export default function StatusBadge({ status, className }: StatusBadgeProps) {
  const styles = {
    PENDING: "text-[var(--status-developing)]",
    APPROVED: "text-[var(--status-verified)]",
    REJECTED: "text-[var(--color-danger)]",
  };

  return (
    <span className={cn("inline-flex items-center text-xs font-medium select-none", styles[status], className)}>
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
}
