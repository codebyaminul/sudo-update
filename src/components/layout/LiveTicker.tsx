import React from "react";
import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import BroadcastTicker from "./BroadcastTicker";

// Cached for a minute: the ticker sits in the layout, so it would otherwise query on every page view.
const latestHeadlines = unstable_cache(
  async () => {
    try {
      return await prisma.post.findMany({
        where: { status: "APPROVED" },
        orderBy: { updatedAt: "desc" },
        take: 10,
        select: { id: true, title: true, category: true },
      });
    } catch {
      return []; // database unavailable: hide the ticker
    }
  },
  ["live-ticker"],
  { revalidate: 60, tags: ["posts"] } // "posts" is refreshed when a story is approved or boosted
);

/** Server wrapper: shows the ticker only when there are real stories. Never shows made-up headlines. */
export default async function LiveTicker() {
  const posts = await latestHeadlines();
  if (posts.length < 3) return null;
  return <BroadcastTicker items={posts} />;
}
