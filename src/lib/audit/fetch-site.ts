import dns from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import net, { type LookupFunction } from "node:net";
import { Readable } from "node:stream";

type FetchSiteSuccess = {
  ok: true;
  url: string;
  status: number;
  contentType: string;
  html: string;
};

export type FetchSiteErrorCode =
  | "invalid_url"
  | "timeout"
  | "blocked"
  | "non_html"
  | "dns_failure"
  | "too_large"
  | "network_error";

export type FetchSiteError = {
  ok: false;
  code: FetchSiteErrorCode;
  message: string;
  status?: number;
};

export type FetchSiteResult = FetchSiteSuccess | FetchSiteError;

export type FetchSiteOptions = {
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  allowPrivateNetworkForTests?: boolean;
};

const DEFAULT_TIMEOUT_MS = 8000;
const DEFAULT_MAX_BYTES = 1_500_000;
const DEFAULT_MAX_REDIRECTS = 3;
const USER_AGENT = "SitePulseAI/1.0 (+audit)";
const ACCEPT_HEADER = "text/html,application/xhtml+xml";

function err(code: FetchSiteErrorCode, message: string, status?: number): FetchSiteError {
  return { ok: false, code, message, status };
}

function invalidUrl(): FetchSiteError {
  return err("invalid_url", "Enter a valid public https:// website URL.");
}

function normalizeHostname(hostname: string): string {
  const lower = hostname.toLowerCase().trim();
  if (lower.startsWith("[") && lower.endsWith("]")) {
    return lower.slice(1, -1);
  }
  return lower;
}

function isBlockedIpv4(ip: string, allowLoopback: boolean): boolean {
  const parts = ip.split(".");
  if (parts.length !== 4) return true;
  const nums = parts.map((part) => Number(part));
  if (nums.some((num) => !Number.isInteger(num) || num < 0 || num > 255)) return true;
  const [a, b] = nums;

  if (a === 0) return true;
  if (a === 10) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 127) return !allowLoopback;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a >= 224 && a <= 239) return true;
  if (a >= 240) return true;
  return false;
}

function ipv6MappedIpv4(ip: string): string | null {
  const dotted = ip.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i);
  if (dotted) return dotted[1];

  const hex = ip.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);
  if (hex) {
    const hi = parseInt(hex[1], 16);
    const lo = parseInt(hex[2], 16);
    return `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
  }
  return null;
}

function isBlockedIpv6(ip: string, allowLoopback: boolean): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === "::") return true;
  if (normalized === "::1") return !allowLoopback;

  const mapped = ipv6MappedIpv4(normalized);
  if (mapped) return isBlockedIpv4(mapped, allowLoopback);
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true;
  if (
    normalized.startsWith("fe8") ||
    normalized.startsWith("fe9") ||
    normalized.startsWith("fea") ||
    normalized.startsWith("feb")
  ) {
    return true;
  }
  if (normalized.startsWith("ff")) return true;
  return false;
}

function isBlockedHostname(hostname: string, allowLoopback: boolean): boolean {
  const bare = normalizeHostname(hostname);
  if (!bare) return true;
  if (bare === "localhost" || bare.endsWith(".localhost")) return !allowLoopback;
  if (bare.endsWith(".local")) return true;
  if (bare === "metadata.google.internal") return true;
  if (/^\d+$/.test(bare)) return true;

  const ipVersion = net.isIP(bare);
  if (ipVersion === 4) return isBlockedIpv4(bare, allowLoopback);
  if (ipVersion === 6) return isBlockedIpv6(bare, allowLoopback);
  return false;
}

function isAllowedProtocol(protocol: string, allowPrivateNetworkForTests: boolean): boolean {
  if (protocol === "https:") return true;
  return protocol === "http:" && allowPrivateNetworkForTests;
}

function getErrorCode(e: unknown): string | undefined {
  if (typeof e === "object" && e !== null && "code" in e) {
    const code = (e as { code?: unknown }).code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}

function isAbortError(e: unknown): boolean {
  return (
    typeof e === "object" &&
    e !== null &&
    "name" in e &&
    (e as { name?: unknown }).name === "AbortError"
  );
}

function dnsFailure(): FetchSiteError {
  return err(
    "dns_failure",
    "We couldn't find that domain. Check the URL and try again.",
  );
}

type PinnedAddress = { address: string; family: 4 | 6 };

type HostCheck =
  | { ok: true; pinned: PinnedAddress }
  | { ok: false; error: FetchSiteError };

async function resolveAndValidateHost(
  hostname: string,
  allowPrivateNetworkForTests: boolean,
): Promise<HostCheck> {
  const bare = normalizeHostname(hostname);
  const ipVersion = net.isIP(bare);
  if (ipVersion !== 0) {
    if (isBlockedHostname(bare, allowPrivateNetworkForTests)) {
      return { ok: false, error: invalidUrl() };
    }
    return { ok: true, pinned: { address: bare, family: ipVersion as 4 | 6 } };
  }

  let records: Array<{ address: string; family: number }>;
  try {
    records = await dns.lookup(bare, { all: true, verbatim: true });
  } catch {
    return { ok: false, error: dnsFailure() };
  }

  if (records.length === 0) return { ok: false, error: dnsFailure() };

  for (const record of records) {
    const version = net.isIP(record.address);
    const blocked =
      version === 4
        ? isBlockedIpv4(record.address, allowPrivateNetworkForTests)
        : version === 6
          ? isBlockedIpv6(record.address, allowPrivateNetworkForTests)
          : true;
    if (blocked) return { ok: false, error: invalidUrl() };
  }

  const preferred = records.find((record) => record.family === 4) ?? records[0];
  if (!preferred) return { ok: false, error: dnsFailure() };
  const family = net.isIP(preferred.address);
  if (family !== 4 && family !== 6) return { ok: false, error: invalidUrl() };
  return { ok: true, pinned: { address: preferred.address, family } };
}

function isHtmlContentType(contentType: string | null): boolean {
  if (!contentType) return false;
  const lower = contentType.toLowerCase();
  return lower.includes("text/html") || lower.includes("application/xhtml+xml");
}

function isCloudflareChallengeStatus(status: number): boolean {
  return status === 200 || status === 403 || status === 503;
}

function hasCloudflareChallengeHeader(res: Response, status: number): boolean {
  if (!isCloudflareChallengeStatus(status)) return false;
  const mitigated = res.headers.get("cf-mitigated");
  return mitigated !== null && mitigated.toLowerCase().includes("challenge");
}

function hasCloudflareChallengeSignature(html: string): boolean {
  const sample = html.slice(0, 20000).toLowerCase();
  return (
    sample.includes("cf-mitigated") ||
    sample.includes("challenge-platform") ||
    sample.includes("cf-browser-verification") ||
    sample.includes("/cdn-cgi/challenge-platform/") ||
    sample.includes("cf_chl_opt") ||
    sample.includes("window._cf_chl_opt")
  );
}

function isBlockedStatus(status: number): boolean {
  return status === 401 || status === 403 || status === 429;
}

function blockedMessage(status: number): string {
  return `This site blocked the automated check (HTTP ${status}). Try Manual mode.`;
}

function isRedirectStatus(status: number): boolean {
  return status === 301 || status === 302 || status === 303 || status === 307 || status === 308;
}

async function readBodyWithLimit(
  res: Response,
  maxBytes: number,
): Promise<{ ok: true; text: string } | { ok: false; error: FetchSiteError }> {
  const contentLength = res.headers.get("content-length");
  if (contentLength) {
    const declared = Number(contentLength);
    if (Number.isFinite(declared) && declared > maxBytes) {
      await res.body?.cancel();
      return {
        ok: false,
        error: err(
          "too_large",
          "This page is too large to audit automatically. Try Manual mode.",
        ),
      };
    }
  }

  const body = res.body;
  if (!body) return { ok: true, text: "" };

  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return {
          ok: false,
          error: err(
            "too_large",
            "This page is too large to audit automatically. Try Manual mode.",
          ),
        };
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return {
    ok: true,
    text: new TextDecoder("utf-8", { fatal: false }).decode(merged),
  };
}

async function validateUrlAndHost(
  rawUrl: string,
  allowPrivateNetworkForTests: boolean,
): Promise<
  { ok: true; url: URL; pinned: PinnedAddress } | { ok: false; error: FetchSiteError }
> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return { ok: false, error: invalidUrl() };
  }

  if (!isAllowedProtocol(url.protocol, allowPrivateNetworkForTests)) {
    return { ok: false, error: invalidUrl() };
  }
  if (url.username || url.password || !url.hostname) {
    return { ok: false, error: invalidUrl() };
  }
  if (isBlockedHostname(url.hostname, allowPrivateNetworkForTests)) {
    return { ok: false, error: invalidUrl() };
  }

  const hostCheck = await resolveAndValidateHost(
    url.hostname,
    allowPrivateNetworkForTests,
  );
  if (!hostCheck.ok) return hostCheck;
  return { ok: true, url, pinned: hostCheck.pinned };
}

function requestPinned(
  url: URL,
  pinned: PinnedAddress,
  signal: AbortSignal,
): Promise<Response> {
  const transport = url.protocol === "https:" ? https : http;
  const lookup: LookupFunction = (_hostname, options, callback) => {
    if ("all" in options && options.all) {
      callback(null, [{ address: pinned.address, family: pinned.family }]);
    } else {
      callback(null, pinned.address, pinned.family);
    }
  };

  return new Promise<Response>((resolve, reject) => {
    const req = transport.request(
      url,
      {
        method: "GET",
        headers: {
          host: url.host,
          "user-agent": USER_AGENT,
          accept: ACCEPT_HEADER,
          "accept-language": "en-US,en;q=0.9",
          "accept-encoding": "identity",
        },
        lookup,
        signal,
      },
      (res) => {
        const headers = new Headers();
        for (const [key, value] of Object.entries(res.headers)) {
          if (value === undefined) continue;
          if (Array.isArray(value)) {
            for (const item of value) headers.append(key, item);
          } else {
            headers.set(key, value);
          }
        }
        const status = res.statusCode ?? 502;
        const body =
          status === 204 || status === 304
            ? null
            : (Readable.toWeb(res) as unknown as BodyInit);
        resolve(new Response(body, { status, headers }));
      },
    );
    req.on("error", reject);
    req.end();
  });
}

export async function fetchSite(
  input: string,
  opts?: FetchSiteOptions,
): Promise<FetchSiteResult> {
  const timeoutMs = opts?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = opts?.maxBytes ?? DEFAULT_MAX_BYTES;
  const maxRedirects = opts?.maxRedirects ?? DEFAULT_MAX_REDIRECTS;
  const allowPrivateNetworkForTests = opts?.allowPrivateNetworkForTests === true;

  let current = await validateUrlAndHost(input, allowPrivateNetworkForTests);
  if (!current.ok) return current.error;

  let redirectCount = 0;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    while (true) {
      let res: Response;
      try {
        res = await requestPinned(current.url, current.pinned, controller.signal);
      } catch (e: unknown) {
        if (isAbortError(e)) {
          return err(
            "timeout",
            "The site took too long to respond. Try again or use Manual mode.",
          );
        }
        const code = getErrorCode(e);
        if (code === "ENOTFOUND" || code === "EAI_AGAIN" || code === "ENODATA") {
          return dnsFailure();
        }
        return err(
          "network_error",
          "We couldn't reach this site. Check the URL or try again.",
        );
      }

      if (isRedirectStatus(res.status)) {
        const location = res.headers.get("location");
        await res.body?.cancel();

        if (!location) {
          return err(
            "network_error",
            "We couldn't reach this site. Check the URL or try again.",
            res.status,
          );
        }
        if (redirectCount >= maxRedirects) {
          return err(
            "network_error",
            "This page redirected too many times. Check the URL or try Manual mode.",
            res.status,
          );
        }

        let nextUrl: URL;
        try {
          nextUrl = new URL(location, current.url);
        } catch {
          return invalidUrl();
        }

        const hopCheck = await validateUrlAndHost(
          nextUrl.toString(),
          allowPrivateNetworkForTests,
        );
        if (!hopCheck.ok) return hopCheck.error;
        current = hopCheck;
        redirectCount += 1;
        continue;
      }

      const status = res.status;
      const contentType = res.headers.get("content-type") ?? "";

      if (hasCloudflareChallengeHeader(res, status)) {
        await res.body?.cancel();
        return err("blocked", blockedMessage(status), status);
      }

      if (isBlockedStatus(status)) {
        await res.body?.cancel();
        return err("blocked", blockedMessage(status), status);
      }

      if (status === 503) {
        if (isHtmlContentType(contentType)) {
          const challengeBody = await readBodyWithLimit(res, maxBytes);
          if (!challengeBody.ok) return challengeBody.error;
          if (hasCloudflareChallengeSignature(challengeBody.text)) {
            return err("blocked", blockedMessage(status), status);
          }
        } else {
          await res.body?.cancel();
        }
        return err(
          "network_error",
          `The site returned an unexpected response (HTTP ${status}). Try Manual mode.`,
          status,
        );
      }

      if (status < 200 || status >= 300) {
        await res.body?.cancel();
        return err(
          "network_error",
          `The site returned an unexpected response (HTTP ${status}). Try Manual mode.`,
          status,
        );
      }

      if (!isHtmlContentType(contentType)) {
        await res.body?.cancel();
        return err(
          "non_html",
          "That URL didn't return an HTML page. Check the link or use Manual mode.",
          status,
        );
      }

      const bodyResult = await readBodyWithLimit(res, maxBytes);
      if (!bodyResult.ok) return bodyResult.error;

      if (isCloudflareChallengeStatus(status) && hasCloudflareChallengeSignature(bodyResult.text)) {
        return err("blocked", blockedMessage(status), status);
      }

      return {
        ok: true,
        url: current.url.toString(),
        status,
        contentType,
        html: bodyResult.text,
      };
    }
  } catch (e: unknown) {
    if (isAbortError(e)) {
      return err(
        "timeout",
        "The site took too long to respond. Try again or use Manual mode.",
      );
    }
    return err(
      "network_error",
      "We couldn't reach this site. Check the URL or try again.",
    );
  } finally {
    clearTimeout(timer);
  }
}
