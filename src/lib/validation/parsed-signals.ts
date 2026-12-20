import { z } from "zod";

export const parsedHtmlSignalsSchema = z.object({
  title: z.string().max(120),
  metaDescription: z.string().max(240),
  hasViewport: z.boolean(),
  h1s: z.array(z.string().max(120)).max(5),
  images: z.object({
    total: z.number().int().nonnegative(),
    missingAlt: z.number().int().nonnegative(),
  }),
  ctaCandidates: z
    .array(
      z.object({
        text: z.string().max(80),
        kind: z.enum(["link", "button"]),
        href: z.string().max(200).optional(),
      }),
    )
    .max(8),
  hasCanonical: z.boolean(),
  hasLang: z.boolean(),
});

export type ParsedHtmlSignals = z.infer<typeof parsedHtmlSignalsSchema>;
