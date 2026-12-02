import { localeFromAcceptLanguage, localeFromPreferenceCookie } from "../i18n/auto-locale.ts";
import { privacyPath, termsPath } from "../i18n/locale.ts";
import { prelaunchPreviewPage, type PrelaunchPreviewPage } from "./paths.ts";

/** Languages this preview can show. Other site locales fall through. */
export const PREVIEW_LOCALES = ["en", "fr", "it", "es", "ko", "zh-TW", "ja"] as const;
export type PreviewLocale = (typeof PREVIEW_LOCALES)[number];

const PREVIEW_LOCALE_SET = new Set<string>(PREVIEW_LOCALES);

/** Tracking keys already allowed on the preview. Names stay as sent. */
const TRACKING_KEY =
  /^(utm_(source|medium|campaign|content|term|id)|fbclid|gclid|gbraid|wbraid|ttclid|press_ref)$/i;

const PREVIEW_NAV = new Set([
  "/prelaunch-preview",
  "/prelaunch-preview/reservation",
  "/prelaunch-preview/discussions",
  "/prelaunch-preview/thank-you",
  "/prelaunch-preview/sign-in",
]);

export function isPreviewLocale(value: unknown): value is PreviewLocale {
  return typeof value === "string" && PREVIEW_LOCALE_SET.has(value);
}

/** `?lang=` is shareable for the supported languages. `es-MX` is not a query value. */
export function explicitPreviewLang(value: string | null): PreviewLocale | null {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === "ko-kr") return "ko";
  if (normalized === "ja-jp") return "ja";
  if (["zh-tw", "zh-hant", "zh-hant-tw"].includes(normalized)) return "zh-TW";
  return isPreviewLocale(normalized) ? normalized : null;
}

/**
 * Existing site preference, then the browser language list.
 * A cookie for a language this preview does not ship (for example German)
 * does not block a French browser. Country headers are not a language.
 */
export function fallbackPreviewLocale(request: Request): PreviewLocale {
  const cookie = localeFromPreferenceCookie(request.headers.get("cookie"));
  if (isPreviewLocale(cookie)) return cookie;
  const header = localeFromAcceptLanguage(request.headers.get("accept-language"), PREVIEW_LOCALES);
  if (isPreviewLocale(header)) return header;
  return "en";
}

export function previewLocaleFromUnknown(value: unknown): PreviewLocale | null {
  return typeof value === "string" ? explicitPreviewLang(value) : null;
}

/** A valid posted locale, then the page `?lang=`, then cookie and Accept-Language. */
export function resolveSignupLocale(request: Request, raw?: unknown): PreviewLocale {
  const posted =
    raw && typeof raw === "object" && "locale" in raw
      ? previewLocaleFromUnknown((raw as { locale?: unknown }).locale)
      : null;
  if (posted) return posted;
  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const lang = explicitPreviewLang(new URL(referer).searchParams.get("lang"));
      if (lang) return lang;
    } catch {
      /* Ignore a malformed referer and keep looking. */
    }
  }
  return fallbackPreviewLocale(request);
}

/**
 * Drop anything that is not tracking or an exact preview language.
 * Invalid `lang` is removed. `lang=FR` becomes `lang=fr` in its original place.
 * An email-shaped value is removed even from an otherwise allowed key.
 */
export function sanitizedPreviewUrl(url: URL): URL {
  const safe = new URL(url.origin + url.pathname);
  let keptLang = false;
  for (const [key, value] of url.searchParams) {
    if (!value || value.includes("@") || /[\r\n\u0000]/.test(value)) continue;
    if (/^lang$/i.test(key)) {
      const lang = explicitPreviewLang(value);
      if (lang && !keptLang) {
        safe.searchParams.append("lang", lang);
        keptLang = true;
      }
      continue;
    }
    if (!TRACKING_KEY.test(key)) continue;
    safe.searchParams.append(key, value);
  }
  return safe;
}

export type PreviewDecision =
  | { type: "missing" }
  | { type: "redirect"; location: string }
  | { type: "sign-in"; search: string }
  | {
      type: "document";
      page: Exclude<PrelaunchPreviewPage, "sign-in">;
      locale: PreviewLocale;
      url: URL;
    };

/**
 * One redirect carries the cleaned query. A French browser without `?lang=`
 * is sent to `?lang=fr` so the choice survives refresh and sharing.
 * English without `?lang=` stays on the tracking URL as sent.
 */
export function decidePreviewRequest(request: Request): PreviewDecision {
  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return { type: "missing" };
  }
  const page = prelaunchPreviewPage(url.pathname);
  if (!page) return { type: "missing" };
  const safe = sanitizedPreviewUrl(url);
  const explicit = explicitPreviewLang(safe.searchParams.get("lang"));
  const locale = explicit ?? fallbackPreviewLocale(request);
  if (!explicit && locale !== "en") safe.searchParams.append("lang", locale);
  if (page === "sign-in") return { type: "sign-in", search: safe.search };
  if (safe.search !== url.search) {
    return { type: "redirect", location: `${safe.pathname}${safe.search}` };
  }
  return { type: "document", page, locale, url: safe };
}

function withTracking(params: URLSearchParams, pageUrl: URL): void {
  for (const [key, value] of pageUrl.searchParams) {
    if (key === "lang" || params.has(key) || !TRACKING_KEY.test(key)) continue;
    params.append(key, value);
  }
}

/**
 * Keep the paid checkout on `/reservation` and only carry language plus the
 * tracking parameters already on this preview URL. Amounts stay in the page copy.
 */
function checkoutHref(pageUrl: URL, locale: PreviewLocale): string {
  const params = new URLSearchParams();
  params.set("lang", locale);
  withTracking(params, pageUrl);
  return `/reservation?${params.toString()}`;
}

function previewHref(path: string, hash: string, pageUrl: URL, locale: PreviewLocale): string {
  const params = new URLSearchParams();
  if (locale !== "en" || pageUrl.searchParams.has("lang")) params.set("lang", locale);
  withTracking(params, pageUrl);
  const query = params.toString();
  return `${path}${query ? `?${query}` : ""}${hash}`;
}

/** Internal preview links, legal pages, and the paid reservation link. */
export function rewritePreviewLinks(html: string, pageUrl: URL, locale: PreviewLocale): string {
  const rewrite = (value: string): string => {
    let target: URL;
    try {
      target = new URL(value, "https://watchdive.diveroid.com");
    } catch {
      return value;
    }
    if (target.origin !== "https://watchdive.diveroid.com") return value;
    const path = target.pathname;
    if (path === "/reservation") return checkoutHref(pageUrl, locale);
    if (path === "/terms") return termsPath(locale) + target.hash;
    if (path === "/privacy") return privacyPath(locale) + target.hash;
    if (PREVIEW_NAV.has(path)) return previewHref(path, target.hash, pageUrl, locale);
    return value;
  };
  return html
    .replace(/href="(\/[^"]*)"/g, (_full, href: string) => `href="${rewrite(href)}"`)
    .replace(/action="(\/[^"]*)"/g, (_full, href: string) => `action="${rewrite(href)}"`);
}
