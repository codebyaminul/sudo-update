import { Readability } from "@mozilla/readability";
import { parseHTML } from "linkedom";
import { fetchText } from "../lib/http";
import { truncate } from "../lib/text";

/**
 * Downloads an article page and returns its main text (used only as input
 * for the AI writer, never shown on the site). Returns "" on any failure so
 * the caller can fall back to the RSS snippet.
 */
export async function extractArticleText(url: string, maxChars: number): Promise<string> {
  try {
    const html = await fetchText(url, { timeoutMs: 12000, headers: { accept: "text/html" } });
    const { document } = parseHTML(html);
    const parsed = new Readability(document as unknown as Document).parse();
    const text = (parsed?.textContent || "").replace(/\s+/g, " ").trim();
    return text.length > 200 ? truncate(text, maxChars) : "";
  } catch {
    return "";
  }
}
