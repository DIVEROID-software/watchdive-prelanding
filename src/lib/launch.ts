import type { Locale } from "./i18n/locale.ts";

// Keep the previous countdown's midnight UTC convention.
export const KICKSTARTER_LAUNCH_ISO = "2027-01-12T00:00:00.000Z";
const KICKSTARTER_LAUNCH_MS = Date.parse(KICKSTARTER_LAUNCH_ISO);

export function formatKickstarterLaunchDate(locale: Locale): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(
    KICKSTARTER_LAUNCH_MS,
  );
}

export function countdownFrom(nowMs: number) {
  const remaining = Math.ceil((KICKSTARTER_LAUNCH_MS - nowMs) / 1000);
  if (remaining <= 0) return null;

  return {
    days: Math.floor(remaining / 86400),
    hours: Math.floor((remaining % 86400) / 3600),
    minutes: Math.floor((remaining % 3600) / 60),
    seconds: remaining % 60,
  };
}
