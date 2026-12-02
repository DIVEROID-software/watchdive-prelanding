import { PRESS_REF_BOOTSTRAP } from "../pressRef";
import { applyPreviewCopy } from "./editorial";
import { decidePreviewRequest, rewritePreviewLinks } from "./locale";
import type { PrelaunchPreviewPage } from "./paths";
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

// Cache only static templates, before adding request attribution or email.
const templates = new Map<string, string>();

const HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "private, no-store",
  "x-robots-tag": "noindex, nofollow, noarchive",
} as const;

/** Standalone HTML. This does not render inside the marketing site shell. */
export function prelaunchPreviewResponse(request: Request, offerEmail?: string, offerOptIn = false): Response {
  const decision = decidePreviewRequest(request);
  if (decision.type === "missing") {
    return new Response(request.method === "HEAD" ? null : "Not found", {
      status: 404,
      headers: { ...HEADERS, "content-type": "text/plain; charset=utf-8" },
    });
  }
  if (decision.type === "redirect") {
    return new Response(null, {
      status: 302,
      headers: { ...HEADERS, location: decision.location },
    });
  }
  if (decision.type === "sign-in") {
    if (!decision.search) {
      return new Response(null, {
        status: 302,
        headers: {
          location: "/prelaunch-preview/discussions#ask",
          "cache-control": "private, no-store",
          "x-robots-tag": "noindex, nofollow, noarchive",
        },
      });
    }
    return new Response(null, {
      status: 302,
      headers: {
        location: `/prelaunch-preview/discussions${decision.search}#ask`,
        "cache-control": "private, no-store",
        "x-robots-tag": "noindex, nofollow, noarchive",
      },
    });
  }
  const entry = import.meta.env.DEV ? "/src/lib/prelaunchPreview/measurement.dev.ts" : "/prelaunch-preview/measurement.js";
  const key = `${decision.page}/${decision.locale}`;
  let html = templates.get(key);
  if (html === undefined) {
    html = applyPreviewCopy(DOCUMENTS[decision.page], decision.locale, decision.page);
    templates.set(key, html);
  }
  html = rewritePreviewLinks(html, decision.url, decision.locale);
  if (decision.page === "reservation" && offerEmail) {
    const escaped = offerEmail.replaceAll("&", "&amp;").replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    html = html.replace('data-clarity-mask="true" value=""', () =>
      `data-clarity-mask="true" value="${escaped}"`);
    if (offerOptIn) html = html.replace('name="emailMarketingConsent"', 'name="emailMarketingConsent" checked data-wd-prefilled-choice');
  }
  const document = html.replace("</head>", `<script>${PRESS_REF_BOOTSTRAP}</script><script type="module" src="${entry}"></script></head>`);
  return new Response(request.method === "HEAD" ? null : document, {
    status: 200,
    headers: HEADERS,
  });
}
