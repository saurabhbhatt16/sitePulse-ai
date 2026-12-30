import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { currentRevenue, projectedRevenue } from "../simulator/calculate.ts";
import type { AuditResult } from "../validation/audit-result";

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 48;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

const TITLE_SIZE = 16;
const SECTION_SIZE = 11;
const BODY_SIZE = 10;
const LINE_HEIGHT = 15;
const SECTION_GAP = 14;

const INK = rgb(0.035, 0.035, 0.039);
const ACCENT = rgb(0.016, 0.471, 0.329);
const HAIRLINE = rgb(0.894, 0.894, 0.906);

const NUMBER_FORMATTER = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

type Fonts = {
  regular: PDFFont;
  bold: PDFFont;
};

type Layout = {
  page: PDFPage;
  y: number;
};

function sanitizeForPdf(input: string): string {
  return input
    .replace(/₹/g, "INR")
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...")
    .replace(/[^\x20-\x7E]/g, "");
}

function formatInr(value: number): string {
  return `INR ${NUMBER_FORMATTER.format(
    Math.round((value + Number.EPSILON) * 100) / 100,
  )}`;
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    const words = paragraph.split(" ").filter(Boolean);
    if (!words.length) {
      lines.push("");
      continue;
    }
    let line = words[0];
    for (let index = 1; index < words.length; index += 1) {
      const candidate = `${line} ${words[index]}`;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        line = candidate;
      } else {
        lines.push(line);
        line = words[index];
      }
    }
    lines.push(line);
  }
  return lines;
}

function createLayout(doc: PDFDocument): Layout {
  return { page: doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]), y: PAGE_HEIGHT - MARGIN };
}

function ensureRoom(doc: PDFDocument, layout: Layout, height: number): void {
  if (layout.y - height < MARGIN) {
    layout.page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    layout.y = PAGE_HEIGHT - MARGIN;
  }
}

function writeLine(
  doc: PDFDocument,
  layout: Layout,
  text: string,
  font: PDFFont,
  size: number,
  color = INK,
  indent = 0,
): void {
  ensureRoom(doc, layout, LINE_HEIGHT);
  layout.page.drawText(text, {
    x: MARGIN + indent,
    y: layout.y - size,
    size,
    font,
    color,
  });
  layout.y -= LINE_HEIGHT;
}

function writeParagraph(
  doc: PDFDocument,
  layout: Layout,
  text: string,
  font: PDFFont,
  size: number,
  color = INK,
  indent = 0,
): void {
  const lines = wrapText(text, font, size, CONTENT_WIDTH - indent);
  for (const line of lines) {
    writeLine(doc, layout, line, font, size, color, indent);
  }
}

function writeSection(
  doc: PDFDocument,
  layout: Layout,
  title: string,
  fonts: Fonts,
  lines: string[],
): void {
  layout.y -= SECTION_GAP;
  writeLine(doc, layout, title, fonts.bold, SECTION_SIZE, ACCENT);
  for (const line of lines) {
    writeParagraph(doc, layout, line, fonts.regular, BODY_SIZE, INK);
  }
}

export async function formatPdf(result: AuditResult): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { regular, bold };
  const layout = createLayout(doc);

  writeLine(doc, layout, "SITEPULSE AI AUDIT REPORT", bold, TITLE_SIZE, INK);
  layout.y -= 4;
  ensureRoom(doc, layout, 4);
  layout.page.drawLine({
    start: { x: MARGIN, y: layout.y },
    end: { x: PAGE_WIDTH - MARGIN, y: layout.y },
    thickness: 1,
    color: HAIRLINE,
  });
  layout.y -= 4;

  const scores = [
    ["Overall", result.overall],
    ["SEO", result.seo],
    ["Mobile", result.mobile],
    ["Conversion", result.conversion],
  ] as const;

  writeSection(
    doc,
    layout,
    sanitizeForPdf("Scores"),
    fonts,
    scores.map(([label, value]) => sanitizeForPdf(`${label}: ${value}/100`)),
  );

  const issues = result.issues.length
    ? result.issues.map(
        (issue) =>
          sanitizeForPdf(`- [${issue.severity}] ${issue.title}`) +
          "\n" +
          sanitizeForPdf(issue.detail),
      )
    : [sanitizeForPdf("- None detected")];

  writeSection(doc, layout, sanitizeForPdf("Detected issues"), fonts, issues);

  const recommendations = result.recommendations.map(
    (recommendation, index) =>
      sanitizeForPdf(`${index + 1}. ${recommendation.title}`) +
      "\n" +
      sanitizeForPdf(`Estimated lift: ${recommendation.estimatedLiftPct}%`) +
      "\n" +
      sanitizeForPdf(recommendation.detail),
  );

  writeSection(doc, layout, sanitizeForPdf("Prioritized fixes"), fonts, recommendations);

  const { monthlyVisitors, conversionRatePct, averageCustomerValue } = result.simulatorDefaults;
  const current = currentRevenue(result.simulatorDefaults);
  const projected = projectedRevenue(result.simulatorDefaults, result.recommendations);
  const totalLiftPct = result.recommendations.reduce(
    (sum, recommendation) => sum + recommendation.estimatedLiftPct,
    0,
  );

  writeSection(doc, layout, sanitizeForPdf("Simulator defaults"), fonts, [
    sanitizeForPdf(`Monthly visitors: ${NUMBER_FORMATTER.format(monthlyVisitors)}`),
    sanitizeForPdf(`Conversion rate: ${conversionRatePct}%`),
    `Average customer value: ${formatInr(averageCustomerValue)}`,
    sanitizeForPdf(`Total estimated lift: ${totalLiftPct}%`),
    `Estimated current monthly revenue: ${formatInr(current)}`,
    `Estimated projected monthly revenue (all fixes): ${formatInr(projected)}`,
  ]);

  writeSection(doc, layout, "Currency note", fonts, [
    "USD is an estimate only; all amounts shown are INR.",
  ]);

  return doc.save({ useObjectStreams: false });
}
