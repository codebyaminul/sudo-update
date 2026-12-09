import { PrismaClient } from "@prisma/client";

export const db = new PrismaClient({ log: ["error"] });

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
