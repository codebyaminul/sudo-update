// Shape of Post.article for AI-written stories. Shared by the pipeline
// (which writes it) and the website (which renders it). Keep it framework-free.

export interface ArticleSource {
  n: number;
  title: string;
  url: string;
  outlet: string;
  region: string;
  publishedAt: string;
}

export interface ArticleBlock {
  type: "p" | "h2" | "quote";
  text: string;
  cites: number[];
}

export interface StoredArticle {
  version: 1;
  tier: "FULL" | "BRIEF";
  headline: string;
  dek: string;
  dateline?: string;
  keyPoints: { text: string; cites: number[] }[];
  body: ArticleBlock[];
  perspectives: { region: string; framing: string; cites: number[] }[];
  unknowns: string[];
  whatNext?: string;
  entities: { name: string; type: string }[];
  sources: ArticleSource[];
  timeline: { at: string; text: string }[];
  checks: {
    confidence: number;
    unverifiedNumbers: string[];
    removedQuotes: number;
    badCitations: number;
    singleSource: boolean;
    sensitive: boolean;
  };
  provider: string;
  model: string;
  generatedAt: string;
}

export function isStoredArticle(value: unknown): value is StoredArticle {
  return (
    !!value &&
    typeof value === "object" &&
    (value as { version?: unknown }).version === 1 &&
    Array.isArray((value as { sources?: unknown }).sources)
  );
}

export function readingMinutes(article: StoredArticle): number {
  const words = [...article.keyPoints.map((k) => k.text), ...article.body.map((b) => b.text)]
    .join(" ")
    .split(/\s+/).length;
  return Math.max(1, Math.round(words / 220));
}
