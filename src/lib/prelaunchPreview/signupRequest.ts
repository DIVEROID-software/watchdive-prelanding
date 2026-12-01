import { withoutClickIds } from "../attribution.ts";
import { z } from "zod";
import { localizeKnownFeedback, previewFeedback } from "./copy.ts";
import { resolveSignupLocale, type PreviewLocale } from "./locale.ts";

/** Same public sentences as the marketing signup. Pending text comes from the service. */
export const PREVIEW_SIGNUP_ERROR = previewFeedback("en", "error");
export const PREVIEW_SIGNUP_INVALID_EMAIL = previewFeedback("en", "invalidEmail");
export const PREVIEW_SIGNUP_VERIFIED = previewFeedback("en", "verified");
export const PREVIEW_SIGNUP_EXPIRED = previewFeedback("en", "expired");
export const PREVIEW_SIGNUP_ALREADY_VERIFIED = previewFeedback("en", "already");

const ATTRIBUTION = z
  .object({
    utmSource: z.string().max(200).optional(),
    utmMedium: z.string().max(200).optional(),
    utmCampaign: z.string().max(200).optional(),
    utmContent: z.string().max(200).optional(),
    utmTerm: z.string().max(200).optional(),
    fbclid: z.string().max(255).optional(),
    gclid: z.string().max(255).optional(),
    gbraid: z.string().max(255).optional(),
    wbraid: z.string().max(255).optional(),
    ttclid: z.string().max(255).optional(),
    capturedAt: z.number().int().positive().optional(),
  })
  .strip();

const BODY = z
  .object({
    email: z.string().trim().email().max(320),
    pressRef: z.string().regex(/^[A-Za-z0-9_-]{43}$/).optional().catch(undefined),
    measurementConsent: z.boolean().optional(),
    // Launch-updates choice. Omitted means the preview form refused marketing.
    // A string is rejected with the rest of the body and grants nothing.
    emailMarketingConsent: z.boolean().optional(),
    googleClientId: z.string().regex(/^\d{1,20}\.\d{1,20}$/).optional().catch(undefined),
    submitEventId: z.string().regex(/^[A-Za-z0-9._:-]{8,64}$/).optional().catch(undefined),
    fbp: z.string().regex(/^fb\.\d+\.\d+\.[0-9]+$/).max(287).optional().catch(undefined),
    fbc: z.string().regex(/^fb\.\d+\.\d+\.[A-Za-z0-9_-]+$/).max(287).optional().catch(undefined),
    placement: z.enum(["hero", "offer"]),
    honeypot: z.string().max(200).optional(),
    locale: z.preprocess(
      (value) => (value === "en" || value === "fr" || value === "it" || value === "es" ? value : undefined),
      z.enum(["en", "fr", "it", "es"]).optional(),
    ),
    attribution: z.unknown().optional(),
  })
  .strip();

export type PreviewSignupJoinInput = {
  email: string;
  source: "hero" | "offer";
  honeypot?: string;
  pressRef?: string;
  measurementConsent: boolean;
  /** Always set. An omitted checkbox is a refusal, never a historic blank. */
  emailMarketingConsent: boolean;
  googleClientId?: string;
  submitEventId?: string;
  fbp?: string;
  fbc?: string;
  locale: PreviewLocale;
  attribution?: z.infer<typeof ATTRIBUTION> & { landingPath: string };
};

export type PreviewSignupJoin = (input: PreviewSignupJoinInput) => Promise<{
  status?: string;
  message?: string;
  handle?: string;
}>;

export type PreviewPoll = (handle: string) => Promise<{ status?: string }>;

const HANDLE = /^[A-Za-z0-9._:-]{16,900}$/;
const JSON_LIMIT = 8000;

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex, nofollow, noarchive",
    },
  });
}

/** Same-origin POST only. A missing Origin cannot register a lead. */
export function previewMutationAllowed(request: Request): boolean {
  let expected: string;
  try {
    expected = new URL(request.url).origin;
  } catch {
    return false;
  }
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return false;
  const origin = request.headers.get("origin");
  if (origin) return origin === expected;
  const referer = request.headers.get("referer");
  if (!referer) return false;
  try {
    return new URL(referer).origin === expected;
  } catch {
    return false;
  }
}

function landingPath(request: Request): string {
  const referer = request.headers.get("referer");
  if (!referer) return "/prelaunch-preview";
  try {
    const url = new URL(referer);
    if (url.origin !== new URL(request.url).origin) return "/prelaunch-preview";
    const path = url.pathname.slice(0, 200);
    return path.startsWith("/prelaunch-preview") ? path : "/prelaunch-preview";
  } catch {
    return "/prelaunch-preview";
  }
}

function publicSignup(result: { status?: string; message?: string; handle?: string }, locale: PreviewLocale) {
  if (result.status === "closed") {
    return {
      status: 200,
      body: {
        ok: true,
        status: "closed",
        message: localizeKnownFeedback(locale, "closed", result.message),
      },
    };
  }
  if (result.status === "already_verified") {
    return {
      status: 200,
      body: {
        ok: true,
        status: "already_verified",
        message: previewFeedback(locale, "already"),
      },
    };
  }
  if (result.status === "pending" && result.message) {
    const handle = typeof result.handle === "string" && HANDLE.test(result.handle) ? result.handle : undefined;
    return {
      status: 200,
      body: {
        ok: true,
        status: "pending",
        message: localizeKnownFeedback(locale, "pending", result.message),
        ...(handle ? { handle } : {}),
      },
    };
  }
  return { status: 500, body: { ok: false, status: "error", message: previewFeedback(locale, "error") } };
}

export function publicPoll(result: { status?: string }, locale: PreviewLocale = "en") {
  if (result.status === "verified") {
    return { ok: true, status: "verified", message: previewFeedback(locale, "verified") };
  }
  if (result.status === "pending") return { ok: true, status: "pending" };
  return { ok: true, status: "expired", message: previewFeedback(locale, "expired") };
}

/**
 * Registers through the injected waitlist join. Production passes `joinWaitlist`.
 * Tests pass a fake and never touch Notion, mail, or Stripe.
 */
export async function previewSignupResponse(
  request: Request,
  join: PreviewSignupJoin,
): Promise<Response> {
  const early = previewFeedback(resolveSignupLocale(request), "error");
  if (!previewMutationAllowed(request)) {
    return json(403, { ok: false, status: "error", message: early });
  }
  const type = (request.headers.get("content-type") ?? "").toLowerCase();
  if (!type.startsWith("application/json")) {
    return json(415, { ok: false, status: "error", message: early });
  }
  let text: string;
  try {
    text = await request.text();
  } catch {
    return json(400, { ok: false, status: "error", message: early });
  }
  if (text.length > JSON_LIMIT) {
    return json(413, { ok: false, status: "error", message: early });
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return json(400, { ok: false, status: "error", message: early });
  }
  const locale = resolveSignupLocale(request, raw);
  const parsed = BODY.safeParse(raw);
  if (!parsed.success) {
    const emailIssue = parsed.error.issues.some((issue) => issue.path[0] === "email");
    return json(400, {
      ok: false,
      status: emailIssue ? "invalid" : "error",
      message: previewFeedback(locale, emailIssue ? "invalidEmail" : "error"),
    });
  }
  const attribution = ATTRIBUTION.safeParse(parsed.data.attribution);
  const consent = parsed.data.measurementConsent === true && request.headers.get("sec-gpc") !== "1";
  const firstTouch = attribution.success ? attribution.data : {};
  const { googleClientId, submitEventId, fbp, fbc } = parsed.data;
  const input: PreviewSignupJoinInput = {
    email: parsed.data.email.toLowerCase(),
    source: parsed.data.placement,
    measurementConsent: consent,
    emailMarketingConsent: parsed.data.emailMarketingConsent === true,
    ...(parsed.data.pressRef ? { pressRef: parsed.data.pressRef } : {}),
    ...(consent ? { googleClientId, submitEventId, ...(fbp && { fbp }), ...(fbc && { fbc }) } : {}),
    locale,
    ...(parsed.data.honeypot ? { honeypot: parsed.data.honeypot } : {}),
    attribution: {
      ...(consent ? firstTouch : withoutClickIds(firstTouch)),
      landingPath: landingPath(request),
    },
  };
  try {
    const outcome = publicSignup(await join(input), locale);
    return json(outcome.status, outcome.body);
  } catch {
    return json(500, { ok: false, status: "error", message: previewFeedback(locale, "error") });
  }
}

export async function previewPollResponse(request: Request, poll: PreviewPoll): Promise<Response> {
  const early = previewFeedback(resolveSignupLocale(request), "error");
  if (!previewMutationAllowed(request)) {
    return json(403, { ok: false, status: "error", message: early });
  }
  const type = (request.headers.get("content-type") ?? "").toLowerCase();
  if (!type.startsWith("application/json")) {
    return json(415, { ok: false, status: "error", message: early });
  }
  let raw: unknown;
  try {
    const text = await request.text();
    if (text.length > JSON_LIMIT) return json(413, { ok: false, status: "error", message: early });
    raw = JSON.parse(text);
  } catch {
    return json(400, { ok: false, status: "error", message: early });
  }
  const locale = resolveSignupLocale(request, raw);
  const handle = raw && typeof raw === "object" && "handle" in raw ? (raw as { handle?: unknown }).handle : "";
  if (typeof handle !== "string" || !HANDLE.test(handle)) {
    return json(200, publicPoll({ status: "expired" }, locale));
  }
  try {
    return json(200, publicPoll(await poll(handle), locale));
  } catch {
    return json(500, { ok: false, status: "error", message: previewFeedback(locale, "error") });
  }
}
