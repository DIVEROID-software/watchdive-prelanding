import type { Locale } from "./i18n/locale.ts";

// Only the month is set. Do not add a day or a countdown until one is announced.
export const KICKSTARTER_LAUNCH_MONTH = "2027-02";
const KICKSTARTER_LAUNCH_MONTH_MS = Date.parse(`${KICKSTARTER_LAUNCH_MONTH}-01T00:00:00.000Z`);

/** e.g. en "February 2027", ko "2027년 2월". Sentences around it must say "in", not "on". */
export function formatKickstarterLaunchDate(locale: Locale): string {
  return new Intl.DateTimeFormat(locale, { year: "numeric", month: "long", timeZone: "UTC" }).format(
    KICKSTARTER_LAUNCH_MONTH_MS,
  );
}
