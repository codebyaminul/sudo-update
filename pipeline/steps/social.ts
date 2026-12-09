import { db } from "../lib/db";
import { config } from "../lib/config";

/**
 * Free distribution: posts the best new articles to a Telegram channel and/or
 * Bluesky. Each channel is skipped when its secrets are missing.
 *   Telegram: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID (e.g. @yourchannel)
 *   Bluesky:  BLUESKY_HANDLE (e.g. sudoupdate.bsky.social), BLUESKY_APP_PASSWORD
 */

const MAX_PER_RUN = Number(process.env.SOCIAL_MAX_PER_RUN || 2);
const MIN_CONFIDENCE = Number(process.env.SOCIAL_MIN_CONFIDENCE || 85);

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function postTelegram(title: string, dek: string, url: string, sources: number) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return false;
  const text = `<b>${esc(title)}</b>\n\n${esc(dek)}\n\n📰 ${sources} sources · <a href="${url}">Read on Sudo Update</a>`;
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chat, text, parse_mode: "HTML" }),
  });
  if (!res.ok) throw new Error(`Telegram HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return true;
}

let bskySession: { accessJwt: string; did: string } | null = null;

async function postBluesky(title: string, dek: string, url: string) {
  const handle = process.env.BLUESKY_HANDLE;
  const password = process.env.BLUESKY_APP_PASSWORD;
  if (!handle || !password) return false;
  if (!bskySession) {
    const res = await fetch("https://bsky.social/xrpc/com.atproto.server.createSession", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ identifier: handle, password }),
    });
    if (!res.ok) throw new Error(`Bluesky login HTTP ${res.status}`);
    bskySession = (await res.json()) as { accessJwt: string; did: string };
  }
  const text = [...`${title}\n\n${dek}`].slice(0, 290).join("");
  const res = await fetch("https://bsky.social/xrpc/com.atproto.repo.createRecord", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${bskySession.accessJwt}` },
    body: JSON.stringify({
      repo: bskySession.did,
      collection: "app.bsky.feed.post",
      record: {
        $type: "app.bsky.feed.post",
        text,
        createdAt: new Date().toISOString(),
        langs: ["en"],
        embed: { $type: "app.bsky.embed.external", external: { uri: url, title, description: dek } },
      },
    }),
  });
  if (!res.ok) throw new Error(`Bluesky HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return true;
}

export async function social() {
  const enabled =
    (!!process.env.TELEGRAM_BOT_TOKEN && !!process.env.TELEGRAM_CHAT_ID) ||
    (!!process.env.BLUESKY_HANDLE && !!process.env.BLUESKY_APP_PASSWORD);
  if (!enabled || !config.siteUrl) return { skipped: true, posted: 0 };

  const posts = await db.post.findMany({
    where: {
      origin: "AI",
      status: "APPROVED",
      tier: "FULL",
      socialAt: null,
      confidence: { gte: MIN_CONFIDENCE },
      sourceCount: { gte: 3 },
      createdAt: { gte: new Date(Date.now() - 6 * 3600_000) },
    },
    include: { story: { select: { score: true } } },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  const best = posts.sort((a, b) => (b.story?.score ?? 0) - (a.story?.score ?? 0)).slice(0, MAX_PER_RUN);

  let posted = 0;
  for (const p of best) {
    const url = `${config.siteUrl}/dispatch/${p.id}`;
    const dek = p.dek ?? "";
    const results = await Promise.allSettled([postTelegram(p.title, dek, url, p.sourceCount), postBluesky(p.title, dek, url)]);
    for (const r of results) if (r.status === "rejected") console.warn(`  ⚠ social: ${r.reason}`);
    if (results.some((r) => r.status === "fulfilled" && r.value)) {
      posted++;
      console.log(`  ↗ shared: ${p.title}`);
    }
    // Mark as handled either way so a failing channel never causes repeat posts.
    await db.post.update({ where: { id: p.id }, data: { socialAt: new Date() } });
  }
  return { skipped: false, posted };
}
