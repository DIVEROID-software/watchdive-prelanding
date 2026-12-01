import { prepareCompatibilityRequest } from "@/lib/compatibility/context";
import { compatibilitySchemaReady } from "@/lib/compatibility/readiness.server";
import { publicPushConfig } from "@/lib/push/config";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { canonicalEmail, isDisposableEmail, isHeadlessUA, firstIp } from "./abuse";
import {
  REF_CODE_PATTERN,
  loadLegacyReferralCount,
} from "./referralCount";
import {
  ATTRIBUTION_VALUE_MAX,
  FBCLID_MAX,
  readSignupCountryProbe,
  sanitizeSignupAttribution,
  toLeadAttribution,
} from "@/lib/attribution";
import { createServiceDependencies, sanitizeServerError } from "@/lib/verification/deps.server";
import { sanitizePressRef } from "@/lib/press/pressAttribution.server";
import { createNotionRequest } from "@/lib/verification/notionLead";
import { persistableExperimentContext } from "@/lib/conversionExperimentContract";
import { COUNTABLE_STATUS_FILTER, conversionBlocked, WAITLIST_CLOSED_MESSAGE } from "@/lib/verification/contracts";
import { SUPPORTED_LOCALES } from "@/lib/i18n/locale";
import { referralProgramEnabled } from "@/lib/referral/program";
import { waitlistClosed } from "@/lib/waitlistProgress";
import { COUNT_RENDER_BUDGET_MS, createCountReader } from "@/lib/waitlistCount";
import { createNetworkGate } from "@/lib/verification/networkGate";
import { savePhoneOptInService } from "@/lib/verification/phoneOptIn";
import { networkKey, requireSecret } from "@/lib/verification/token";
import {
  confirmVerificationService,
  grantAttemptMeasurementService,
  grantConfirmationMeasurementService,
  pollVerificationService,
  withdrawAttemptMeasurementService,
  withdrawConfirmationMeasurementService,
  requestVerificationService,
} from "@/lib/verification/service";

// Waitlist signups are stored directly in a Notion database — no Supabase.
// Server-only: the Notion, Resend and signing secrets never reach the browser.
//
// Submitting the form does not join the waitlist. It arms a verification
// attempt and sends one transactional confirmation mail; the lead only counts,
// earns a referral link, or produces a conversion once the link is confirmed.
//
// Required env vars (set in .env locally / Vercel project settings in prod):
//   NOTION_API_KEY        — internal integration token (shared with the DB)
//   NOTION_WAITLIST_DB_ID — target database id
//   RESEND_API_KEY        — transactional sending key
//   WATCHDIVE_EMAIL_FROM  — verified sender address
//   WATCHDIVE_EMAIL_REPLY_TO      — optional reply-to
//   WATCHDIVE_PUBLIC_ORIGIN       — fixed https origin used to build the link
//   WATCHDIVE_VERIFICATION_SECRET — >= 32 bytes; signs tokens and handles
// The database needs these properties:
//   Email (title) · Phone (rich_text) · Source (select) · Signed up (date)
//   Ref code (rich_text) · Referred by (rich_text)
//   Canonical email (email, historically rich_text)
//   Flags (multi_select) · Suspect (checkbox)
// The legacy IP and User agent columns are deliberately not part of this flow:
// they are neither read nor written, not even as a digest.
//   Verification status (select) · Verification sent (date)
//   Verification expires (date) · Email verified (checkbox)
//   Verified at (date) · Verification sends (number)
//   Lead ID (rich_text) · Meta Event ID (rich_text)
//   UTM Source · UTM Medium · UTM Campaign · UTM Content · UTM Term (rich_text)
//   Landing path (rich_text)
//   Signup country · Signup country source (rich_text) · Signup country
//   observed (date) — written only when a new row is created, from the trusted
//   Vercel `x-vercel-ip-country` header. Off Vercel the header is ignored and
//   the cells say `unknown`. Until the columns exist, the create is retried
//   without them. No IP is stored. Existing rows are not backfilled.
//   Verification reminder (rich_text) — read and written only by the daily
//   reminder job (api.cron.verification-reminder). Until it exists the job
//   sends nothing; signups are unaffected.
//   Optional: a rich_text column for the Meta click id, named by
//   NOTION_FBCLID_PROPERTY (e.g. "FBCLID"). Unset = fbclid is not stored.

// Repeat-submit counters for one server process. The keyed digest of a client
// address is used as a map key here and nowhere else — it is never written to
// Notion, never logged, and never leaves memory.
const networkGate = createNetworkGate();

export const getAcquisitionReadiness = createServerFn({ method: "GET" }).handler(async () => ({
  compatibility: await compatibilitySchemaReady(process.env, (method, path) => createNotionRequest()(method, path)),
  push: publicPushConfig(process.env),
}));


type NotionQueryPage = {
  results?: unknown[];
  has_more?: boolean;
  next_cursor?: string | null;
};

async function notionFetch(path: string, body: unknown): Promise<NotionQueryPage> {
  // Reuse the verification store's bounded, redacted Notion client. In
  // particular, response bodies can echo rejected property values and must
  // never be surfaced by the public count endpoints.
  const { createNotionRequest } = await import("@/lib/verification/notionLead");
  return (await createNotionRequest()("POST", path, body)) as NotionQueryPage;
}

// Ref codes are 8 lowercase alphanumerics. Share targets sometimes glue the
// share text onto the link, so normalize to the same shape everywhere the code
// is written or looked up — otherwise attribution silently misses.
function sanitizeRef(v: string | undefined | null) {
  return (v ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 8);
}

// Comfortably past `fb.1.<13-digit time>.<click id>`, which is the longest
// shape either cookie takes.
const META_COOKIE_MAX = FBCLID_MAX + 32;

// Pixel cookie values are forwarded to Meta verbatim, so they are held to the
// characters their documented `fb.1.<time>.<id>` shape uses.
function sanitizeMetaCookie(value: string | undefined | null): string {
  return (value ?? "").replace(/[^A-Za-z0-9._-]/g, "").slice(0, META_COOKIE_MAX);
}

// Reads request metadata (IP, UA) inside a server fn. Header access can throw if
// there is no active request context, so it always degrades to empty strings.
function requestMeta(): { ip: string; ua: string } {
  try {
    const xff = getRequestHeader("x-forwarded-for") ?? getRequestHeader("x-real-ip");
    const ua = getRequestHeader("user-agent") ?? "";
    return { ip: firstIp(xff), ua };
  } catch {
    return { ip: "", ua: "" };
  }
}

/**
 * Global Privacy Control. Only the `Sec-GPC` request header counts, and only
 * the value `1`. A JSON field cannot turn it off: browsers forbid scripts
 * from setting this header, so a caller who can set it is the browser itself.
 */
function requestHasGpc(): boolean {
  try {
    return getRequestHeader("sec-gpc") === "1";
  } catch {
    return false;
  }
}

function serviceDependencies(meta: { ip?: string; ua?: string } = {}) {
  return createServiceDependencies({
    ...(meta.ip ? { ip: meta.ip } : {}),
    ...(meta.ua ? { ua: meta.ua } : {}),
    ...(requestHasGpc() ? { gpc: true } : {}),
  });
}

// Real (non-suspect) rows only — the number the counters and social proof show.
const NOT_SUSPECT = { property: "Suspect", checkbox: { equals: false } } as const;

// An unconfirmed address is not on the waitlist yet. Public numbers see
// confirmed rows plus legacy single opt-in rows, never pending or unsubscribed.
const COUNTABLE = { and: [NOT_SUSPECT, COUNTABLE_STATUS_FILTER] } as const;

// Keep the switch-off query identical to the legacy per-code lookup. The
// program's shared ledger is only loaded while Buddy Invite is enabled.
export const getReferralCount = createServerFn({ method: "POST" })
  .validator(z.object({ refCode: z.string().max(40) }))
  .handler(async ({ data }) => {
    const code = sanitizeRef(data.refCode);
    const dbId = process.env.NOTION_WAITLIST_DB_ID;
    if (!dbId || !code) return { count: 0 };
    try {
      if (referralProgramEnabled(process.env)) {
        if (!REF_CODE_PATTERN.test(code)) return { count: 0 };
        const [{ referralServiceDeps }, { getReferralProgressService }] = await Promise.all([
          import("@/lib/api/referral.functions"),
          import("@/lib/referral/service.server"),
        ]);
        const progress = await getReferralProgressService(code, await referralServiceDeps());
        return { count: progress.enabled ? progress.credited : 0 };
      }
      return { count: await loadLegacyReferralCount(notionFetch, dbId, code, COUNTABLE.and) };
    } catch (error) {
      throw sanitizeServerError("referral-count", error);
    }
  });

// Total signups — social proof ("N divers on the waitlist") and the "spots left"
// scarcity counter. Excludes suspect rows so abuse can't fake urgency. Cached
// 10s so ad traffic doesn't hammer the Notion API (rate limits).
let _waitlistCountCache: { at: number; count: number } | null = null;

// One counter, shared by the bar the visitor reads and the gate the submit
// passes through, so the drawn number and the enforced cap cannot disagree.
async function countableRows(dbId: string): Promise<number> {
  if (_waitlistCountCache && Date.now() - _waitlistCountCache.at < 10_000) {
    return _waitlistCountCache.count;
  }
  let count = 0;
  let cursor: string | undefined = undefined;
  let hasMore = true;
  while (hasMore) {
    const res = await notionFetch(`databases/${dbId}/query`, {
      filter: COUNTABLE,
      page_size: 100,
      ...(cursor ? { start_cursor: cursor } : {}),
    });
    count += res.results?.length ?? 0;
    hasMore = Boolean(res.has_more);
    cursor = res.next_cursor ?? undefined;
  }
  _waitlistCountCache = { at: Date.now(), count };
  return count;
}

/** Social signup uses the same cap as the email form. A failed read stays closed. */
export async function waitlistSignupOpen(): Promise<boolean> {
  const dbId = process.env.NOTION_WAITLIST_DB_ID;
  if (!dbId) return false;
  try {
    return !waitlistClosed(await countableRows(dbId));
  } catch {
    return false;
  }
}

// The figure the page shows. It is rendered on the server (the landing route
// loaders call this), so a crawler burst is answered from one short-lived
// cached read rather than a Notion query per request. `null` means the count
// could not be read: the page hides the figure instead of showing the
// off-platform baseline as if it were the whole list. The cap gate in
// `joinWaitlist` reads `countableRows` directly and is unaffected.
const publicCount = createCountReader(
  () => {
    const dbId = process.env.NOTION_WAITLIST_DB_ID;
    if (!dbId) throw new Error("NOTION_WAITLIST_DB_ID is not set");
    return countableRows(dbId);
  },
  // Logs the scope and the error's name only — never a Notion body or id.
  { onError: (error) => void sanitizeServerError("waitlist-count", error) },
);

export const getWaitlistCount = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ count: number | null }> => ({
    count: await publicCount.readWithin(COUNT_RENDER_BUDGET_MS),
  }),
);

/**
 * For a landing route loader: the live count, read during the server render so
 * the HTML and the hydrated page show the same figure. `null` when it cannot
 * be read — the figure is then hidden, never replaced by the baseline alone.
 */
export async function loadWaitlistCount(): Promise<number | null> {
  try {
    return (await getWaitlistCount()).count;
  } catch {
    return null;
  }
}

// Submitting arms a verification attempt, then returns pending. On Vercel the
// confirmation mail is registered with `waitUntil` before this returns, so
// provider latency is not part of the response. Outside that request context
// the same send is awaited. The pending answer is shared by new addresses,
// addresses already pending, and provider failures. It does not mean the
// message was accepted or the address was verified. `Verification sent` is
// written only after acceptance. At the
// owner’s request, already-verified addresses get an explicit notice; that
// notice does not grant inbox ownership or reservation access.
export const joinWaitlist = createServerFn({ method: "POST" })
  .validator(
    z.object({
      email: z.string().email().max(320),
      compatibility: z.object({ modelId: z.string().max(80), locale: z.enum(SUPPORTED_LOCALES), requested: z.literal(true) }).optional(),
      compatibilityCredential: z.string().max(1000).optional(),
      // Phone is deliberately not accepted here. The authenticated phone
      // opt-in endpoint records the normalized number together with consent.
      // The two form placements that exist. An open string would let a caller
      // invent Source values and pollute the CRM's select options.
      source: z.enum(["hero", "offer"]),
      referredBy: z.string().max(40).optional(),
      // A typed Buddy Invite code. A long paste is cut, never rejected: an
      // unreadable code must not block the signup. Ignored while the program
      // is off, so that payload matches a client that never sent the field.
      shareCode: z.preprocess(
        (value) => (typeof value === "string" ? value.slice(0, 64) : undefined),
        z.string().optional(),
      ),
      // Honeypot: a hidden field real users never see. Anything here = a bot.
      honeypot: z.string().max(200).optional(),
      // The browser's measurement choice, captured now and carried signed
      // through the token so the confirming browser cannot widen it.
      measurementConsent: z.boolean().default(false),
      // Optional so an already-open marketing tab keeps historic eligibility.
      // Preview always sends a boolean. A present boolean is the person's choice.
      emailMarketingConsent: z.boolean().optional(),
      // Email and confirmation-page language. It is signed into the
      // verification token rather than added to the CRM schema. Defaulting to
      // English keeps older clients and already-open tabs compatible.
      locale: z.enum(SUPPORTED_LOCALES).default("en"),
      // The first touch this browser recorded. Every field is attacker-supplied
      // and ends up in a CRM cell, so the length ceiling here is only the outer
      // bound — the values are re-sanitised below rather than trusted as sent.
      attribution: z
        .object({
          utmSource: z.string().max(ATTRIBUTION_VALUE_MAX).optional(),
          utmMedium: z.string().max(ATTRIBUTION_VALUE_MAX).optional(),
          utmCampaign: z.string().max(ATTRIBUTION_VALUE_MAX).optional(),
          utmContent: z.string().max(ATTRIBUTION_VALUE_MAX).optional(),
          utmTerm: z.string().max(ATTRIBUTION_VALUE_MAX).optional(),
          landingPath: z.string().max(ATTRIBUTION_VALUE_MAX).optional(),
          fbclid: z.string().max(FBCLID_MAX).optional(),
          gclid: z.string().max(FBCLID_MAX).optional(),
          gbraid: z.string().max(FBCLID_MAX).optional(),
          wbraid: z.string().max(FBCLID_MAX).optional(),
          ttclid: z.string().max(FBCLID_MAX).optional(),
          capturedAt: z.number().int().positive().optional(),
        })
        .optional(),
      // The browser's `Lead` event id, sent on the first submit only (never on
      // a resend), so the pixel and Conversions API legs carry one id and Meta
      // counts one Lead.
      submitEventId: z
        .string()
        .regex(/^[A-Za-z0-9._:-]{8,64}$/)
        .optional(),
      // Pixel cookies, forwarded so the server leg matches as well as the
      // browser one. Never stored — they go to Meta and nowhere else.
      googleClientId: z.string().max(41).optional(),
      fbp: z.string().max(META_COOKIE_MAX).optional(),
      fbc: z.string().max(META_COOKIE_MAX).optional(),
      // Same-session experiment context. A bad object is ignored below so it
      // cannot reject the signup or change this response.
      experiment: z.unknown().optional(),
      // Press link reference (?press_ref=). Loose on purpose: a malformed value
      // is dropped below rather than rejecting the signup.
      pressRef: z.string().max(100).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const dbId = process.env.NOTION_WAITLIST_DB_ID;
    if (!dbId) throw new Error("NOTION_WAITLIST_DB_ID is not set");

    // The page advertises a cap, so the cap has to bind. Checked before any row
    // is written or any mail is produced.
    if (waitlistClosed(await countableRows(dbId))) {
      return { ok: true, status: "closed", message: WAITLIST_CLOSED_MESSAGE } as const;
    }

    const compatibility = data.compatibility ? prepareCompatibilityRequest(data.compatibility) : null;
    const compatibilityEnabled = Boolean(compatibility && compatibility.locale === data.locale &&
      await compatibilitySchemaReady(process.env, (method, path) => createNotionRequest()(method, path)));
    if (data.compatibility && !compatibilityEnabled) throw new Error("Request unavailable");

    const email = data.email.trim().toLowerCase();
    const canonical = canonicalEmail(email);
    const { ip, ua } = requestMeta();

    // The network address and user agent are read, used, and dropped inside
    // this handler. Neither reaches Notion, and neither is logged. Only a keyed
    // network digest survives in process memory; the user agent becomes a flag.
    const verdict = networkGate.record(networkKey(ip, requireSecret(process.env)));

    // ---- Abuse signals (flag, don't lose the lead). Suspect rows are stored
    // for review but excluded from the public counters.
    const flags: string[] = [];
    if (data.honeypot && data.honeypot.trim()) flags.push("honeypot");
    if (isDisposableEmail(email)) flags.push("disposable");
    if (isHeadlessUA(ua)) flags.push("headless");
    // Kept as a review flag only. A shared office is not grounds to drop a real
    // lead — the counters already exclude suspect rows.
    if (verdict.repeat) flags.push("ip-repeat");

    // Re-derived from the payload rather than taken from it: the client-side
    // capture applies the same bounds, but nothing stops a caller posting
    // straight to this function with whatever it likes.
    const attribution = sanitizeSignupAttribution(data.attribution);
    // The pixel derives `_fbc` from an `fbclid` landing, but only if it ran at
    // all. When an ad blocker stopped it, the click id kept from that same
    // landing rebuilds the value in Meta's documented shape — which is the
    // difference between a matched click and an unattributed one.
    const submitFbc =
      sanitizeMetaCookie(data.fbc) ||
      (attribution.fbclid && attribution.capturedAt
        ? `fb.1.${attribution.capturedAt}.${attribution.fbclid}`
        : "");

    // The link wins. A typed code is resolved only while Buddy Invite is on
    // and this request has no link. Unknown, invalid and rate-limited codes
    // leave Referred by empty and set a non-blocking note. The raw code is
    // never stored.
    const linkRef = sanitizeRef(data.referredBy) || undefined;
    let referredBy = linkRef;
    let shareCodeNote: "ignored" | undefined;
    let shareLock: { pageId: string; code: string; custom: boolean } | null = null;
    if (
      referralProgramEnabled(process.env) &&
      !linkRef &&
      typeof data.shareCode === "string" &&
      data.shareCode.trim()
    ) {
      try {
        const [{ resolveShareCodeForSignup }, { signupShareLimiter }, { referralServiceDeps }] =
          await Promise.all([
            import("@/lib/referral/service.server"),
            import("@/lib/referral/shareLink.server"),
            import("@/lib/api/referral.functions"),
          ]);
        const resolved = await resolveShareCodeForSignup(
          data.shareCode,
          await referralServiceDeps(),
          signupShareLimiter(),
          ip || "unknown",
        );
        if (resolved && resolved !== "limited") {
          referredBy = resolved.refCode;
          shareLock = { pageId: resolved.pageId, code: resolved.code, custom: resolved.custom };
        } else {
          shareCodeNote = "ignored";
        }
      } catch {
        shareCodeNote = "ignored";
      }
    }

    let result;
    try {
      result = await requestVerificationService(
        {
          email,
          canonical,
          ...(compatibility ? { compatibility, compatibilityCredential: data.compatibilityCredential } : {}),
          source: data.source,
          ...(referredBy ? { referredBy } : {}),
          attribution: {
            ...toLeadAttribution(attribution),
            // Only when the CRM has a column for it (NOTION_FBCLID_PROPERTY).
            ...(data.measurementConsent &&
            getRequestHeader("sec-gpc") !== "1" &&
            attribution.fbclid &&
            process.env.NOTION_FBCLID_PROPERTY?.trim()
              ? { fbclid: attribution.fbclid }
              : {}),
          },
          // Country is not part of the client attribution object. The header
          // is read only when VERCEL=1; otherwise the probe carries no header.
          signupCountryProbe: readSignupCountryProbe({
            vercelEnv: process.env.VERCEL,
            readHeader: () => getRequestHeader("x-vercel-ip-country"),
          }),
          flags,
          suspect: flags.length > 0,
          measurementConsent: data.measurementConsent,
          ...(typeof data.emailMarketingConsent === "boolean"
            ? { emailMarketingConsent: data.emailMarketingConsent }
            : {}),
          googleClientId: data.googleClientId,
          // Kept with the lead only when measurement was allowed, so the
          // confirmation — usually opened in a mail app — can name the click.
          ...(data.measurementConsent && submitFbc ? { metaFbc: submitFbc } : {}),
          // The submit Lead's server leg is sent inside the service, after it
          // has read the row: one id per consent change, never past a refusal.
          ...(data.measurementConsent && sanitizeMetaCookie(data.fbp)
            ? { metaFbp: sanitizeMetaCookie(data.fbp) }
            : {}),
          ...(data.measurementConsent && data.submitEventId
            ? { submitEventId: data.submitEventId }
            : {}),
          locale: data.locale,
          ...(sanitizePressRef(data.pressRef) ? { pressRef: sanitizePressRef(data.pressRef) } : {}),
          networkSendBlocked: verdict.blocked,
          // New consented rows only. The service drops it again for repeats,
          // suspect rows, and blocked sends. The response stays generic.
          ...(() => {
            const experiment = persistableExperimentContext(data.experiment, {
              measurementConsent: data.measurementConsent,
              suspect: flags.length > 0,
              blocked: conversionBlocked(flags) || verdict.blocked,
            });
            if (
              data.experiment != null &&
              data.measurementConsent &&
              flags.length === 0 &&
              !verdict.blocked &&
              !conversionBlocked(flags) &&
              !experiment
            ) {
              console.error("[conversion-experiment] ignored malformed context");
            }
            return experiment ? { experiment } : {};
          })(),
        },
        { ...serviceDependencies({ ...(ip ? { ip } : {}), ...(ua ? { ua } : {}) }), compatibilityEnabled },
      );
    } catch (error) {
      throw sanitizeServerError("verification-request", error);
    }

    // Freeze the code only after a clean new pending signup that stored the
    // owner's ref. A resend of an address that was already pending also
    // returns "pending" and can lock even when Referred by was not rewritten;
    // the verification service does not say whether it wrote the cell.
    // Suspect and blocked signups do not lock. A failure here does not fail
    // the signup.
    if (
      shareLock &&
      result.status === "pending" &&
      flags.length === 0 &&
      !verdict.blocked
    ) {
      try {
        const [{ lockShareCodeAfterCredit }, { referralServiceDeps }] = await Promise.all([
          import("@/lib/referral/service.server"),
          import("@/lib/api/referral.functions"),
        ]);
        await lockShareCodeAfterCredit(shareLock, await referralServiceDeps());
      } catch {
        // The person is already on the list. A later signup through the code
        // tries the lock again.
      }
    }

    return shareCodeNote ? { ...result, shareCodeNote } : result;
  });

// The confirmation POST. The token reaches the server only here — it travelled
// in the mail link's fragment, which the browser never sends on a navigation,
// and the page hands it over from memory on a same-origin request the CSRF
// middleware has already validated.
export const confirmVerification = createServerFn({ method: "POST" })
  .validator(
    z.object({
      token: z.string().min(16).max(400),
      // Only sent when this browser already allows measurement.
      googleClientId: z.string().max(41).optional(),
      fbp: z.string().max(META_COOKIE_MAX).optional(),
      fbc: z.string().max(META_COOKIE_MAX).optional(),
      // This browser has a refusal stored: record it before anything is sent.
      refused: z.boolean().optional(),
    }),
  )
  .handler(async ({ data }) => {
    try {
      // The confirming request's own IP and user agent: a website conversion
      // without a user agent is one Meta cannot match to the person.
      const fbp = sanitizeMetaCookie(data.fbp);
      const fbc = sanitizeMetaCookie(data.fbc);
      return await confirmVerificationService(
        data.token,
        serviceDependencies(requestMeta()),
        { googleClientId: data.googleClientId, ...(fbp ? { fbp } : {}), ...(fbc ? { fbc } : {}) },
        { localRefusal: data.refused === true },
      );
    } catch (error) {
      throw sanitizeServerError("verification-confirm", error);
    }
  });

// The original tab waits here. The handle names an attempt, never a person.
export const pollVerification = createServerFn({ method: "POST" })
  .validator(z.object({ handle: z.string().min(16).max(900) }))
  .handler(async ({ data }) => {
    try {
      return await pollVerificationService(data.handle, serviceDependencies());
    } catch (error) {
      throw sanitizeServerError("verification-poll", error);
    }
  });

/** Explicit, optional SMS preference attached to the caller's signed signup. */
export const savePhoneOptIn = createServerFn({ method: "POST" })
  .validator(
    z.object({
      credential: z.object({
        kind: z.enum(["attempt", "confirmation"]),
        value: z.string().max(1000),
      }),
      phone: z.string().max(40),
      country: z.string().length(2).optional(),
      consent: z.boolean(),
      locale: z.enum(SUPPORTED_LOCALES),
    }),
  )
  .handler(async ({ data }) => {
    try {
      return await savePhoneOptInService(data, serviceDependencies());
    } catch (error) {
      throw sanitizeServerError("phone-optin", error);
    }
  });

// Measurement allowed after the submit — the inbox card in the submitting tab.
// Only that tab holds the signed poll handle. The answer is uniform.
export const grantAttemptMeasurement = createServerFn({ method: "POST" })
  .validator(
    z.object({
      handle: z.string().min(16).max(900),
      // Accepted and ignored. The response never echoes it: echoing the caller's
      // label, or the row's source, told a decoy apart from a real attempt.
      source: z.enum(["hero", "offer"]).optional(),
      googleClientId: z.string().max(41).optional(),
      fbp: z.string().max(META_COOKIE_MAX).optional(),
      fbc: z.string().max(META_COOKIE_MAX).optional(),
    }),
  )
  .handler(async ({ data }) => {
    try {
      const fbp = sanitizeMetaCookie(data.fbp);
      const fbc = sanitizeMetaCookie(data.fbc);
      return await grantAttemptMeasurementService(
        data.handle,
        {
          googleClientId: data.googleClientId,
          ...(fbp ? { fbp } : {}),
          ...(fbc ? { fbc } : {}),
        },
        serviceDependencies(requestMeta()),
      );
    } catch (error) {
      throw sanitizeServerError("measurement-grant-attempt", error);
    }
  });

// Measurement allowed on the confirmation page, which still holds the token in
// memory. The lead must already be confirmed.
export const grantConfirmationMeasurement = createServerFn({ method: "POST" })
  .validator(
    z.object({
      token: z.string().min(16).max(400),
      googleClientId: z.string().max(41).optional(),
      fbp: z.string().max(META_COOKIE_MAX).optional(),
      fbc: z.string().max(META_COOKIE_MAX).optional(),
    }),
  )
  .handler(async ({ data }) => {
    try {
      const fbp = sanitizeMetaCookie(data.fbp);
      const fbc = sanitizeMetaCookie(data.fbc);
      return await grantConfirmationMeasurementService(
        data.token,
        { googleClientId: data.googleClientId, ...(fbp ? { fbp } : {}), ...(fbc ? { fbc } : {}) },
        serviceDependencies(requestMeta()),
      );
    } catch (error) {
      throw sanitizeServerError("measurement-grant-confirmation", error);
    }
  });

// A refusal after the submit, while this browser still holds the attempt's
// handle (inbox card or the banner) or its token (confirmation page).
export const withdrawAttemptMeasurement = createServerFn({ method: "POST" })
  .validator(z.object({ handle: z.string().min(16).max(900) }))
  .handler(async ({ data }) => {
    try {
      return await withdrawAttemptMeasurementService(data.handle, serviceDependencies());
    } catch (error) {
      throw sanitizeServerError("measurement-withdraw-attempt", error);
    }
  });

export const withdrawConfirmationMeasurement = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string().min(16).max(400) }))
  .handler(async ({ data }) => {
    try {
      return await withdrawConfirmationMeasurementService(data.token, serviceDependencies());
    } catch (error) {
      throw sanitizeServerError("measurement-withdraw-confirmation", error);
    }
  });
