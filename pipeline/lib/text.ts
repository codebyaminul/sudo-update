// Text utilities: URL canonicalization, tokenizing for clustering, cleanup.

const TRACKING_PARAMS = /^(utm_|fbclid|gclid|mc_|ref$|ref_|cmpid|ito|at_|smid|taid|ocid|guccounter|_ga)/i;

export function canonicalizeUrl(raw: string): string {
  try {
    const u = new URL(raw.trim());
    u.hash = "";
    u.hostname = u.hostname.toLowerCase().replace(/^www\./, "").replace(/^amp\./, "");
    for (const key of [...u.searchParams.keys()]) {
      if (TRACKING_PARAMS.test(key)) u.searchParams.delete(key);
    }
    u.pathname = u.pathname.replace(/\/amp\/?$/, "/").replace(/\/+$/, "") || "/";
    u.protocol = "https:";
    return u.toString();
  } catch {
    return raw.trim();
  }
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function stripHtml(html: string): string {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();
}

export function decodeEntities(s: string): string {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;|&#8217;|&rsquo;/g, "'")
    .replace(/&#8216;|&lsquo;/g, "'")
    .replace(/&#8220;|&#8221;|&ldquo;|&rdquo;/g, '"')
    .replace(/&#8211;|&ndash;/g, "–")
    .replace(/&#8212;|&mdash;/g, "—")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

export function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const lastStop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  return (lastStop > max * 0.6 ? cut.slice(0, lastStop + 1) : cut) + " …";
}

const STOPWORDS = new Set(
  `a an the and or but if of to in on at by for with from as into over under about after before
  between through during without within than then so such is are was were be been being am do does did
  has have had having will would shall should can could may might must this that these those it its it's
  he she they them his her their our we you your i me my mine who whom whose which what when where why how
  not no nor too very just also only even more most less least many much some any each every all both few
  other another same new says said say saying told tells report reports reported according amid against
  up down out off again further once here there now today yesterday tomorrow week year years day days
  first last next latest live update updates breaking news video watch photos analysis opinion explainer
  get gets got make makes made take takes took set sets one two three four five six seven eight nine ten
  vs via per inc ltd co us`.split(/\s+/)
);

/** Normalized content tokens used for story clustering. */
export function tokenize(text: string): string[] {
  const words = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[''`]s\b/g, "")
    .split(/[^a-z0-9\u0080-￿]+/)
    .filter(Boolean);
  const out = new Set<string>();
  for (let w of words) {
    if (STOPWORDS.has(w)) continue;
    if (w.length < 3 && w !== "ai" && w !== "un" && w !== "eu" && !/^\d+$/.test(w)) continue;
    if (/^\d{1,2}$/.test(w)) continue; // tiny numbers are noise
    if (w.length > 4 && w.endsWith("ies")) w = w.slice(0, -3) + "y";
    else if (w.length > 4 && w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
    out.add(w);
  }
  return [...out];
}

export function slugify(s: string, suffix?: string): string {
  const base = s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/, "");
  return suffix ? `${base}-${suffix}` : base;
}

/** Collapse whitespace and unify quote characters, for substring checks. */
export function normalizeForMatch(s: string): string {
  return s
    .toLowerCase()
    .replace(/[‘’‛′]/g, "'")
    .replace(/[“”‟″]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}
