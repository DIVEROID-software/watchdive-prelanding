// Locale carried from the reservation page into Checkout metadata.
// Shipped tags are the canonical site locales that Stripe Checkout also
// accepts as hosted `locale` values. zh-TW stays Traditional Chinese.
// Stripe's `zh` is Simplified and is not a site locale. zh-CN, zh-HK, and
// any other tag fall back to English at render time and are not stored, so
// an idempotent Checkout body created without a shipped tag stays free of
// this field.

export const PAID_GUIDE_LOCALES = ["en", "fr", "it", "es", "ko", "ja", "zh-TW"] as const;
export type PaidGuideLocale = (typeof PAID_GUIDE_LOCALES)[number];

export const META_MAIL_LOCALE = "mail_locale";
export const META_PAID_GUIDE_SENT = "paid_guide_sent";
/** Stamped on an open session created after this mail existed. */
export const META_PAID_GUIDE_ORIGIN = "paid_guide_origin";
export const PAID_GUIDE_ORIGIN = "v1";
/** Set on the PaymentIntent before Resend is called. Not proof of delivery. */
export const META_PAID_GUIDE_CLAIMED_AT = "paid_guide_claimed_at";

const PAID_GUIDE_LOCALE_SET = new Set<string>(PAID_GUIDE_LOCALES);

export function parsePaidGuideLocale(value: unknown): PaidGuideLocale | null {
  if (typeof value !== "string" || !PAID_GUIDE_LOCALE_SET.has(value)) return null;
  return value as PaidGuideLocale;
}

export function paidGuideLocaleOf(metadata: Readonly<Record<string, string>> | null | undefined): PaidGuideLocale {
  return parsePaidGuideLocale(metadata?.[META_MAIL_LOCALE]) ?? "en";
}
