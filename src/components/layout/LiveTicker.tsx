import React from "react";
import prisma from "@/lib/prisma";
import BroadcastTicker from "./BroadcastTicker";

// Server wrapper: feeds the ticker with the latest published stories.
// Falls back to the ticker's built-in demo items if the database is unavailable.
export default async function LiveTicker() {
  try {
    const posts = await prisma.post.findMany({
      where: { status: "APPROVED" },
      orderBy: { updatedAt: "desc" },
      take: 10,
      select: { id: true, title: true, category: true },
    });
    if (posts.length >= 3) {
      return <BroadcastTicker items={posts.map((p) => ({ id: p.id, title: p.title, category: p.category }))} />;
    }
  } catch {
    // ignore: demo items below
  }
  return <BroadcastTicker />;
}
