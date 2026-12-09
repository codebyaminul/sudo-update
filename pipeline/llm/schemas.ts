import { z } from "zod";

const cites = z.array(z.number().int().positive()).default([]);

export const CATEGORY_VALUES = [
  "AI",
  "TECH",
  "WORLD",
  "SCIENCE",
  "BUSINESS",
  "CLIMATE",
  "HEALTH",
  "CYBERSECURITY",
  "MARKETS",
] as const;

const category = z
  .string()
  .transform((s) => s.toUpperCase().replace(/[^A-Z]/g, ""))
  .pipe(z.enum(CATEGORY_VALUES).catch("WORLD"));

export const fullArticleSchema = z.object({
  headline: z.string().min(10).max(140),
  dek: z.string().min(10).max(260),
  dateline: z.string().max(40).optional().default(""),
  category,
  regions: z.array(z.string()).default([]),
  keyPoints: z.array(z.object({ text: z.string().min(5), cites })).min(2).max(5),
  body: z
    .array(
      z.object({
        type: z.enum(["p", "h2", "quote"]).catch("p"),
        text: z.string().min(1),
        cites,
      })
    )
    .min(3),
  perspectives: z.array(z.object({ region: z.string(), framing: z.string(), cites })).default([]),
  unknowns: z.array(z.string()).default([]),
  whatNext: z.string().optional().default(""),
  entities: z.array(z.object({ name: z.string(), type: z.string() })).default([]),
  sensitive: z.boolean().default(false),
});
export type FullArticle = z.infer<typeof fullArticleSchema>;

export const briefBatchSchema = z.object({
  briefs: z.array(
    z.object({
      id: z.string(),
      headline: z.string().min(10).max(140),
      dek: z.string().min(5).max(260),
      category,
      keyPoints: z.array(z.object({ text: z.string().min(5), cites })).min(1).max(4),
      sensitive: z.boolean().default(false),
    })
  ),
});
export type BriefBatch = z.infer<typeof briefBatchSchema>;
