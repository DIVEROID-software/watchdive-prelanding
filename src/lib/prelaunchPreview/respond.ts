import { PRELAUNCH_OFFICIAL_SIGN_IN } from "./official";
import { prelaunchPreviewPage, type PrelaunchPreviewPage } from "./paths";
import indexPage from "./pages/index.html?raw";
import reservationPage from "./pages/reservation.html?raw";
import discussionsPage from "./pages/discussions.html?raw";
import thankYouPage from "./pages/thank-you.html?raw";

const DOCUMENTS: Record<Exclude<PrelaunchPreviewPage, "sign-in">, string> = {
  index: indexPage,
  reservation: reservationPage,
  discussions: discussionsPage,
  "thank-you": thankYouPage,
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
  if (page === "sign-in") {
    return new Response(null, {
      status: 302,
      headers: {
        location: PRELAUNCH_OFFICIAL_SIGN_IN,
        "cache-control": "private, no-store",
        "x-robots-tag": "noindex, nofollow, noarchive",
      },
    });
  }
  return new Response(request.method === "HEAD" ? null : DOCUMENTS[page], {
    status: 200,
    headers: HEADERS,
  });
}
