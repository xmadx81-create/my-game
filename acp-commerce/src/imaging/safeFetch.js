// 이미지 입력 안전 다운로드: http(s)·data URI만 허용, 사설망/메타데이터 주소 차단(SSRF 방지), 크기·형식·시간 제한
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { ServiceError } from "../services/common.js";

export const IMAGE_LIMITS = {
  maxImageBytes: 15 * 1024 * 1024,
  maxDataUriBytes: 8 * 1024 * 1024,
  timeoutMs: 20000,
  maxRedirects: 3,
};

const MAGIC = [
  ["png", [0x89, 0x50, 0x4e, 0x47]],
  ["jpeg", [0xff, 0xd8, 0xff]],
  ["webp", [0x52, 0x49, 0x46, 0x46]],
  ["gif", [0x47, 0x49, 0x46, 0x38]],
];

export function sniffImage(buf) {
  for (const [fmt, sig] of MAGIC) if (sig.every((b, i) => buf[i] === b)) return fmt;
  return null;
}

function ipv4Private(ip) {
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

export function isPrivateAddress(ip) {
  if (isIP(ip) === 4) return ipv4Private(ip);
  const v = ip.toLowerCase();
  if (v.startsWith("::ffff:")) return ipv4Private(v.slice(7));
  return v === "::" || v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80");
}

async function assertPublicHost(hostname, resolver) {
  const host = hostname.replace(/^\[|\]$/g, "");
  if (/^(localhost|metadata(\.google\.internal)?)$/i.test(host) || host.endsWith(".internal") || host.endsWith(".local")) {
    throw new ServiceError("BLOCKED_URL", `host not allowed: ${host}`);
  }
  const addrs = isIP(host) ? [{ address: host }] : await resolver(host, { all: true }).catch(() => []);
  if (!addrs.length) throw new ServiceError("FETCH_FAILED", `cannot resolve host: ${host}`);
  for (const a of addrs) if (isPrivateAddress(a.address)) throw new ServiceError("BLOCKED_URL", `private address not allowed: ${host}`);
}

function decodeDataUri(uri, max) {
  const m = /^data:(image\/[a-z0-9.+-]+)?(;base64)?,(.*)$/is.exec(uri);
  if (!m || !m[2]) throw new ServiceError("BAD_INPUT", "data URI must be base64 image");
  const buf = Buffer.from(m[3], "base64");
  if (buf.length > max) throw new ServiceError("IMAGE_TOO_LARGE", `data URI exceeds ${max} bytes`);
  return buf;
}

/** URL 또는 data URI → Buffer. fetcher/resolver 주입 가능 (테스트) */
export async function fetchImage(src, { fetch: fetcher = globalThis.fetch, resolver = lookup, limits = IMAGE_LIMITS, name = "image" } = {}) {
  if (typeof src !== "string" || !src) throw new ServiceError("BAD_INPUT", `${name}: URL required`);
  let buf;
  if (src.startsWith("data:")) buf = decodeDataUri(src, limits.maxDataUriBytes);
  else {
    let url;
    try {
      url = new URL(src);
    } catch {
      throw new ServiceError("BAD_INPUT", `${name}: invalid URL`);
    }
    for (let hop = 0; ; hop++) {
      if (!/^https?:$/.test(url.protocol)) throw new ServiceError("BLOCKED_URL", `${name}: only http(s) URLs`);
      await assertPublicHost(url.hostname, resolver);
      const res = await fetcher(url.href, { redirect: "manual", signal: AbortSignal.timeout(limits.timeoutMs), headers: { accept: "image/*" } }).catch((e) => {
        throw new ServiceError("FETCH_FAILED", `${name}: ${e.name === "TimeoutError" ? "timeout" : "network error"}`);
      });
      if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
        if (hop >= limits.maxRedirects) throw new ServiceError("FETCH_FAILED", `${name}: too many redirects`);
        url = new URL(res.headers.get("location"), url);
        continue;
      }
      if (!res.ok) throw new ServiceError("FETCH_FAILED", `${name}: HTTP ${res.status}`);
      const len = Number(res.headers.get("content-length") || 0);
      if (len > limits.maxImageBytes) throw new ServiceError("IMAGE_TOO_LARGE", `${name}: larger than ${limits.maxImageBytes} bytes`);
      const chunks = [];
      let total = 0;
      for await (const c of res.body) {
        total += c.length;
        if (total > limits.maxImageBytes) throw new ServiceError("IMAGE_TOO_LARGE", `${name}: larger than ${limits.maxImageBytes} bytes`);
        chunks.push(c);
      }
      buf = Buffer.concat(chunks);
      break;
    }
  }
  const fmt = sniffImage(buf);
  if (!fmt) throw new ServiceError("BAD_IMAGE", `${name}: not a PNG/JPEG/WebP/GIF image`);
  return { buf, format: fmt };
}
