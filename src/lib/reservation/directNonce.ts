import { parsePaidGuideLocale, type PaidGuideLocale } from "./paidGuideLocale.ts";

export type DirectCheckoutNonce = { value: string; locale: PaidGuideLocale | null };

/**
 * The first checkout fixes its language for retries, cancel and return.
 * v1 is 64 hex and has no locale, so a session opened before a language
 * shipped keeps the original hosted body. v2 embeds the canonical site tag,
 * including zh-TW. A simplified or Hong Kong tag is not a nonce.
 */
const V2_NONCE = /^v2:([a-z]{2}(?:-[A-Z]{2})?):([a-f0-9]{64})$/;

export function readDirectNonce(value: unknown): DirectCheckoutNonce | null {
  if (typeof value !== "string") return null;
  if (/^[a-f0-9]{64}$/.test(value)) return { value, locale: null };
  const match = V2_NONCE.exec(value);
  const locale = parsePaidGuideLocale(match?.[1]);
  return locale && match ? { value, locale } : null;
}

export function createDirectNonce(pageLocale: string, random: Uint8Array): string {
  const secret = Array.from(random, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const locale = parsePaidGuideLocale(pageLocale);
  return locale ? `v2:${locale}:${secret}` : secret;
}
