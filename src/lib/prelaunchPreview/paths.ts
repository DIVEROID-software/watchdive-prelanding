/** Pathnames served as the additive Prelaunch preview. No other route is mapped. */
export const PRELAUNCH_PREVIEW_PAGES = {
  "/prelaunch-preview": "index",
  "/prelaunch-preview/reservation": "reservation",
  "/prelaunch-preview/discussions": "discussions",
  "/prelaunch-preview/thank-you": "thank-you",
  "/prelaunch-preview/sign-in": "sign-in",
} as const;

export type PrelaunchPreviewPage = (typeof PRELAUNCH_PREVIEW_PAGES)[keyof typeof PRELAUNCH_PREVIEW_PAGES];

export function prelaunchPreviewPage(pathname: string): PrelaunchPreviewPage | null {
  if (!pathname.startsWith("/")) return null;
  const trimmed = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  return PRELAUNCH_PREVIEW_PAGES[trimmed as keyof typeof PRELAUNCH_PREVIEW_PAGES] ?? null;
}
