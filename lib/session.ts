import { env } from "cloudflare:workers";

/**
 * Admin session = HMAC-signed token in a cookie. Pure crypto helpers with no
 * Next.js imports so both route handlers and proxy.ts can use them.
 */
export const SESSION_COOKIE = "ranaqura_admin";
export const OAUTH_STATE_COOKIE = "ranaqura_oauth_state";
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

export interface AdminSession {
  /** GitHub login name */
  sub: string;
  /** Expiry as epoch milliseconds */
  exp: number;
}

export interface CookieOptions {
  httpOnly: true;
  secure: boolean;
  sameSite: "lax";
  path: "/";
  maxAge?: number;
}

const encoder = new TextEncoder();

function toBase64Url(bytes: ArrayBuffer | Uint8Array): string {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array {
  return Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
}

async function hmac(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return toBase64Url(await crypto.subtle.sign("HMAC", key, encoder.encode(payload)));
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function sessionSecret(): string {
  const secret = env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET is missing or too short (needs 32+ characters)");
  }
  return secret;
}

export async function createSessionToken(login: string): Promise<string> {
  const payload = toBase64Url(
    encoder.encode(JSON.stringify({ sub: login, exp: Date.now() + SESSION_TTL_SECONDS * 1000 } satisfies AdminSession)),
  );
  return `${payload}.${await hmac(payload, sessionSecret())}`;
}

export async function verifySessionToken(token: string | undefined | null): Promise<AdminSession | null> {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  let session: AdminSession | null = null;
  try {
    session = JSON.parse(new TextDecoder().decode(fromBase64Url(payload)));
  } catch {
    return null;
  }
  if (!session || typeof session.sub !== "string" || typeof session.exp !== "number" || session.exp < Date.now()) {
    return null;
  }
  if (!timingSafeEqual(signature, await hmac(payload, sessionSecret()))) return null;
  return session;
}

export function isAdminLogin(login: string): boolean {
  const allow = (env.ADMIN_GITHUB_LOGINS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return allow.includes(login.toLowerCase());
}

/** Only same-origin /admin paths are accepted as post-login destinations. */
export function safeNextPath(next: string | null | undefined): string {
  return next && next.startsWith("/admin") && !next.startsWith("//") && !next.includes("\\") ? next : "/admin";
}

export function cookieOptions(secure: boolean, maxAgeSeconds?: number): CookieOptions {
  return { httpOnly: true, secure, sameSite: "lax", path: "/", ...(maxAgeSeconds ? { maxAge: maxAgeSeconds } : {}) };
}

export function serializeCookie(name: string, value: string, opts: CookieOptions): string {
  const parts = [`${name}=${value}`, `Path=${opts.path}`, `SameSite=${opts.sameSite === "lax" ? "Lax" : "Strict"}`];
  if (opts.httpOnly) parts.push("HttpOnly");
  if (opts.secure) parts.push("Secure");
  if (opts.maxAge !== undefined) parts.push(`Max-Age=${opts.maxAge}`);
  return parts.join("; ");
}

export function clearCookie(name: string, secure: boolean): string {
  return serializeCookie(name, "", { ...cookieOptions(secure), maxAge: 0 });
}

export function parseCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) return rest.join("=");
  }
  return null;
}

/** True when the request was made over HTTPS (or behind Cloudflare TLS). */
export function isSecureRequest(url: URL): boolean {
  return url.protocol === "https:";
}

/** 302 with Set-Cookie headers. Response.redirect() returns immutable headers on Workers. */
export function redirectWithCookies(destination: URL | string, cookies: string[], status = 302): Response {
  const headers = new Headers({ Location: String(destination) });
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return new Response(null, { status, headers });
}
