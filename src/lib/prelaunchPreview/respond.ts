import { PRESS_REF_BOOTSTRAP } from "../pressRef";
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
export function prelaunchPreviewResponse(request: Request, offerEmail?: string): Response {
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
  const url = new URL(request.url);
  const safe = new URL(url);
  for (const [key, value] of url.searchParams) {
    if (!/^(utm_(source|medium|campaign|content|term|id)|fbclid|gclid|gbraid|wbraid|ttclid|press_ref)$/i.test(key) || value.includes("@")) {
      safe.searchParams.delete(key);
    }
  }
  if (safe.search !== url.search) return new Response(null, {
    status: 302, headers: { ...HEADERS, location: safe.pathname + safe.search },
  });
  const entry = import.meta.env.DEV ? "/src/lib/prelaunchPreview/measurement.dev.ts" : "/prelaunch-preview/measurement.js";
  let html = DOCUMENTS[page];
  if (page === "reservation" && offerEmail) {
    const escaped = offerEmail.replaceAll("&", "&amp;").replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    html = html.replace("<!-- signup-email -->", () =>
      `<p aria-label="Signup email" data-clarity-mask="true" class="rounded-lg border px-3 py-3 text-sm break-all">${escaped}</p>`);
  }
  const document = html.replace("</head>", `<script>${PRESS_REF_BOOTSTRAP}</script><script type="module" src="${entry}"></script></head>`);
  return new Response(request.method === "HEAD" ? null : document, {
    status: 200,
    headers: HEADERS,
  });
}
