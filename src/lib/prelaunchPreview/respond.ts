import { prelaunchPreviewPage, type PrelaunchPreviewPage } from "./paths";
import indexPage from "./pages/index.html?raw";
import reservationPage from "./pages/reservation.html?raw";
import discussionsPage from "./pages/discussions.html?raw";
import thankYouPage from "./pages/thank-you.html?raw";
import signInPage from "./pages/sign-in.html?raw";

const DOCUMENTS: Record<PrelaunchPreviewPage, string> = {
  index: indexPage,
  reservation: reservationPage,
  discussions: discussionsPage,
  "thank-you": thankYouPage,
  "sign-in": signInPage,
};

const HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "private, no-store",
  "x-robots-tag": "noindex, nofollow, noarchive",
} as const;

/** Standalone HTML. This does not render inside the marketing site shell. */
export function prelaunchPreviewResponse(request: Request): Response {
  const page = prelaunchPreviewPage(new URL(request.url).pathname);
  if (!page) {
    return new Response(request.method === "HEAD" ? null : "Not found", {
      status: 404,
      headers: { ...HEADERS, "content-type": "text/plain; charset=utf-8" },
    });
  }
  return new Response(request.method === "HEAD" ? null : DOCUMENTS[page], {
    status: 200,
    headers: HEADERS,
  });
}
