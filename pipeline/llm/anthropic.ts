import Anthropic from "@anthropic-ai/sdk";

// Optional, PAID provider. Only used when ANTHROPIC_API_KEY is set.
// The free providers are tried first (see LLM_ORDER in provider.ts).
export const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";

let client: Anthropic | null = null;

export async function anthropicComplete(system: string, user: string, maxTokens: number) {
  client ??= new Anthropic(); // reads ANTHROPIC_API_KEY from the environment
  const response = await client.beta.messages.create({
    model: ANTHROPIC_MODEL,
    max_tokens: maxTokens,
    betas: ["server-side-fallback-2026-07-01"],
    // Server-side refusal fallback (routes by refusal category).
    fallbacks: "default",
    system,
    messages: [{ role: "user", content: user }],
  } as Anthropic.Beta.MessageCreateParamsNonStreaming);

  if (response.stop_reason === "refusal") {
    throw new Error("Claude declined this request (refusal)");
  }
  const text = response.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  return { text, model: response.model };
}

export function isAnthropicRateLimit(err: unknown): boolean {
  return err instanceof Anthropic.RateLimitError;
}
