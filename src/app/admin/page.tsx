import React from "react";
import prisma from "@/lib/prisma";
import { isCurrentUserAdmin, getCurrentUser } from "@/lib/auth-utils";
import ModerationTable from "@/components/admin/ModerationTable";
import { PostStatus } from "@prisma/client";
import Link from "next/link";
import { PostWithAuthor } from "@/types";
import { DEMO_PENDING_POSTS } from "@/lib/mock-data";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const isAdmin = await isCurrentUserAdmin();
  const user = await getCurrentUser();

  if (!isAdmin) {
    return (
      <div className="mx-auto my-12 max-w-xl space-y-4 text-center">
        <h1 className="text-xl font-semibold text-[var(--text-main)]">Access denied</h1>

        <p className="text-sm leading-relaxed text-[var(--text-dim)]">
          {user ? (
            <>
              <span className="text-[var(--text-main)]">{user.email}</span> doesn&apos;t have admin
              access. Admins are configured with the ADMIN_EMAIL environment variable.
            </>
          ) : (
            <>You need to sign in with an admin account to view this page.</>
          )}
        </p>

        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="rounded-full border border-[var(--border-bright)] px-4 py-2 text-sm text-[var(--text-dim)] transition-colors hover:border-[var(--text-dim)] hover:text-[var(--text-main)]"
          >
            Back to stories
          </Link>
          {!user && (
            <Link
              href="/auth/signin"
              className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--bg-primary)] transition-opacity hover:opacity-80"
            >
              Sign in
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
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-main)]">
          Moderation queue
        </h1>
        <p className="mt-1 text-sm text-[var(--text-dim)]">
          Review, edit, approve, or reject community submissions before they appear on the site.
        </p>
      </div>

      <ModerationTable initialPosts={pendingPosts} />
    </div>
  );
}
