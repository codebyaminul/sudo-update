import { PrismaClient } from "@prisma/client";

/**
 * Accepts a connection string exactly as Neon/Supabase show it. For a pooled
 * (PgBouncer) address, adds the settings Prisma needs, so nobody has to edit
 * the string by hand.
 */
function databaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    const pooled = url.hostname.includes("-pooler") || url.port === "6543";
    if (pooled && !url.searchParams.has("pgbouncer")) url.searchParams.set("pgbouncer", "true");
    if (!url.searchParams.has("connect_timeout")) url.searchParams.set("connect_timeout", "15");
    return url.toString();
  } catch {
    return raw;
  }
}

export const db = new PrismaClient({ datasourceUrl: databaseUrl(), log: ["error"] });

const BOT_EMAIL = "newsroom@sudoupdate.bot";

/** The system user that authors every AI-written article. */
export async function getBotUserId(): Promise<string> {
  const bot = await db.user.upsert({
    where: { email: BOT_EMAIL },
    update: {},
    create: { email: BOT_EMAIL, name: "Sudo Update Desk" },
  });
  return bot.id;
}
