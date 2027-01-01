/**
 * Recovery codes identify a visitor's account (MY RECORD). The site creates the code and shows it to the visitor
 * once; the database only holds its SHA-256 hash. Who knows the code can open the account on another device.
 */

/** 24 base32 characters = 120 random bits, shown in six groups of four. */
const CODE_CHARS = 24;
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const CODE_RE = new RegExp(`^[A-Z2-7]{${CODE_CHARS}}$`);

export const RECOVERY_CODE_PLACEHOLDER = "XXXX-XXXX-XXXX-XXXX-XXXX-XXXX";

/** Attempts per hashed IP address and hour: creating accounts, and trying codes (rules out guessing). */
export const ACCOUNT_CREATE_LIMIT = 5;
export const ACCOUNT_RESTORE_LIMIT = 10;

export function generateRecoveryCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(Math.ceil((CODE_CHARS * 5) / 8)));
  let chars = "";
  for (let i = 0; i < CODE_CHARS; i++) {
    const bit = i * 5;
    const byte = Math.floor(bit / 8);
    const shift = bit % 8;
    const value = (bytes[byte]! >> shift) | ((bytes[byte + 1] ?? 0) << (8 - shift));
    chars += ALPHABET[value & 31];
  }
  return formatRecoveryCode(chars);
}

export function formatRecoveryCode(chars: string): string {
  return chars.replace(/(.{4})(?=.)/g, "$1-");
}

/** Accepts pasted or typed codes in lower case, with or without hyphens and spaces (full-width characters too). Null when it is no code. */
export function normalizeRecoveryCode(input: string): string | null {
  const chars = input.normalize("NFKC").toUpperCase().replace(/[\s\-\u2010-\u2015\u2212]/g, "");
  return CODE_RE.test(chars) ? chars : null;
}

export async function hashRecoveryCode(chars: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(chars));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
