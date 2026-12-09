import type { z } from "zod";
import { anthropicComplete, ANTHROPIC_MODEL, isAnthropicRateLimit } from "./anthropic";
import { mockComplete } from "./mock";

/**
 * One function that writes JSON with whichever AI provider still has free
 * quota. Order is configurable: LLM_ORDER="groq,gemini,openrouter,anthropic".
 * A provider is skipped when its key is missing, and is benched for the rest
 * of the run after a rate-limit (HTTP 429) response.
 */

type Tier = "full" | "brief";

interface OpenAICompatible {
  name: string;
  keyEnv: string;
  baseUrl: string;
  model: (tier: Tier) => string;
}

const OPENAI_COMPATIBLE: Record<string, OpenAICompatible> = {
  groq: {
    name: "groq",
    keyEnv: "GROQ_API_KEY",
    baseUrl: "https://api.groq.com/openai/v1",
    model: (t) =>
      t === "full"
        ? process.env.GROQ_MODEL || "openai/gpt-oss-120b"
        : process.env.GROQ_BRIEF_MODEL || "openai/gpt-oss-20b",
  },
  gemini: {
    name: "gemini",
    keyEnv: "GEMINI_API_KEY",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: (t) =>
      t === "full"
        ? process.env.GEMINI_MODEL || "gemini-flash-lite-latest"
        : process.env.GEMINI_BRIEF_MODEL || "gemini-flash-lite-latest",
  },
  openrouter: {
    name: "openrouter",
    keyEnv: "OPENROUTER_API_KEY",
    baseUrl: "https://openrouter.ai/api/v1",
    model: () => process.env.OPENROUTER_MODEL || "meta-llama/llama-3.3-70b-instruct:free",
  },
};

class RateLimited extends Error {}

const benched = new Set<string>();
export const usage: Record<string, { calls: number; failures: number }> = {};

function order(): string[] {
  if (process.env.LLM_MOCK === "1") return ["mock"];
  return (process.env.LLM_ORDER || "groq,gemini,openrouter,anthropic")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function availableProviders(): string[] {
  return order().filter((p) => {
    if (p === "mock") return true;
    if (p === "anthropic") return !!process.env.ANTHROPIC_API_KEY;
    const cfg = OPENAI_COMPATIBLE[p];
    return !!cfg && !!process.env[cfg.keyEnv];
  });
}

export function hasQuotaLeft(): boolean {
  return availableProviders().some((p) => !benched.has(p));
}

async function callOpenAICompatible(cfg: OpenAICompatible, tier: Tier, system: string, user: string, maxTokens: number) {
  const model = cfg.model(tier);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120_000);
  try {
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${process.env[cfg.keyEnv]}`,
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });
    if (res.status === 429) throw new RateLimited(`${cfg.name} rate limited`);
    if (!res.ok) throw new Error(`${cfg.name} HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[]; model?: string };
    return { text: data.choices?.[0]?.message?.content ?? "", model: data.model || model };
  } finally {
    clearTimeout(timer);
  }
}

/** Pull the first JSON object out of a model reply (handles ``` fences and chatter). */
export function extractJson(text: string): unknown {
  const cleaned = text.replace(/```(?:json)?/gi, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(cleaned.slice(start, end + 1));
    throw new Error("No JSON object in model output");
  }
}

export async function generateJson<S extends z.ZodTypeAny>(
  schema: S,
  opts: { system: string; user: string; tier: Tier; maxTokens: number }
): Promise<{ data: z.infer<S>; model: string; provider: string }> {
  const errors: string[] = [];
  for (const provider of availableProviders()) {
    if (benched.has(provider)) continue;
    usage[provider] ??= { calls: 0, failures: 0 };
    usage[provider].calls++;
    try {
      let out: { text: string; model: string };
      if (provider === "mock") out = mockComplete(opts.system, opts.user, opts.tier);
      else if (provider === "anthropic") out = await anthropicComplete(opts.system, opts.user, Math.max(opts.maxTokens, 8000));
      else out = await callOpenAICompatible(OPENAI_COMPATIBLE[provider], opts.tier, opts.system, opts.user, opts.maxTokens);

      const parsed = schema.safeParse(extractJson(out.text));
      if (!parsed.success) throw new Error(`invalid JSON shape: ${parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
      return { data: parsed.data, model: provider === "anthropic" ? out.model || ANTHROPIC_MODEL : out.model, provider };
    } catch (err) {
      usage[provider].failures++;
      const rateLimited = err instanceof RateLimited || isAnthropicRateLimit(err);
      if (rateLimited) benched.add(provider);
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${provider}: ${msg}`);
      console.warn(`  ⚠ ${provider} failed${rateLimited ? " (benched for this run)" : ""}: ${msg.slice(0, 200)}`);
    }
  }
  throw new Error(`All AI providers failed → ${errors.join(" | ") || "no provider configured"}`);
}
