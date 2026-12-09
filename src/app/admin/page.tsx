import React from "react";
import prisma from "@/lib/prisma";
import { isCurrentUserAdmin, getCurrentUser } from "@/lib/auth-utils";
import ModerationTable from "@/components/admin/ModerationTable";
import { PostStatus } from "@prisma/client";
import { ShieldAlert, Terminal } from "lucide-react";
import Link from "next/link";
import { PostWithAuthor } from "@/types";
import { DEMO_PENDING_POSTS } from "@/lib/mock-data";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const isAdmin = await isCurrentUserAdmin();
  const user = await getCurrentUser();

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto my-12 p-6 sm:p-8 border border-[var(--color-danger)] bg-[var(--bg-card)] font-mono text-center space-y-4">
        <div className="w-12 h-12 mx-auto border border-[var(--color-danger)] bg-[var(--color-danger)]/10 flex items-center justify-center text-[var(--color-danger)]">
          <ShieldAlert className="w-6 h-6" />
        </div>

        <h1 className="text-lg font-bold text-[var(--color-danger)] tracking-wide">
          [ 403_ACCESS_DENIED: ROOT_PRIVILEGES_REQUIRED ]
        </h1>

        <p className="text-xs text-[var(--text-dim)] leading-relaxed">
          {user ? (
            <>
              Operator identity <span className="text-[var(--text-main)]">@{user.email}</span> is not registered in the root authorization whitelist (`ADMIN_EMAIL`).
            </>
          ) : (
            <>Anonymous session detected. Root command & control requires active credentials.</>
          )}
        </p>

        <div className="pt-2 flex items-center justify-center gap-3">
          <Link
            href="/"
            className="px-3 py-1.5 border border-[var(--border-bright)] text-[var(--text-dim)] text-xs font-mono hover:text-[var(--text-main)] hover:border-[var(--text-dim)]"
          >
            [ RETURN TO DISPATCHES ]
          </Link>
          {!user && (
            <Link
              href="/auth/signin"
              className="px-3 py-1.5 border border-[var(--accent)] bg-[var(--accent-muted)] text-[var(--accent)] text-xs font-mono hover:bg-[var(--accent-muted)]/80 shadow-[0_0_8px_rgba(0,255,102,0.2)]"
            >
              [ AUTHENTICATE ]
            </Link>
          )}
        </div>
      </div>
    );
  }

  let pendingPosts: PostWithAuthor[] = [];
  try {
    const records = await prisma.post.findMany({
      where: {
        status: PostStatus.PENDING,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
    if (records.length > 0) {
      pendingPosts = records as PostWithAuthor[];
    }
  } catch (err) {
    // Database unreachable locally
  }

  if (pendingPosts.length === 0) {
    pendingPosts = DEMO_PENDING_POSTS;
  }

  return (
    <div className="space-y-6">
      <div className="border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-6 hud-chamfer-top">
        <div className="flex items-center gap-2 text-xs font-mono text-[var(--color-danger)] mb-2">
          <Terminal className="w-4 h-4" />
          <span>root@{user?.email}:~$ sudo moderate --queue=pending</span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold font-mono text-[var(--text-main)] tracking-tight">
              ROOT COMMAND & CONTROL // <span className="text-[var(--accent)]">TRIAGE BUFFER</span>
            </h1>
            <p className="text-xs font-mono text-[var(--text-dim)] mt-1">
              Review, edit, authorize, or reject incoming community dispatches before public mirroring.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 text-xs font-mono border border-[var(--color-danger)]/50 bg-[var(--color-danger)]/10 text-[var(--color-danger)]">
              [PRIVILEGE: ROOT_LEVEL]
            </span>
          </div>
        </div>
      </div>

      <ModerationTable initialPosts={pendingPosts} />
    </div>
  );
}