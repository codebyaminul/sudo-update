import fs from "node:fs";
import path from "node:path";
import type { SourceKind } from "@prisma/client";
import { db } from "../lib/db";
import { config } from "../lib/config";
import { mapLimit } from "../lib/http";
import { canonicalizeUrl, tokenize } from "../lib/text";
import { fetchSource } from "../sources";

interface SourceSeed {
  name: string;
  url: string;
  kind?: SourceKind;
  region: string;
  country?: string;
  language?: string;
  category?: string;
  reliability?: number;
}

/** Upsert data/sources.json into the Source table (keeps fail counters). */
export async function syncSources(): Promise<number> {
  const file = path.join(process.cwd(), "data", "sources.json");
  const { sources } = JSON.parse(fs.readFileSync(file, "utf8")) as { sources: SourceSeed[] };
  for (const s of sources) {
    const data = {
      name: s.name,
      kind: s.kind ?? "RSS",
      region: s.region,
      country: s.country ?? null,
      language: s.language ?? "en",
      category: s.category ?? null,
      reliability: s.reliability ?? 60,
    };
    await db.source.upsert({ where: { url: s.url }, update: data, create: { url: s.url, ...data } });
  }
  // Sources deleted from the file stop being fetched (kept in the table for their history).
  await db.source.updateMany({ where: { url: { notIn: sources.map((s) => s.url) } }, data: { enabled: false } });
  return sources.length;
}

export async function ingest() {
  const sources = await db.source.findMany({ where: { enabled: true } });
  const cutoff = Date.now() - config.maxItemAgeHours * 3600_000;
  let fetched = 0;
  let inserted = 0;
  let failed = 0;

  // GDELT asks for at most one request every 5 seconds, so those run
  // one after another while all other sources run in parallel.
  const gdelt = sources.filter((s) => s.kind === "GDELT");
  const others = sources.filter((s) => s.kind !== "GDELT");

  async function handle(source: (typeof sources)[number]) {
    try {
      const items = await fetchSource(source, { hnMinScore: config.hnMinScore });
      const fresh = items.filter((i) => i.publishedAt.getTime() >= cutoff && i.title.length > 8);
      fetched += fresh.length;
      const rows = fresh.map((i) => ({
        sourceId: source.id,
        url: canonicalizeUrl(i.url),
        title: i.title.slice(0, 400),
        snippet: i.snippet ?? null,
        publishedAt: i.publishedAt,
        language: i.language || "en",
        region: i.region || source.region,
        tokens: tokenize(`${i.title}`),
      }));
      if (rows.length) {
        const res = await db.rawItem.createMany({ data: rows, skipDuplicates: true });
        inserted += res.count;
      }
      await db.source.update({
        where: { id: source.id },
        data: { failCount: 0, lastError: null, lastFetchAt: new Date() },
      });
    } catch (err) {
      failed++;
      const message = err instanceof Error ? err.message : String(err);
      const updated = await db.source.update({
        where: { id: source.id },
        data: { failCount: { increment: 1 }, lastError: message.slice(0, 300), lastFetchAt: new Date() },
      });
      if (updated.failCount >= config.disableSourceAfterFailures) {
        await db.source.update({ where: { id: source.id }, data: { enabled: false } });
        console.warn(`  ✗ disabled ${source.name} after ${updated.failCount} failures (${message})`);
      } else {
        console.warn(`  ✗ ${source.name}: ${message}`);
      }
    }
  }

  await Promise.all([
    mapLimit(others, config.fetchConcurrency, handle),
    (async () => {
      for (const s of gdelt) {
        await handle(s);
        await new Promise((r) => setTimeout(r, 6000));
      }
    })(),
  ]);

  return { sources: sources.length, fetched, inserted, failed };
}
