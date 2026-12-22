import type { ExperimentContext } from "../conversionExperimentContract.ts";
import { FIT_UNTIL } from "./koFitPilot.ts";

export type InsheetFitFlight = { starts: number; ends: number };

// OFF. Turning it on is a release decision: set a window here and deploy.
export const INSHEET_FIT: InsheetFitFlight | null = null;

export const INSHEET_FIT_MARKETS = {
  ko: { country: "KR", pathname: "/ko/scuba" },
  "zh-TW": { country: "TW", pathname: "/zh-tw/scuba" },
} as const;
export type InsheetFitLocale = keyof typeof INSHEET_FIT_MARKETS;

export function isInsheetFitLocale(locale: string): locale is InsheetFitLocale {
  return Object.hasOwn(INSHEET_FIT_MARKETS, locale);
}

type Visit = {
  now: number;
  pathname: string;
  search: string;
  hash: string;
  referrer: string;
  userAgent: string;
  country?: string;
  measurement: boolean;
  mobile: boolean;
  /** A remembered first touch already names a campaign or ad click. */
  campaignRemembered: boolean;
};

// An ad visit that lost its tags still tends to arrive with a social referrer or
// inside the app's own browser. Both are left out. This cannot prove a visit was
// unpaid, so the cohort is "untagged direct", not "organic".
const SOCIAL_HOST =
  /(^|\.)(facebook\.com|fb\.com|fb\.me|instagram\.com|threads\.net|threads\.com|youtube\.com|tiktok\.com|doubleclick\.net|googlesyndication\.com)$/i;
const IN_APP = /FBAN|FBAV|FB_IAB|Instagram|BytedanceWebview|musical_ly/i;

export function untaggedDirectVisit(
  visit: Pick<Visit, "search" | "referrer" | "userAgent" | "campaignRemembered">,
): boolean {
  if (visit.campaignRemembered || IN_APP.test(visit.userAgent)) return false;
  // Any query string at all: utm, click ids, referral codes and unknown tags.
  if (visit.search !== "" && visit.search !== "?") return false;
  if (!visit.referrer) return true;
  try {
    const url = new URL(visit.referrer);
    return /^https?:$/.test(url.protocol) && !SOCIAL_HOST.test(url.hostname);
  } catch {
    return false;
  }
}

export function insheetFitArm(
  flight: InsheetFitFlight | null,
  context: ExperimentContext | undefined,
  visit: Visit,
): "A" | "B" | null {
  if (
    !flight ||
    !context ||
    context.experimentId !== "wd-landing-segments-20261025" ||
    !isInsheetFitLocale(context.locale)
  )
    return null;
  const market = INSHEET_FIT_MARKETS[context.locale];
  // The Korean first-screen shortcut runs until FIT_UNTIL. A session that could
  // have been in it is never enrolled here, whatever the flight says.
  const starts = context.locale === "ko" ? Math.max(flight.starts, FIT_UNTIL) : flight.starts;
  if (
    !Number.isSafeInteger(flight.starts) ||
    !Number.isSafeInteger(flight.ends) ||
    flight.starts <= 0 ||
    visit.now < starts ||
    visit.now >= flight.ends ||
    !visit.measurement ||
    !visit.mobile ||
    visit.country !== market.country ||
    visit.pathname !== market.pathname ||
    visit.hash ||
    context.qa ||
    context.device !== "phone" ||
    context.entrySegment !== "scuba" ||
    context.layoutRevision !== "segments-v1" ||
    context.attribution.campaignId ||
    context.attribution.adsetId ||
    context.attribution.adId ||
    context.assignedAt < starts ||
    context.assignedAt > visit.now ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      context.sessionId,
    ) ||
    !untaggedDirectVisit(visit)
  )
    return null;
  // First hex digit: independent of the last-digit split used by earlier pilots.
  return /^[02468ace]/i.test(context.sessionId) ? "A" : "B";
}
