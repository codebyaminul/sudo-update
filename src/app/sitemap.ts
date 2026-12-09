import { SECTIONS } from "@/lib/sections";
import type { MetadataRoute } from "next";
import prisma from "@/lib/prisma";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "always", priority: 1 },
    { url: `${SITE_URL}/today`, changeFrequency: "hourly", priority: 0.9 },
    ...SECTIONS.map((sec) => ({ url: `${SITE_URL}/section/${sec.slug}`, changeFrequency: "hourly" as const, priority: 0.8 })),
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/status`, changeFrequency: "hourly", priority: 0.3 },
  ];
  try {
    const posts = await prisma.post.findMany({
      where: { status: "APPROVED" },
      orderBy: { updatedAt: "desc" },
      take: 5000,
      select: { id: true, updatedAt: true },
    });
    return [
      ...base,
      ...posts.map((p) => ({
        url: `${SITE_URL}/dispatch/${p.id}`,
        lastModified: p.updatedAt,
        changeFrequency: "daily" as const,
        priority: 0.7,
      })),
    ];
  } catch {
    return base;
  }
}
