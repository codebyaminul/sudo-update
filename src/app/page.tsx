import React from "react";
import prisma from "@/lib/prisma";
import { PostCategory, PostStatus } from "@prisma/client";
import CategoryFilter from "@/components/feed/CategoryFilter";
import TerminalSearch from "@/components/feed/TerminalSearch";
import FeedGrid from "@/components/feed/FeedGrid";
import CurlBanner from "@/components/feed/CurlBanner";
import { PostWithAuthor } from "@/types";
import { DEMO_POSTS } from "@/lib/mock-data";
import { getCurrentUser } from "@/lib/auth-utils";
import Link from "next/link";
import NewsFront from "@/components/news/NewsFront";

export const revalidate = 60;

interface PageProps {
  searchParams: Promise<{ category?: string; sort?: string; q?: string }>;
}

async function getApprovedPosts(
  category?: string,
  sort?: string,
  query?: string,
  userId?: string
): Promise<{
  posts: PostWithAuthor[];
  isDemoFallback: boolean;
}> {
  try {
    const whereClause: any = {
      status: PostStatus.APPROVED,
    };

    if (category && Object.values(PostCategory).includes(category as PostCategory)) {
      whereClause.category = category as PostCategory;
    }

    if (query && query.trim()) {
      const q = query.trim();
      whereClause.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { content: { contains: q, mode: "insensitive" } },
        { sourceUrl: { contains: q, mode: "insensitive" } },
      ];
    }

    const orderByClause =
      sort === "top"
        ? [{ boosts: { _count: "desc" as const } }, { createdAt: "desc" as const }]
        : [{ createdAt: "desc" as const }];

    const rawPosts = await prisma.post.findMany({
      where: whereClause,
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
        _count: {
          select: {
            boosts: true,
            comments: true,
          },
        },
        boosts: userId
          ? {
              where: {
                userId,
              },
              select: {
                userId: true,
              },
            }
          : false,
      },
      orderBy: orderByClause,
      take: 60,
    });

    if (rawPosts.length > 0) {
      const posts: PostWithAuthor[] = rawPosts.map((p: any) => ({
        ...p,
        hasBoosted: Boolean(p.boosts && p.boosts.length > 0),
      }));
      return { posts, isDemoFallback: false };
    }
  } catch (err) {
    // Database fallback
  }

  // Offline / development demo fallback
  let filtered = DEMO_POSTS.map((p) => ({
    ...p,
    _count: {
      boosts: Math.floor(Math.random() * 25) + 3,
      comments: Math.floor(Math.random() * 8) + 1,
    },
    hasBoosted: false,
  }));

  if (category && Object.values(PostCategory).includes(category as PostCategory)) {
    filtered = filtered.filter((p) => p.category === (category as PostCategory));
  }

  if (query && query.trim()) {
    const qLower = query.trim().toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.title.toLowerCase().includes(qLower) ||
        p.content.toLowerCase().includes(qLower) ||
        p.sourceUrl.toLowerCase().includes(qLower)
    );
  }

  if (sort === "top") {
    filtered.sort((a, b) => (b._count?.boosts ?? 0) - (a._count?.boosts ?? 0));
  }

  return { posts: filtered, isDemoFallback: true };
}

export default async function HomePage({ searchParams }: PageProps) {
  const resolvedParams = await searchParams;
  const currentCategory = resolvedParams.category;
  const currentSort = resolvedParams.sort || "latest";
  const currentQuery = resolvedParams.q || "";

  const user = await getCurrentUser();
  const { posts, isDemoFallback } = await getApprovedPosts(
    currentCategory,
    currentSort,
    currentQuery,
    user?.id
  );

  return (
    <div className="space-y-6">
      {/* Autonomous newsroom front page (hidden while searching/filtering) */}
      {!currentQuery && !currentCategory && <NewsFront />}

      {/* Real Terminal Curl Command Bar */}
      <CurlBanner />

      {/* Terminal CLI Search Command Bar */}
      <TerminalSearch />

      {/* Search Query Active Pill */}
      {currentQuery && (
        <div className="flex items-center justify-between p-2.5 bg-[var(--bg-surface)] border border-[var(--accent)]/40 text-xs font-mono text-[var(--accent)]">
          <div className="flex items-center gap-2">
            <span className="text-[var(--text-dim)]">FILTER_REGEX:</span>
            <span className="text-[var(--text-main)] font-bold">"{currentQuery}"</span>
            <span className="text-[var(--text-dim)]">— MATCHED {posts.length} PACKET(S)</span>
          </div>
          <Link
            href="/"
            className="flex items-center gap-1 text-[var(--color-danger)] hover:underline"
          >
            <span>[RESET_FILTER]</span>
          </Link>
        </div>
      )}

      {/* Category Pills & Sort Switcher Filter */}
      <CategoryFilter />

      {/* Responsive Grid */}
      <FeedGrid posts={posts} />
    </div>
  );
}