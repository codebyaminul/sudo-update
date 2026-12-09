import { normalizeForMatch } from "../lib/text";

/**
 * Deterministic fact checks that run on every AI output. They cost nothing
 * and catch the most common AI mistakes: invented numbers, invented quotes
 * and citations that point nowhere.
 */

const SENSITIVE = /\b(killed|dead|deaths?|died|casualt|wounded|massacre|war|airstrike|missile|shelling|bomb|terror|hostage|shooting|gunman|genocide|election|ballot|vote count|coup|vaccine|outbreak|epidemic|pandemic|cancer cure)\b/i;

export function looksSensitive(text: string): boolean {
  return SENSITIVE.test(text);
}

/** Numbers (with optional decimals/commas/%) that appear in a piece of text. */
function numbersIn(text: string): string[] {
  const found = text.match(/\d[\d,]*(?:\.\d+)?/g) ?? [];
  return found
    .map((n) => n.replace(/,/g, "").replace(/\.0+$/, ""))
    .filter((n) => Number(n) > 10); // 0–10 are often written as words in sources
}

export interface CheckResult {
  unverifiedNumbers: string[];
  removedQuotes: number;
  badCitations: number;
  confidence: number;
}

interface Checkable {
  keyPoints: { text: string; cites: number[] }[];
  body?: { type: string; text: string; cites: number[] }[];
}

/**
 * Mutates `article`: drops quote blocks that are not verbatim in any source
 * and strips citations that point to non-existent sources.
 */
export function verifyArticle(article: Checkable, sourceTexts: string[], sourceCount: number): CheckResult {
  const corpus = normalizeForMatch(sourceTexts.join(" \n "));
  const corpusNumbers = new Set(numbersIn(sourceTexts.join(" ")));
  const max = sourceTexts.length;

  let badCitations = 0;
  const fixCites = (cites: number[]) =>
    cites.filter((c) => {
      const ok = c >= 1 && c <= max;
      if (!ok) badCitations++;
      return ok;
    });

  for (const k of article.keyPoints) k.cites = fixCites(k.cites);

  let removedQuotes = 0;
  if (article.body) {
    article.body = article.body.filter((b) => {
      b.cites = fixCites(b.cites);
      if (b.type !== "quote") return true;
      // Compare the quoted words without the trailing attribution ("— Name").
      const spoken = b.text.split(/\s[—–-]\s/)[0].replace(/^["'“‘]|["'”’]$/g, "");
      const ok = spoken.length > 0 && corpus.includes(normalizeForMatch(spoken));
      if (!ok) removedQuotes++;
      return ok;
    });
    // Inline "quoted phrases" of 5+ words inside paragraphs must be verbatim too.
    for (const b of article.body) {
      if (b.type !== "p") continue;
      for (const m of b.text.matchAll(/["“]([^"”]{25,})["”]/g)) {
        if (!corpus.includes(normalizeForMatch(m[1]))) {
          b.text = b.text.replace(m[0], m[1]); // keep the paraphrase, drop the quote marks
          removedQuotes++;
        }
      }
    }
  }

  const written = [...article.keyPoints.map((k) => k.text), ...(article.body ?? []).map((b) => b.text)].join(" ");
  const unverifiedNumbers = [...new Set(numbersIn(written).filter((n) => !corpusNumbers.has(n)))];
  const uncitedParagraphs = (article.body ?? []).filter((b) => b.type === "p" && b.cites.length === 0).length;

  let confidence = 100;
  confidence -= unverifiedNumbers.length * 12;
  confidence -= removedQuotes * 8;
  confidence -= badCitations * 5;
  confidence -= uncitedParagraphs * 4;
  if (sourceCount < 2) confidence -= 30;
  else if (sourceCount < 3) confidence -= 10;

  return { unverifiedNumbers, removedQuotes, badCitations, confidence: Math.max(0, Math.min(100, confidence)) };
}
