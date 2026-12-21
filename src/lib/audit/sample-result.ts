import type { AuditResult } from "../validation/audit-result";

export const sampleAuditResult: AuditResult = {
  overall: 62,
  seo: 58,
  mobile: 71,
  conversion: 54,
  issues: [
    {
      title: "Missing meta descriptions",
      severity: "medium",
      detail: "Four key pages have no meta description, so search snippets are generic.",
    },
    {
      title: "Multiple H1 headings",
      severity: "low",
      detail: "The homepage uses three H1 tags, which weakens topical focus.",
    },
    {
      title: "Images without alt text",
      severity: "high",
      detail: "12 of 31 images have no alt attribute, hurting accessibility and image search.",
    },
    {
      title: "Weak above-the-fold CTA",
      severity: "medium",
      detail: "The primary booking action appears below the fold on mobile screens.",
    },
  ],
  recommendations: [
    {
      title: "Rewrite page titles and meta descriptions",
      detail:
        "Give each priority page a unique, benefit-led title and a 150-character description with the city and service.",
      estimatedLiftPct: 8.5,
    },
    {
      title: "Add descriptive alt text to images",
      detail:
        "Describe the purpose of each meaningful image and leave decorative images with an empty alt attribute.",
      estimatedLiftPct: 5.5,
    },
    {
      title: "Move one primary CTA above the fold",
      detail:
        "Place a single high-contrast booking CTA in the mobile header area and repeat it after the hero copy.",
      estimatedLiftPct: 12,
    },
  ],
  simulatorDefaults: {
    monthlyVisitors: 8200,
    conversionRatePct: 1.8,
    averageCustomerValue: 2400,
  },
};
