// Offline stand-in for an AI provider (LLM_MOCK=1). It builds output only
// from the source text it is given, so the whole pipeline (including the
// fact checks and the website) can be tested without any API key.

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 30);
}

export function mockComplete(_system: string, user: string, tier: "full" | "brief") {
  if (tier === "brief") {
    const stories = user.split(/\n\n(?=STORY id=)/).filter((b) => b.startsWith("STORY id="));
    const briefs = stories.map((block) => {
      const id = block.match(/^STORY id=(\S+)/)![1];
      const lines = block.split("\n").slice(1).filter((l) => /^\s+\[\d+\]/.test(l));
      const first = lines[0]?.replace(/^\s+\[\d+\]\s+[^:]+:\s*/, "") ?? "Untitled story";
      const [title] = first.split(" — ");
      return {
        id,
        headline: title.slice(0, 90),
        dek: `Reported by ${lines.length} source${lines.length === 1 ? "" : "s"}.`,
        category: "WORLD",
        keyPoints: lines.slice(0, 3).map((l, i) => ({
          text: l.replace(/^\s+\[\d+\]\s+[^:]+:\s*/, "").split(" — ")[0],
          cites: [i + 1],
        })),
        sensitive: false,
      };
    });
    return { text: JSON.stringify({ briefs }), model: "mock-brief" };
  }

  const blocks = user.split(/\n\n(?=\[\d+\])/).filter((b) => /^\[\d+\]/.test(b));
  const sources = blocks.map((b) => ({
    n: Number(b.match(/^\[(\d+)\]/)![1]),
    title: b.match(/TITLE: (.*)/)?.[1] ?? "",
    text: b.match(/TEXT: ([\s\S]*)/)?.[1] ?? "",
  }));
  const body: { type: string; text: string; cites: number[] }[] = [];
  for (const s of sources) {
    for (const sentence of sentences(s.text).slice(0, 2)) body.push({ type: "p", text: sentence, cites: [s.n] });
  }
  body.splice(2, 0, { type: "h2", text: "Background", cites: [] });
  const article = {
    headline: sources[0]?.title.slice(0, 90) || "Untitled",
    dek: `A summary built from ${sources.length} sources.`,
    dateline: "",
    category: "WORLD",
    regions: [],
    keyPoints: sources.slice(0, 3).map((s) => ({ text: s.title, cites: [s.n] })),
    body: body.length >= 3 ? body : [...body, { type: "p", text: sources[0]?.title ?? "", cites: [1] }, { type: "p", text: sources[1]?.title ?? "", cites: [2] }],
    perspectives: [],
    unknowns: ["Mock mode: this article was assembled without an AI model."],
    whatNext: "",
    entities: [],
    sensitive: false,
  };
  return { text: JSON.stringify(article), model: "mock-full" };
}
