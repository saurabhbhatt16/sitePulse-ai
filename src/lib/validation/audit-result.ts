import { z } from "zod";

const scoreSchema = z.number().int().min(0).max(100);
const titleSchema = z.string().trim().min(1).max(120);
const detailSchema = z.string().trim().min(1).max(400);

const issueSchema = z
  .object({
    title: titleSchema,
    severity: z.enum(["high", "medium", "low"]),
    detail: z.string().trim().min(1).max(240),
  })
  .strict();

const recommendationSchema = z
  .object({
    title: titleSchema,
    detail: detailSchema,
    estimatedLiftPct: z.number().finite().min(0).max(100),
  })
  .strict();

const simulatorDefaultsSchema = z
  .object({
    monthlyVisitors: z.number().int().min(0),
    conversionRatePct: z.number().finite().min(0).max(100),
    averageCustomerValue: z.number().finite().min(0),
  })
  .strict();

export const auditResultSchema = z
  .object({
    overall: scoreSchema,
    seo: scoreSchema,
    mobile: scoreSchema,
    conversion: scoreSchema,
    issues: z.array(issueSchema).max(12),
    recommendations: z.array(recommendationSchema).length(3),
    simulatorDefaults: simulatorDefaultsSchema,
  })
  .strict()
  .refine(
    (result) =>
      new Set(result.recommendations.map((item) => item.title)).size ===
      result.recommendations.length,
    {
      path: ["recommendations"],
      message: "Recommendation titles must be unique",
    },
  );

export type AuditResult = z.infer<typeof auditResultSchema>;
