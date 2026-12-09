import prisma from "@/lib/prisma";
import { SITE_URL, SITE_NAME } from "@/lib/site";

// Google News sitemap: only articles from the last 48 hours, as Google requires.
export const revalidate = 600;

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export async function GET() {
  let rows: { id: string; title: string; createdAt: Date }[] = [];
  try {
    rows = await prisma.post.findMany({
      where: { status: "APPROVED", createdAt: { gte: new Date(Date.now() - 48 * 3600_000) } },
      orderBy: { createdAt: "desc" },
      take: 1000,
      select: { id: true, title: true, createdAt: true },
    });
  } catch {
    // database unavailable: serve an empty sitemap
  }
  const urls = rows
    .map(
      (p) => `  <url>
    <loc>${SITE_URL}/dispatch/${p.id}</loc>
    <news:news>
      <news:publication><news:name>${esc(SITE_NAME)}</news:name><news:language>en</news:language></news:publication>
      <news:publication_date>${p.createdAt.toISOString()}</news:publication_date>
      <news:title>${esc(p.title)}</news:title>
    </news:news>
  </url>`
    )
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urls}
</urlset>`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8" } });
}
