import Parser from "rss-parser";
import type { Source } from "@prisma/client";
import { fetchJson, fetchText, mapLimit } from "../lib/http";
import { stripHtml, truncate } from "../lib/text";
import { regionForCountry } from "../lib/regions";

export interface FetchedItem {
  url: string;
  title: string;
  snippet?: string;
  publishedAt: Date;
  language: string;
  region: string;
}

const rss = new Parser({ timeout: 15000 });

function validDate(d: unknown, fallback = new Date()): Date {
  const date = d ? new Date(String(d)) : fallback;
  if (Number.isNaN(date.getTime())) return fallback;
  // Feeds sometimes have future dates (timezone bugs); clamp to now.
  return date.getTime() > Date.now() + 3600_000 ? new Date() : date;
}

async function fetchRss(source: Source): Promise<FetchedItem[]> {
  const xml = await fetchText(source.url);
  const feed = await rss.parseString(xml);
  return (feed.items || [])
    .filter((it) => it.link && it.title)
    .map((it) => {
      const raw = (it.contentSnippet || it.summary || it.content || "") as string;
      return {
        url: String(it.link),
        title: stripHtml(String(it.title)),
        snippet: raw ? truncate(stripHtml(raw), 600) : undefined,
        publishedAt: validDate(it.isoDate || it.pubDate),
        language: source.language,
        region: source.region,
      };
    });
}

interface GdeltResponse {
  articles?: { url: string; title: string; seendate: string; language?: string; sourcecountry?: string }[];
}

async function fetchGdelt(source: Source): Promise<FetchedItem[]> {
  const text = await fetchText(source.url, { timeoutMs: 25000 });
  let data: GdeltResponse;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`GDELT returned non-JSON: ${text.slice(0, 120)}`);
  }
  return (data.articles || []).map((a) => {
    const m = a.seendate?.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
    const date = m ? new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`) : new Date();
    return {
      url: a.url,
      title: a.title,
      publishedAt: validDate(date),
      language: (a.language || "English").toLowerCase().startsWith("english") ? "en" : (a.language || "").toLowerCase(),
      region: regionForCountry(a.sourcecountry),
    };
  });
}

interface HnItem {
  id: number;
  title?: string;
  url?: string;
  score?: number;
  time?: number;
  type?: string;
}

async function fetchHackerNews(source: Source, minScore: number): Promise<FetchedItem[]> {
  const ids = (await fetchJson<number[]>(source.url)).slice(0, 40);
  const items = await mapLimit(ids, 10, (id) =>
    fetchJson<HnItem>(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, 10000)
  );
  return items
    .filter((it): it is HnItem => !(it instanceof Error) && !!it && !!it.url && !!it.title)
    .filter((it) => (it.score ?? 0) >= minScore && it.type === "story")
    .map((it) => ({
      url: it.url!,
      title: it.title!,
      snippet: `Trending on Hacker News with ${it.score} points.`,
      publishedAt: validDate(it.time ? it.time * 1000 : undefined),
      language: "en",
      region: "Global",
    }));
}

export async function fetchSource(source: Source, opts: { hnMinScore: number }): Promise<FetchedItem[]> {
  switch (source.kind) {
    case "GDELT":
      return fetchGdelt(source);
    case "HN":
      return fetchHackerNews(source, opts.hnMinScore);
    case "ARXIV":
    case "RSS":
    default:
      return fetchRss(source);
  }
}
