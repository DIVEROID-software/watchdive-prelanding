import { createRoot } from "react-dom/client";
import { inject } from "@vercel/analytics";
import appCss from "./consent.css?url";
import { LocalizedCookieChoiceBar } from "@/components/cookie-choice-bar";
import { MEASUREMENT_CHOICE_EVENT, type MeasurementChoiceDetail } from "@/components/measurement-ask";
import { getPressRef } from "@/lib/pressRef";
import { getAttribution } from "@/lib/attribution";
import { resolveGeoCountry, measurementAllowed } from "@/lib/consentRegion";
import { getMetaCookies, initMetaPixel, newMetaEventId, trackMetaCustom } from "@/lib/metaPixel";
import { googleClientId, initGoogleTag, trackGoogleFormStart, trackGoogleSubmit } from "@/lib/googleTag";
import { initClarity, trackClarity } from "@/lib/clarity";
import { startPageBehavior } from "@/lib/pageBehavior";
import { startSitePresence } from "@/lib/sitePresenceClient.js";
import { rememberSignupHandle } from "@/lib/signupHandles";
import { grantAttemptMeasurement } from "@/lib/api/waitlist.functions";
import { previewCookieSettingsLabel } from "./copy";
import type { PreviewLocale } from "./locale";

function documentPreviewLocale(): PreviewLocale {
  const raw = document.documentElement.getAttribute("data-wd-lang") || document.documentElement.lang;
  if (raw === "fr" || raw === "it" || raw === "es") return raw;
  return "en";
}

function signupContext() {
  const measurementConsent = measurementAllowed();
  return {
    measurementConsent,
    attribution: getAttribution(),
    pressRef: getPressRef(),
    ...(measurementConsent ? { ...getMetaCookies(), googleClientId: googleClientId(), submitEventId: newMetaEventId() } : {}),
  };
}

type Placement = "hero" | "offer";
const HANDLE_KEY = "watchdive.prelaunch.latest-handle";
function pending(handle: string | undefined, context: ReturnType<typeof signupContext> & { honeypot?: string }, placement: Placement) {
  if (handle) {
    rememberSignupHandle(handle);
    try { sessionStorage.setItem(HANDLE_KEY, handle); } catch { /* Storage is optional. */ }
  }
  if (!measurementAllowed() || !context.measurementConsent || context.honeypot || !context.submitEventId) return;
  trackMetaCustom("SignupPending", { source: placement });
  trackGoogleSubmit(context.submitEventId, placement);
  trackClarity("signup_pending", placement);
}

function start() {
  // A fragment on a standalone document is never needed for measurement.
  if (location.hash && !/^#[a-z-]{1,40}$/i.test(location.hash)) return;
  Object.assign(window, { watchDivePreviewMeasurement: { signupContext, pending } });
  const host = document.createElement("div");
  document.body.append(host);
  const shadow = host.attachShadow({ mode: "open" });
  const style = document.createElement("link");
  style.rel = "stylesheet";
  style.href = appCss;
  const mount = document.createElement("div");
  shadow.append(style, mount);
  const locale = documentPreviewLocale();
  createRoot(mount).render(<LocalizedCookieChoiceBar locale={locale} />);
  const settings = document.createElement("button");
  settings.type = "button";
  settings.textContent = previewCookieSettingsLabel(locale);
  settings.onclick = () => window.dispatchEvent(new Event("watchdive:open-cookie-choice"));
  (document.querySelector("footer nav") ?? document.querySelector("footer") ?? document.body).append(settings);

  function analytics() {
    if (!measurementAllowed()) return;
    initMetaPixel();
    initGoogleTag();
    initClarity();
    startPageBehavior();
    inject({ beforeSend: event => measurementAllowed() ? event : null });
  }
  void resolveGeoCountry().then(() => {
    getAttribution();
    analytics();
    startSitePresence({ site: "watchdive", allowed: measurementAllowed });
  });
  window.addEventListener(MEASUREMENT_CHOICE_EVENT, (event) => {
    const detail = (event as CustomEvent<MeasurementChoiceDetail>).detail;
    if (detail?.choice !== "granted" || !measurementAllowed()) return;
    analytics();
    let handle: string | null = null;
    try { handle = sessionStorage.getItem(HANDLE_KEY); } catch { /* No stored attempt. */ }
    if (handle) void grantAttemptMeasurement({ data: { handle, ...getMetaCookies(), googleClientId: googleClientId() } }).catch(() => {});
  });
  document.addEventListener("focusin", (event) => {
    if (!(event.target instanceof HTMLInputElement) || event.target.type !== "email" || !measurementAllowed()) return;
    if (event.target.dataset.wdFormStarted) return;
    event.target.dataset.wdFormStarted = "1";
    const placement = location.pathname.endsWith("/reservation") ? "offer" : "hero";
    trackMetaCustom("FormStart", { source: placement });
    trackGoogleFormStart(placement);
  });
}
start();
