// Public base URL of the site, for sitemaps and structured data.
export const SITE_URL = (
  process.env.SITE_URL ||
  process.env.NEXTAUTH_URL ||
  "https://sudo-update.vercel.app"
).replace(/\/$/, "");

export const SITE_NAME = "Sudo Update";
