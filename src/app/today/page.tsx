import React from "react";
import Link from "next/link";
import prisma from "@/lib/prisma";
import CategoryBadge from "@/components/ui/CategoryBadge";
import { isStoredArticle } from "@/lib/article";
import { timeAgo, utcStamp } from "@/components/news/time";

export const revalidate = 300;

export const metadata = {
  title: "Today in 3 minutes // sudo update",
  description: "The day's most important world, AI and tech stories, each in three cited bullet points.",
};

async function load() {
  const posts = await prisma.post.findMany({
    where: { origin: "AI", status: "APPROVED", updatedAt: { gte: new Date(Date.now() - 24 * 3600_000) } },
    select: {
      id: true,
      title: true,
      category: true,
      sourceCount: true,
      regions: true,
      article: true,
      updatedAt: true,
      story: { select: { score: true } },
    },
    take: 100,
  });
  return posts.sort((a, b) => (b.story?.score ?? 0) - (a.story?.score ?? 0)).slice(0, 10);
}

export default async function TodayPage() {
  let posts: Awaited<ReturnType<typeof load>> = [];
  try {
    posts = await load();
  } catch {
    // database unavailable
  }
  const now = new Date();

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <header className="space-y-2">
        <p className="font-mono text-xs text-[var(--accent)]">$ cat today.md</p>
        <h1 className="reading !text-3xl font-extrabold text-[var(--text-main)]">Today in 3 minutes</h1>
        <p className="reading !text-base text-[var(--text-dim)]">
          The {posts.length || "top"} most important stories of the last 24 hours, ranked by how widely they are covered
          around the world. Updated {utcStamp(now)}.
        </p>
      </header>

      {posts.length === 0 && (
        <p className="font-mono text-sm text-[var(--text-dim)]">No stories yet today. The newsroom publishes every 30 minutes.</p>
      )}

      <ol className="space-y-6">
        {posts.map((p, i) => {
          const points = isStoredArticle(p.article) ? p.article.keyPoints.slice(0, 3) : [];
          return (
            <li key={p.id} className="border-b border-[var(--border-subtle)] pb-6">
              <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--text-dim)] mb-1">
                <span className="text-[var(--accent)] text-base">{String(i + 1).padStart(2, "0")}</span>
                <CategoryBadge category={p.category} />
                <span>{p.sourceCount} sources · {timeAgo(p.updatedAt)}</span>
              </div>
              <Link href={`/dispatch/${p.id}`} className="reading !text-xl font-bold text-[var(--text-main)] hover:text-[var(--accent)] block">
                {p.title}
              </Link>
              <ul className="reading !text-base mt-2 space-y-1">
                {points.map((k, j) => (
                  <li key={j} className="flex gap-2">
                    <span className="text-[var(--accent)]">▸</span>
                    {k.text}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
    </div>
  );
}