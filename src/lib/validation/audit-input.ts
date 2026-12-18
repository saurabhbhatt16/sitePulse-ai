import { z } from "zod";

export type AuditMode = "url" | "manual";

export type AuditFieldName =
  | "websiteUrl"
  | "businessName"
  | "niche"
  | "city"
  | "currentMonthlyCustomers";

export type FieldErrors = Record<string, string>;

const textSchema = (label: string) =>
  z
    .string()
    .trim()
    .min(2, `${label} must be at least 2 characters`)
    .max(120, `${label} must be 120 characters or fewer`);

const websiteUrlSchema = z
  .url({
    protocol: /^https?$/,
    error: "Enter a valid http:// or https:// URL",
  })
  .refine((value) => value.length <= 2048, {
    error: "URL must be 2048 characters or fewer",
  });

const currentMonthlyCustomersSchema = z.preprocess(
  (value) => {
    if (typeof value !== "string") return value;
    const trimmed = value.trim();
    return trimmed === "" ? undefined : trimmed;
  },
  z.coerce
    .number({ error: "Enter current monthly customers" })
    .int("Use a whole number")
    .min(0, "Cannot be negative")
    .max(1_000_000, "Use 1,000,000 or less"),
);

const urlModeSchema = z.object({
  mode: z.literal("url"),
  websiteUrl: websiteUrlSchema,
});

const manualModeSchema = z.object({
  mode: z.literal("manual"),
  businessName: textSchema("Business name"),
  niche: textSchema("Niche"),
  city: textSchema("City"),
  currentMonthlyCustomers: currentMonthlyCustomersSchema,
});

export const auditInputSchema = z.discriminatedUnion("mode", [
  urlModeSchema,
  manualModeSchema,
]);

export type AuditInput = z.infer<typeof auditInputSchema>;

export type UrlDraft = {
  mode: "url";
  websiteUrl: string;
};

export type ManualDraft = {
  mode: "manual";
  businessName: string;
  niche: string;
  city: string;
  currentMonthlyCustomers: string;
};

export type AuditDraft = UrlDraft | ManualDraft;

export const defaultUrlDraft: UrlDraft = {
  mode: "url",
  websiteUrl: "",
};

export const defaultManualDraft: ManualDraft = {
  mode: "manual",
  businessName: "",
  niche: "",
  city: "",
  currentMonthlyCustomers: "",
};

export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};

  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "form");
    if (!errors[field]) {
      errors[field] = issue.message;
    }
  }

  return errors;
}
