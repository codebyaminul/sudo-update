import React from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Metadata } from "next";
import prisma from "@/lib/prisma";
import { PostStatus } from "@prisma/client";
import { DEMO_POSTS, DEMO_ENABLED } from "@/lib/mock-data";
import PostCard from "@/components/feed/PostCard";
import { formatDate, displayName } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";

interface OperatorPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: `Profile // sudo update`,
    description: `Stories and activity from this contributor.`,
  };
}

async function getOperatorDossier(id: string) {
  try {
    const operator = await prisma.user.findFirst({
      where: {
        // Look up by id or public name only: looking up by email would reveal who has an account.
        OR: [{ id }, { name: id }],
      },
      include: {
        posts: {
          where: { status: PostStatus.APPROVED },
          include: {
            author: {
              select: {
                id: true,
                name: true,
                image: true,
                isAdmin: true,
              },
            },
            _count: { select: { boosts: true, comments: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        _count: {
          select: {
            comments: true,
            boosts: true,
          },
        },
      },
    });

    if (operator) {
      let totalBoosts = 0;
      for (const p of operator.posts) {
        totalBoosts += p._count?.boosts ?? 0;
      }

      return {
        operator: {
          ...operator,
          totalBoosts,
        },
      };
    }
  } catch (err) {
    console.error("Error fetching operator dossier:", err);
  }

  // Demo profile only in local development; production shows "not found".
  if (!DEMO_ENABLED) return { operator: null };

  const matchingDemoPosts = DEMO_POSTS.filter(
    (p) => p.authorId === id || p.author?.name === id || id === "root" || id === "operator"
  );

  return {
    operator: {
      id: id || "usr_root_admin_001",
      name: id === "operator" ? "chief_operator" : "root_operator",
      email: id === "operator" ? "operator@sudoupdate.dev" : "root@sudoupdate.dev",
      image: "https://avatars.githubusercontent.com/u/9919?s=200&v=4",
      isAdmin: id !== "operator",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14),
      updatedAt: new Date(),
      posts: matchingDemoPosts.length > 0 ? matchingDemoPosts : DEMO_POSTS.slice(0, 4),
      totalBoosts: 84,
      _count: {
        comments: 16,
        boosts: 32,
      },
    },
  };
}

export default async function OperatorDossierPage({ params }: OperatorPageProps) {
  const { id } = await params;
  const { operator } = await getOperatorDossier(id);

  if (!operator) {
    notFound();
  }

  const profileName = displayName(operator, "contributor");
  const dispatchesCount = operator.posts.length;
  const totalBoosts = operator.totalBoosts;
  const commentsCount = operator._count.comments;
  const reputationScore = dispatchesCount * 10 + totalBoosts * 5 + commentsCount * 2;

  let roleLabel = "Contributor";
  if (operator.isAdmin) {
    roleLabel = "Editor";
  } else if (totalBoosts >= 50) {
    roleLabel = "Senior contributor";
  } else if (totalBoosts >= 15) {
    roleLabel = "Regular contributor";
  }

  const stats: [string, number][] = [
    ["Stories", dispatchesCount],
    ["Boosts received", totalBoosts],
    ["Comments", commentsCount],
    ["Reputation", reputationScore],
  ];

  return (
    <div className="space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-[var(--text-dim)] transition-colors hover:text-[var(--text-main)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>All stories</span>
      </Link>

      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[var(--accent-muted)] text-xl font-semibold text-[var(--text-main)]">
              {profileName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-main)]">
                  @{profileName}
                </h1>
                <span className="rounded-full bg-[var(--accent-muted)] px-2.5 py-0.5 text-xs text-[var(--text-dim)]">
                  {roleLabel}
                </span>
              </div>
              <div className="text-sm text-[var(--text-dim)]">
                Joined {formatDate(operator.createdAt)}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {stats.map(([label, value]) => (
            <div key={label}>
              <div className="text-sm text-[var(--text-dim)]">{label}</div>
              <div className="mt-0.5 text-2xl font-semibold text-[var(--text-main)]">{value}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="border-b border-[var(--border-subtle)] pb-3 text-base font-semibold text-[var(--text-main)]">
          Stories by @{profileName}
        </h2>

        {dispatchesCount === 0 ? (
          <p className="py-8 text-center text-sm text-[var(--text-dim)]">
            No stories published yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {operator.posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}