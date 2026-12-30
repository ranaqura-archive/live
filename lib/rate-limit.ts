import { headers } from "next/headers";
import { env } from "cloudflare:workers";
import { proposalCountSince } from "./db";

export const PROPOSAL_RATE_LIMIT = 5;
export const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;

/** HMAC of the client IP so raw addresses never reach the database. */
export async function hashIp(ip: string | null): Promise<string | null> {
  if (!ip) return null;
  const salt = env.RATE_LIMIT_SALT ?? env.SESSION_SECRET ?? "";
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(salt),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(ip));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Cloudflare sets cf-connecting-ip at the edge; fall back only for local dev. */
export async function clientIp(): Promise<string | null> {
  const h = await headers();
  return h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
}

export async function isProposalRateLimited(ipHash: string | null): Promise<boolean> {
  if (!ipHash) return false;
  const since = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
  const count = await proposalCountSince(ipHash, since);
  return count >= PROPOSAL_RATE_LIMIT;
}
