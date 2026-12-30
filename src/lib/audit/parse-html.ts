import { load } from "cheerio";
import type { ParsedHtmlSignals } from "../validation/parsed-signals";

const TITLE_MAX = 120;
const META_MAX = 240;
const H1_MAX = 120;
const CTA_TEXT_MAX = 80;
const HREF_MAX = 200;
const MAX_H1S = 5;
const MAX_CTAS = 8;
const MAX_H2_COUNT = 200;
const MAX_LINK_COUNT = 500;

const CTA_SELECTOR =
  'a[href], button, [role="button"], input[type="submit"], input[type="button"]';
const ACTION_PATTERN =
  /\b(book|buy|call|contact|demo|download|get started|join|learn more|order|register|request|schedule|shop|sign ?up|start|subscribe|try)\b/i;

type CtaKind = "link" | "button";

type CtaCandidate = {
  text: string;
  kind: CtaKind;
  href?: string;
};

function normalize(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function truncate(value: string, max: number): string {
  const chars = Array.from(value);
  if (chars.length <= max) return value;
  return `${chars.slice(0, Math.max(0, max - 1)).join("")}…`;
}

function clean(value: string, max: number): string {
  return truncate(normalize(value), max);
}

function safeHref(href: string, finalUrl: string): string | undefined {
  try {
    const resolved = new URL(href, finalUrl);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
      return undefined;
    }
    return truncate(resolved.toString(), HREF_MAX);
  } catch {
    return undefined;
  }
}

export function parseHtml(html: string, finalUrl: string): ParsedHtmlSignals {
  const $ = load(html);
  const $text = load(html);
  $text("script, style, template").remove();

  const title = clean($("title").first().text(), TITLE_MAX);

  let metaDescription = "";
  let hasViewport = false;
  let hasOgTags = false;
  let hasTwitterCard = false;
  $("meta").each((_, element) => {
    const node = $(element);
    const name = normalize(node.attr("name") ?? "").toLowerCase();
    const property = normalize(node.attr("property") ?? "").toLowerCase();
    if (name === "description" && !metaDescription) {
      metaDescription = clean(node.attr("content") ?? "", META_MAX);
    }
    if (name === "viewport") hasViewport = true;
    if (property.startsWith("og:") || name.startsWith("og:")) hasOgTags = true;
    if (name.startsWith("twitter:")) hasTwitterCard = true;
  });

  const h1s: string[] = [];
  $text("h1").each((_, element) => {
    const text = clean($text(element).text(), H1_MAX);
    if (text && h1s.length < MAX_H1S) h1s.push(text);
  });

  let total = 0;
  let missingAlt = 0;
  $("img").each((_, element) => {
    total += 1;
    if ($(element).attr("alt") === undefined) missingAlt += 1;
  });

  const textNodes = $text(CTA_SELECTOR);
  const sourceNodes = $(CTA_SELECTOR);
  const seen = new Set<string>();
  const ctaCandidates: CtaCandidate[] = [];

  for (let index = 0; index < textNodes.length; index += 1) {
    const textNode = textNodes.eq(index);
    const sourceNode = sourceNodes.eq(index);
    let text = clean(textNode.text(), CTA_TEXT_MAX);

    if (!text && sourceNode.is("input")) {
      text = clean(sourceNode.attr("value") ?? "", CTA_TEXT_MAX);
    }
    if (!text || !ACTION_PATTERN.test(text)) continue;

    const kind: CtaKind = sourceNode.is("a") ? "link" : "button";
    const href =
      kind === "link" ? safeHref(sourceNode.attr("href") ?? "", finalUrl) : undefined;
    const key = JSON.stringify([kind, text, href ?? null]);

    if (seen.has(key)) continue;
    seen.add(key);
    ctaCandidates.push({ text, kind, ...(href ? { href } : {}) });
    if (ctaCandidates.length >= MAX_CTAS) break;
  }

  let hasCanonical = false;
  let hasSitemapLink = false;
  $("link").each((_, element) => {
    const rel = normalize($(element).attr("rel") ?? "").toLowerCase();
    const rels = rel.split(/\s+/);
    if (rels.includes("canonical")) hasCanonical = true;
    if (rels.includes("sitemap")) hasSitemapLink = true;
  });

  const hasJsonLd = $('script[type="application/ld+json"]')
    .toArray()
    .some((element) => ($(element).text() ?? "").trim().length > 0);

  const hasContactForm = $text("form")
    .toArray()
    .some((element) => $text(element).find("input, textarea, select").length > 0);

  let base: URL | undefined;
  try {
    base = new URL(finalUrl);
  } catch {
    base = undefined;
  }

  let internal = 0;
  let external = 0;
  $("a[href]").each((_, element) => {
    if (internal >= MAX_LINK_COUNT && external >= MAX_LINK_COUNT) return false;
    let resolved: URL;
    try {
      resolved = new URL($(element).attr("href") ?? "", finalUrl);
    } catch {
      return;
    }
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") return;
    if (base && resolved.host.toLowerCase() === base.host.toLowerCase()) {
      if (internal < MAX_LINK_COUNT) internal += 1;
    } else if (external < MAX_LINK_COUNT) {
      external += 1;
    }
  });

  const lang = $("html").first().attr("lang") ?? "";

  return {
    title,
    metaDescription,
    hasViewport,
    h1s,
    images: { total, missingAlt },
    ctaCandidates,
    h2Count: Math.min($text("h2").length, MAX_H2_COUNT),
    hasOgTags,
    hasTwitterCard,
    hasJsonLd,
    hasContactForm,
    hasSitemapLink,
    links: { internal, external },
    hasCanonical,
    hasLang: normalize(lang).length > 0,
  };
}
