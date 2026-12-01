import { createHash } from "node:crypto";
import {
  prepareCompatibilityRequest,
  type CompatibilityRequest,
} from "../compatibility/context.ts";
// Policy for the transactional double opt-in flow. Every external system is
// injected, so the whole state machine runs in tests against fakes.
//
//   requestVerification — they submitted the form
//   confirmVerification — their tab POSTed the token from the mail
//   pollVerification    — the original tab is asking whether that happened
//   grant*Measurement   — they allowed advertising measurement after the submit
//
// Kept free of path-alias imports so `npm test` can load it directly.
import type {
  BrowserLead,
  BrowserRegistration,
  ConfirmResponse,
  LeadAttribution,
  LeadRecord,
  LeadStore,
  MeasurementGrantResponse,
  PendingResponse,
  PollResponse,
} from "./contracts.ts";
import {
  conversionBlocked,
  verificationSendBlocked,
  FLAG_MEASUREMENT_WITHDRAWN,
  MEASUREMENT_CONSENT_GRANTED,
  MEASUREMENT_CONSENT_LEAD_PENDING,
  MEASUREMENT_CONSENT_WITHDRAWN,
  MEASUREMENT_CONSENT_WITHHELD,
  GENERIC_PENDING_MESSAGE,
  SIGNUP_COUNTRY_SOURCE_VERCEL,
  MIN_RESPONSE_MS,
  POLL_HANDLE_TTL_MS,
  WITHDRAW_HANDLE_TTL_MS,
  VERIFICATION_MAX_SENDS,
  WELCOME_DELAY_MS,
  BUDDY_GUIDE_DELAY_MS,
  VERIFICATION_RESEND_COOLDOWN_MS,
  VERIFICATION_TTL_MS,
} from "./contracts.ts";
import {
  persistableExperimentContext,
  type ExperimentContext,
} from "../conversionExperimentContract.ts";
import type { PollGate } from "./pollGate.ts";
import type { VerificationMailer } from "./resend.ts";
import {
  deliverQueuedVerificationMail,
  settleVerificationMail,
  type AfterResponseHook,
} from "./asyncVerificationMail.ts";
import { observeSignupCountry, type SignupCountryProbe } from "../attribution.ts";
import { canonicalEmail } from "../api/abuse.ts";
import { deliverRetargetingLead, deliverRetargetingRegistration } from "../retargeting/capi.ts";
import { retargetingConsentFromRow, type RetargetingConsent } from "../retargeting/consent.ts";
import {
  planCompleteRegistration,
  planDurableLead,
  type MeasurementPlan,
} from "../retargeting/events.ts";
import { DEFAULT_LOCALE, isLocale, parseLocalePath, type Locale } from "../i18n/locale.ts";
import type { TokenEnvironment } from "./token.ts";
// Core-owned (feat/referral-core): `referralSecret(env)` → status-page signing
// key (derived from the verification secret; throws when that is unset, which
// the guard below treats like a missing origin); `statusUrl(origin, refCode,
// locale, secret)` and `rulesUrl(origin, locale)` build the guide's links.
import { referralSecret, rulesUrl, signStatusToken, statusUrl } from "../referral/statusToken.ts";
import { referralProgramEnabled } from "../referral/program.ts";
import { optOutAddressKey, rowOptedOut } from "../referral/notices.ts";
import {
  PRESS_SYNC_ACCEPTED,
  PRESS_SYNC_CONFIRMED,
  PRESS_SYNC_HELD,
  PRESS_SYNC_IGNORED,
  PRESS_SYNC_INVALID,
  PRESS_SYNC_PENDING,
  pressOutboxFor,
  type PressEnvironment,
  type PressStage,
} from "../press/pressAttribution.server.ts";
import {
  createVerificationToken,
  deterministicMetaEventId,
  isLeadId,
  isVerificationTokenShape,
  newLeadId,
  parseVerificationToken,
  rejectVerificationToken,
  requirePublicOrigin,
  requireSecret,
  signPollHandle,
  verifyPollHandle,
} from "./token.ts";
import {
  measurementFromCell,
  noteStageMeasurement,
  noteStageSignup,
  noteStageVerified,
} from "../stageScore/observe.ts";
import {
  attemptEmailMarketingConsent,
  durableEmailMarketingConsent,
  EmailMarketingConsentUnstored,
  explicitMarketingRefusal,
  marketingSendAllowed,
  parseEmailMarketingConsent,
  pendingEmailMarketingConsent,
  promotedEmailMarketingConsent,
} from "./emailMarketingConsent.ts";
import {
  isWelcomeProviderId,
  parseWelcomeSchedule,
  WELCOME_SCHEDULE_UNTRACKED,
  welcomeScheduleCell,
  welcomeScheduleTerminal,
  WelcomeScheduleUnstored,
} from "./welcomeSchedule.ts";

/**
 * Meta cookies of the browser that produced a conversion. The click cookie is
 * what ties a confirmation — usually opened in a mail app, not the browser the
 * ad opened — to the ad. The request's network address and user agent never
 * enter this module: the server function adds them when it assembles the
 * dispatchers (`createServiceDependencies`).
 */
export type ConversionContext = {
  googleClientId?: string;
  fbp?: string;
  fbc?: string;
};

export type VerifiedLeadDispatch = (
  input: {
    eventId: string;
    email: string;
    phone?: string;
    source: string;
    landingPath?: string;
    /**
     * Re-reads the row. The dispatcher calls it between the website event and
     * the CRM event, so a refusal that commits during the first stops the second.
     */
    stillAllowed?: () => Promise<boolean>;
  } & ConversionContext,
) => Promise<void | boolean>;

/** The submit-time `Lead`, sent late when measurement is allowed after the submit. */
export type SubmitLeadDispatch = (
  input: {
    eventId: string;
    email: string;
    phone?: string;
    source: string;
    landingPath?: string;
    utm?: LeadRecord["utm"];
  } & ConversionContext,
) => Promise<boolean>;

export type RequestVerificationInput = {
  compatibility?: CompatibilityRequest;
  /** Existing pending row may only receive new context with its signed live attempt. */
  compatibilityCredential?: string;
  email: string;
  canonical: string;
  phone?: string;
  source: string;
  referredBy?: string;
  flags: string[];
  suspect: boolean;
  /**
   * The first touch this browser recorded. Reaches the row only through
   * `createPending`, so a resend cannot rewrite the campaign of a lead that has
   * already been attributed.
   */
  attribution?: LeadAttribution;
  /**
   * Server-owned country sensor for a new row. Callers that omit it do not
   * write a country. A resend never applies it: `startAttempt` leaves the
   * original observation in place.
   */
  signupCountryProbe?: SignupCountryProbe;
  /** The browser's measurement choice at submit time. */
  measurementConsent: boolean;
  googleClientId?: string;
  /** Meta click cookie, stored only when `measurementConsent` is true. */
  metaFbc?: string;
  /** Meta browser cookie, forwarded (never stored) when `measurementConsent` is true. */
  metaFbp?: string;
  /**
   * The id the browser's own `Lead` carried on this submit. When present it is
   * the one id the server sends for the submit Lead of the consent change this
   * request makes, so the two legs dedupe.
   */
  submitEventId?: string;
  /** Language selected on the page. Defaults to English for legacy callers. */
  locale?: Locale;
  /** True when this network has produced too many recent signups to keep mailing. */
  networkSendBlocked: boolean;
  /** Stored only on a new consented, non-suspect row. */
  experiment?: ExperimentContext;
  /** New rows only. Defaults to email. A resend does not write this. */
  signupMethod?: "email" | "google" | "apple";
  googleSubject?: string;
  appleSubject?: string;
  authVerificationProvenance?: string;
  signupLocale?: string;
  /** Social creates fail closed when the provider subject column is missing. */
  requireProviderSubject?: boolean;
  /** Well-formed press link reference (`?press_ref=`), kept on a new row only. */
  pressRef?: string;
  /**
   * Explicit marketing choice for this submit. Omitted means the caller is a
   * historic route: do not write the cell. `false` is a refusal.
   */
  emailMarketingConsent?: boolean;
  /**
   * Native Instant Form confirmation only. Website callers omit it.
   * The mailer uses it only when it matches the stable ingester key.
   */
  nativeConfirmationKey?: string;
};

export type ServiceDependencies = {
  /** Server schema/readiness gate; false by default. */
  compatibilityEnabled?: boolean;
  store: LeadStore;
  mailer: VerificationMailer;
  /** ON-only best-effort public code for the verified row’s welcome guide. */
  resolveWelcomeShareCode?: (refCode: string) => Promise<string | null>;
  env?: TokenEnvironment;
  now?: () => Date;
  leadId?: () => string;
  refCode?: () => string;
  dispatchVerifiedLead?: VerifiedLeadDispatch;
  captureGoogleContext?: (
    email: string,
    clientId: unknown,
    allowed: boolean,
    options?: { keepExisting?: boolean },
  ) => Promise<void>;
  forgetGoogleContext?: (email: string) => Promise<void>;
  /** Canonical verified GA4 sign_up. Repeats collapse inside that sender. */
  dispatchGoogleVerified?: (row: LeadRecord, allowed: () => Promise<boolean>) => Promise<void>;
  /** Historical submit Lead. The durable signup path does not call this. */
  dispatchSubmitLead?: SubmitLeadDispatch;
  /** Prospective Lead and CompleteRegistration. Absent calls the retargeting deliverers. */
  dispatchDurableMeasurement?: (input: {
    plan: MeasurementPlan;
    consent: RetargetingConsent;
    email: string;
    landingPath?: string | null;
    fbp?: string | null;
    fbc?: string | null;
    ip?: string | null;
    ua?: string | null;
    nowSeconds?: number;
  }) => Promise<void>;
  /** Per-attempt limit on grant/withdraw calls. Defaults to one per process. */
  grantGate?: (leadId: string) => boolean;
  /** Refusals have their own replay budget. */
  withdrawGate?: (leadId: string) => boolean;
  /** Trusted Sec-GPC request header, never the JSON body. */
  gpc?: boolean;
  /** Test seam for the response floor. */
  sleep?: (ms: number) => Promise<void>;
  /** Shields the store from replayed poll bursts. */
  pollGate?: PollGate<PollResponse>;
  /**
   * Told when a confirmation mail could not be handed to the provider. Gets
   * the raw error only so it can classify it; it must not put anything from it
   * but the fixed failure class into an alert. Never allowed to fail a submit.
   */
  onDeliveryFailure?: (error: unknown) => Promise<void> | void;
  /**
   * Runs the confirmation-mail promise after the HTTP response when the
   * platform can keep the isolate alive. Production passes Vercel
   * `waitUntil`. Absent, or a hook that throws: the same send is awaited
   * before the response. The promise is never left without a catch.
   */
  scheduleAfterResponse?: AfterResponseHook;
  /**
   * Reports a completed press-attributed signup to the press tracker
   * (pressAttribution.server.ts). Absent = no live report; the row still keeps
   * the reference and the replay sends what is owed. Must not throw.
   */
  reportPress?: (
    stage: PressStage,
    row: { pageId: string; pressOutbox?: string; occurredAt: string },
  ) => Promise<unknown>;
};

/** Longest a live press report may hold a response; the replay covers the rest. */
const PRESS_REPORT_WAIT_MS = 1500;

/**
 * The press reference a brand-new row keeps. Held, not reported: a submitted
 * form only arms a verification attempt and is not a signup.
 */
function pressOutboxField(
  input: RequestVerificationInput,
  signedUpAt: string,
  flagged: boolean,
  env: unknown,
): { pressOutbox?: string; pressSync?: string } {
  const pressOutbox = pressOutboxFor(
    { pressRef: input.pressRef, canonical: input.canonical, signedUpAt, flagged },
    env as PressEnvironment,
  );
  return pressOutbox ? { pressOutbox, pressSync: PRESS_SYNC_HELD } : {};
}

function pressOwed(stage: PressStage, state: string | undefined): boolean {
  if (stage === "accepted")
    return !state || state === PRESS_SYNC_HELD || state === PRESS_SYNC_PENDING;
  return (
    state !== PRESS_SYNC_CONFIRMED && state !== PRESS_SYNC_IGNORED && state !== PRESS_SYNC_INVALID
  );
}

/**
 * Live report for a row that just became a completed signup. Never throws and
 * waits at most PRESS_REPORT_WAIT_MS; what does not finish is replayed.
 */
export async function reportPressNow(
  dependencies: ServiceDependencies,
  stage: PressStage,
  row: Pick<LeadRecord, "pageId" | "pressOutbox" | "pressSync">,
  now: Date,
): Promise<void> {
  if (!row.pressOutbox || !dependencies.reportPress || !pressOwed(stage, row.pressSync)) return;
  const report = dependencies
    .reportPress(stage, {
      pageId: row.pageId,
      pressOutbox: row.pressOutbox,
      occurredAt: now.toISOString(),
    })
    .catch(() => undefined);
  await Promise.race([report, (dependencies.sleep ?? defaultSleep)(PRESS_REPORT_WAIT_MS)]);
}

function newSignupCountry(
  input: RequestVerificationInput,
  observedAt: Date,
): { signupCountry?: ReturnType<typeof observeSignupCountry> } {
  if (!input.signupCountryProbe) return {};
  return {
    signupCountry: observeSignupCountry({
      trustedVercel: input.signupCountryProbe.trustedVercel,
      header: input.signupCountryProbe.header,
      observedAt,
    }),
  };
}

function leadExperiment(input: RequestVerificationInput): { experiment?: ExperimentContext } {
  const experiment = persistableExperimentContext(input.experiment, {
    measurementConsent: input.measurementConsent,
    suspect: input.suspect,
    blocked: conversionBlocked(input.flags) || input.networkSendBlocked,
  });
  return experiment ? { experiment } : {};
}

function pendingResponse(handle: string): PendingResponse {
  return { ok: true, status: "pending", message: GENERIC_PENDING_MESSAGE, handle };
}

/** Identity columns for a new row only. `startAttempt` never calls this. */
function newRowIdentity(input: RequestVerificationInput) {
  const signupMethod = input.signupMethod ?? "email";
  return {
    signupMethod,
    ...(input.authVerificationProvenance
      ? { authVerificationProvenance: input.authVerificationProvenance }
      : signupMethod === "email"
        ? { authVerificationProvenance: "email:double-opt-in" as const }
        : {}),
    ...(input.googleSubject ? { googleSubject: input.googleSubject } : {}),
    ...(input.appleSubject ? { appleSubject: input.appleSubject } : {}),
    signupLocale: isLocale(input.signupLocale)
      ? input.signupLocale
      : (input.locale ?? DEFAULT_LOCALE),
    ...(input.requireProviderSubject ? { requireProviderSubject: true as const } : {}),
  };
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Holds every submit open for the same minimum. A cheap path — already
 * confirmed, inside the cooldown, suppressed for abuse — would otherwise answer
 * visibly faster than a real one, and the response time would say what the
 * response body refuses to.
 */
async function withResponseFloor<T>(
  startedAtMs: number,
  nowMs: () => number,
  sleep: (ms: number) => Promise<void>,
  result: T,
): Promise<T> {
  const elapsed = nowMs() - startedAtMs;
  if (elapsed < MIN_RESPONSE_MS) await sleep(MIN_RESPONSE_MS - elapsed);
  return result;
}

/**
 * Cooldown normally runs from the recorded send. When that write failed after a
 * message actually went out, `Verification sent` is missing and the attempt
 * would look mailable again — so the attempt's own start, recoverable as
 * `Verification expires` minus the TTL, is the fallback. Erring towards "a mail
 * may already have gone" is the safe direction: the cost is a delayed resend,
 * not a duplicate message.
 */
/** Owner-authorized repeat QA inbox; never grants authentication by address alone. */
function ownerTestInbox(email: string): boolean {
  return email.trim().toLowerCase() === "jay@diveroid.com";
}

function attemptCooled(record: LeadRecord | undefined, nowMs: number): boolean {
  if (!record) return true;
  const sentAt = record.sentAt ? Date.parse(record.sentAt) : Number.NaN;
  if (Number.isFinite(sentAt)) return nowMs - sentAt >= VERIFICATION_RESEND_COOLDOWN_MS;

  const expiresAt = record.expiresAt ? Date.parse(record.expiresAt) : Number.NaN;
  if (Number.isFinite(expiresAt)) {
    const attemptStartedAt = expiresAt - VERIFICATION_TTL_MS;
    return nowMs - attemptStartedAt >= VERIFICATION_RESEND_COOLDOWN_MS;
  }
  return true;
}

function stageScoreEnabled(): boolean {
  return process.env.WATCHDIVE_STAGE_SCORE_INTEGRATION === "enabled";
}

function stageSource(input: { signupMethod?: string }): "email" | "oauth" {
  return input.signupMethod === "google" || input.signupMethod === "apple" ? "oauth" : "email";
}

async function recordStageSignup(
  input: RequestVerificationInput,
  at: string,
  measurementCell: string,
  suppressedRow: boolean,
): Promise<void> {
  if (!stageScoreEnabled() || ownerTestInbox(input.email)) return;
  await noteStageSignup({
    email: input.email,
    at,
    source: stageSource(input),
    measurementCell,
    suspect: input.suspect === true,
    suppressed: suppressedRow,
    // A bare signup payload cannot confer phone consent or a phone score.
    phonePresent: false,
  });
}

async function recordStageVerified(
  email: string,
  at: string,
  source: "email" | "oauth",
): Promise<void> {
  if (!stageScoreEnabled() || ownerTestInbox(email)) return;
  await noteStageVerified({ email, at, source });
}

async function recordStageMeasurementCell(
  email: string,
  at: string,
  cell: string | undefined,
): Promise<void> {
  if (!stageScoreEnabled()) return;
  await noteStageMeasurement({ email, at, measurement: measurementFromCell(cell) });
}

export async function requestVerificationService(
  input: RequestVerificationInput,
  dependencies: ServiceDependencies,
): Promise<PendingResponse> {
  const env = dependencies.env ?? process.env;
  const secret = requireSecret(env);
  const publicOrigin = requirePublicOrigin(env);
  const clock = dependencies.now ?? (() => new Date());
  const sleep = dependencies.sleep ?? defaultSleep;
  const startedAtMs = clock().getTime();
  const floor = <T>(result: T) =>
    withResponseFloor(startedAtMs, () => clock().getTime(), sleep, result);

  const now = clock();
  const mintLeadId = dependencies.leadId ?? newLeadId;
  const { store } = dependencies;
  const consentRequested = !ownerTestInbox(input.email) && !dependencies.gpc && input.measurementConsent;

  // Every early return still hands back a well-formed handle naming an attempt
  // no row carries. The caller cannot tell a skipped send from a real one.
  const decoyHandle = () =>
    signPollHandle(mintLeadId(), now.getTime(), consentRequested, secret, input.email);

  const compatibility = input.compatibility
    ? prepareCompatibilityRequest(input.compatibility)
    : null;
  if (
    input.compatibility &&
    (!compatibility ||
      !dependencies.compatibilityEnabled ||
      compatibility.locale !== (input.locale ?? DEFAULT_LOCALE))
  ) {
    throw new Error("Compatibility request unavailable");
  }
  const existing = await store.findByEmail(input.canonical, input.email);
  const compatibilityProof =
    compatibility && existing && input.compatibilityCredential
      ? verifyPollHandle(input.compatibilityCredential, secret, now.getTime(), POLL_HANDLE_TTL_MS)
      : undefined;
  const ownCompatibilityAttempt = Boolean(
    compatibilityProof && compatibilityProof.leadId === existing?.leadId,
  );

  // Disposable and headless submits still write a review row and send no
  // message. A honeypot alone does not: the hidden field was named like an
  // organization input, so a real browser could fill it. The flag stays, and
  // it still disqualifies measurement, welcome, and referral credit.
  const hardBlocked = verificationSendBlocked(input.flags) || input.networkSendBlocked;
  const trapReplay = input.flags.includes("honeypot") && !hardBlocked;
  const quiet = hardBlocked || trapReplay;

  // A returning subscriber receives a fresh signed email without clearing verification,
  // payment, consent, or the identity referenced by existing links.
  if (existing && !quiet &&
      existing.status !== "unsubscribed" && (existing.status === "verified" || existing.emailVerified)) {
    if (!attemptCooled(existing, now.getTime()) || !store.noteVerificationSend)
      return floor(pendingResponse(decoyHandle()));
    // Keep repeat verification bounded without a permanent lifetime lockout.
    if (!ownerTestInbox(input.email) && existing.sends >= VERIFICATION_MAX_SENDS &&
        existing.sentAt && now.getTime() - Date.parse(existing.sentAt) < 24 * 60 * 60 * 1000)
      return floor(pendingResponse(decoyHandle()));
    const mailLocale = input.locale ?? DEFAULT_LOCALE;
    const repeatLeadId = isLeadId(existing.leadId) ? existing.leadId : mintLeadId();
    // The cell stays as it is until this link is confirmed. An explicit
    // decline is a new opt-out. An explicit grant is a new opt-in only when
    // the cell is empty or the grant is still uncommitted, and the row is
    // not already unsubscribed or suppressed. A stored decline has no
    // resubscribe in this flow. A legacy resend mints no marketing bit.
    const storedKind = parseEmailMarketingConsent(existing.emailMarketingConsent);
    const freshOptIn =
      input.emailMarketingConsent === true &&
      !rowOptedOut(existing) &&
      (storedKind === "absent" || storedKind === "pending-granted");
    const optOut = input.emailMarketingConsent === false;
    const scopedChoice = freshOptIn ? true : optOut ? false : undefined;
    const repeatExpiresMs = now.getTime() + VERIFICATION_TTL_MS;
    const token = createVerificationToken(
      repeatLeadId,
      repeatExpiresMs,
      false,
      secret,
      mailLocale,
      scopedChoice,
    );
    const signedExpiry = new Date(Math.floor(repeatExpiresMs / 1000) * 1000).toISOString();
    const digest = scopedChoice === undefined ? undefined : verificationChoiceDigest(token);
    await store.noteVerificationSend(existing.pageId, {
      sends: existing.sends + 1,
      sentAt: now.toISOString(),
      ...(!isLeadId(existing.leadId) ? { leadId: repeatLeadId } : {}),
      ...(digest ? { expiresAt: signedExpiry, verificationChoiceDigest: digest } : {}),
    });
    const fresh = await store.reread(existing.pageId);
    if (!fresh || fresh.status === "unsubscribed" || fresh.leadId !== repeatLeadId)
      return floor(pendingResponse(decoyHandle()));
    if (digest && fresh.verificationChoiceDigest !== digest) throw new EmailMarketingConsentUnstored();
    await dependencies.mailer.send({ to: existing.email, token, leadId: mintLeadId(), publicOrigin, locale: mailLocale });
    // A decoy poll handle keeps the signup tab pending until the mailbox owner
    // follows the signed link. Publicly typing the address conveys no access.
    return floor(pendingResponse(decoyHandle()));
  }

  // Measurement allowed on this submit for an address that already has a row
  // (in any of the paths below, decoys included): one grant, and at most one
  // submit Lead for it — under the browser's id when this request is the one
  // that moved the row from withheld. The response floor covers the time.
  if (existing && !quiet && consentRequested) {
    await grantFromSubmit(existing, input, dependencies, secret);
  }

  if (existing && existing.status !== "pending" && existing.status !== "legacy") {
    return floor(pendingResponse(decoyHandle()));
  }
  if (existing?.emailVerified) return floor(pendingResponse(decoyHandle()));
  // An imported interest declaration is not mailbox verification. Reuse its
  // row and arm a real signed verification attempt on this explicit submit.

  if (
    existing &&
    (!attemptCooled(existing, now.getTime()) || existing.sends >= VERIFICATION_MAX_SENDS)
  ) {
    return floor(
      pendingResponse(ownCompatibilityAttempt ? input.compatibilityCredential! : decoyHandle()),
    );
  }

  const leadId = mintLeadId();
  const expiresAt = new Date(now.getTime() + VERIFICATION_TTL_MS).toISOString();
  // A honeypot flag still blocks the conversion, so the mailed link does not
  // carry a measurement grant. A clean submit is unchanged.
  const measurementOpen =
    consentRequested && !conversionBlocked(input.flags) && !input.networkSendBlocked;
  const handle = signPollHandle(leadId, now.getTime(), measurementOpen, secret, input.email);

  // A suppressed submit must not touch a row that already exists. Arming a new
  // attempt would replace `Lead ID` and kill a live confirmation link — which
  // would hand anyone who can trip a honeypot a way to cancel somebody else's
  // pending signup by replaying their address. A honeypot on this request
  // therefore never rewrites an existing row. It does not scan or mail rows
  // that are already stored. Only a brand-new address is created here, and a
  // hard block gets that row purely so the attempt is reviewable.
  if (hardBlocked || (trapReplay && existing)) {
    if (!existing) {
      await store.createPending({
        email: input.email,
        canonical: input.canonical,
        source: input.source,
        refCode: (dependencies.refCode ?? defaultRefCode)(),
        ...(input.referredBy ? { referredBy: input.referredBy } : {}),
        ...(input.attribution ? { attribution: input.attribution } : {}),
        ...newSignupCountry(input, now),
        flags: input.flags,
        suspect: input.suspect,
        signedUpAt: now.toISOString(),
        leadId,
        expiresAt,
        // Nothing was sent for it: a later consented, non-abusive submit can
        // still open its one submit Lead. Empty is only for pre-release rows.
        measurementState: MEASUREMENT_CONSENT_WITHHELD,
        ...newRowIdentity(input),
        ...pressOutboxField(input, now.toISOString(), true, env),
      });
      await recordStageSignup(input, now.toISOString(), MEASUREMENT_CONSENT_WITHHELD, true);
    }
    return floor(pendingResponse(decoyHandle()));
  }

  // Model context never overwrites another person's row by public email lookup.
  // A new request is durable with the new lead; a pending resend needs its current signed handle.
  if (compatibility && existing) {
    if (!ownCompatibilityAttempt || !store.recordCompatibility) {
      return floor(pendingResponse(decoyHandle()));
    }
    await store.recordCompatibility(existing.pageId, compatibility);
    const reread = await store.reread(existing.pageId);
    if (
      !reread ||
      reread.leadId !== existing.leadId ||
      reread.status !== "pending" ||
      reread.emailVerified ||
      reread.compatibility?.modelId !== compatibility.modelId ||
      reread.compatibility.locale !== compatibility.locale
    ) {
      return floor(pendingResponse(decoyHandle()));
    }
  }

  const mailLocale =
    compatibility && isLocale(existing?.signupLocale)
      ? existing.signupLocale
      : (input.locale ?? DEFAULT_LOCALE);
  let record: LeadRecord;
  if (existing) {
    // Count the attempt before it can fail, so a provider stuck at 500 cannot
    // be used to keep re-arming a send.
    // A later website submit can fill a blank country from a trusted Vercel
    // header. An existing country stays, including a native form market.
    // An off-Vercel call must not stamp `unknown` into the blank cell.
    // Locale is not a country.
    const observed = existing.signupCountry
      ? undefined
      : newSignupCountry(input, now).signupCountry;
    const countryFill =
      observed?.countrySource === SIGNUP_COUNTRY_SOURCE_VERCEL ? observed : undefined;
    if (typeof input.emailMarketingConsent === "boolean") {
      // Persist the choice before rotating the lead id. A missed write must
      // not kill the previous link or leave a historic blank that a later
      // path could confirm.
      try {
        await syncEmailMarketingIntent(
          store,
          existing.pageId,
          input.emailMarketingConsent,
          existing,
        );
        const storedConsent = await store.reread(existing.pageId);
        const storedKind = parseEmailMarketingConsent(storedConsent?.emailMarketingConsent);
        const pending = pendingEmailMarketingConsent(input.emailMarketingConsent);
        const held =
          storedConsent?.emailMarketingConsent === pending ||
          storedKind === "granted" ||
          storedKind === "declined" ||
          storedKind === "unrecognised";
        if (!held) throw new EmailMarketingConsentUnstored();
      } catch (error) {
        if (error instanceof EmailMarketingConsentUnstored) throw error;
        throw new EmailMarketingConsentUnstored();
      }
    }
    await store.startAttempt(existing.pageId, {
      leadId,
      expiresAt,
      sends: existing.sends + 1,
      verificationAttemptLocale: mailLocale,
      ...(countryFill ? { signupCountry: countryFill } : {}),
    });
    if (typeof input.emailMarketingConsent !== "boolean") {
      await syncEmailMarketingIntent(store, existing.pageId, undefined, existing);
    }
    record = existing;
  } else {
    record = await store.createPending({
      ...(compatibility ? { compatibility } : {}),
      email: input.email,
      canonical: input.canonical,
      source: input.source,
      refCode: (dependencies.refCode ?? defaultRefCode)(),
      ...(input.referredBy ? { referredBy: input.referredBy } : {}),
      ...(input.attribution ? { attribution: input.attribution } : {}),
      ...newSignupCountry(input, now),
      flags: input.flags,
      suspect: input.suspect,
      signedUpAt: now.toISOString(),
      leadId,
      expiresAt,
      ...(measurementOpen && input.metaFbc ? { metaFbc: input.metaFbc } : {}),
      ...leadExperiment({ ...input, measurementConsent: measurementOpen }),
      measurementState: measurementOpen
        ? MEASUREMENT_CONSENT_GRANTED
        : MEASUREMENT_CONSENT_WITHHELD,
      ...newRowIdentity(input),
      ...pressOutboxField(input, now.toISOString(), input.suspect, env),
      ...(typeof input.emailMarketingConsent === "boolean"
        ? { emailMarketingConsent: pendingEmailMarketingConsent(input.emailMarketingConsent) }
        : {}),
    });
    if (
      compatibility &&
      (record.compatibility?.modelId !== compatibility.modelId ||
        record.compatibility.locale !== compatibility.locale)
    ) {
      throw new Error("Compatibility context was not persisted");
    }
    await recordStageSignup(
      input,
      now.toISOString(),
      measurementOpen ? MEASUREMENT_CONSENT_GRANTED : MEASUREMENT_CONSENT_WITHHELD,
      false,
    );
    // Durable Lead for this new row only. The public response stays generic.
    // The historical browser-id Lead stopped in this same edit.
    // A honeypot flag keeps this closed: the confirmation can still be mailed.
    if (measurementOpen) {
      await emitDurableSignupLead(
        record.pageId,
        submitContext(input),
        dependencies,
        secret,
        Math.floor(now.getTime() / 1000),
      ).catch(() => undefined);
    }
  }

  if (dependencies.captureGoogleContext) {
    try {
      const fresh = measurementOpen ? await dependencies.store.reread(record.pageId) : undefined;
      await dependencies.captureGoogleContext(
        record.email,
        input.googleClientId,
        Boolean(fresh && measurementAllows(fresh, false)),
      );
    } catch {
      /* An unavailable consent read is not a refusal or a signup failure. */
    }
  }

  let marketingChoice =
    typeof input.emailMarketingConsent === "boolean" ? input.emailMarketingConsent : undefined;
  if (typeof marketingChoice !== "boolean" && existing) {
    try {
      const freshConsent = await store.reread(record.pageId);
      const carried = attemptEmailMarketingConsent(freshConsent?.emailMarketingConsent);
      if (typeof carried === "boolean") marketingChoice = carried;
    } catch {
      // A missed reread does not invent a choice. Confirmation still reads the cell.
    }
  }
  const token = createVerificationToken(
    leadId,
    now.getTime() + VERIFICATION_TTL_MS,
    measurementOpen,
    secret,
    mailLocale,
    marketingChoice,
  );

  // The attempt row is already durable. `Verification sent` is written only
  // after the provider accepts this exact attempt. The public answer stays
  // pending: it is not a claim that the message was accepted or that the
  // address is verified. With no hook, the send is still awaited here so
  // tests stay deterministic. A hook that throws is awaited the same way.
  const mailDispatchMode = await settleVerificationMail(dependencies.scheduleAfterResponse, () =>
    deliverQueuedVerificationMail({
      store,
      mailer: dependencies.mailer,
      pageId: record.pageId,
      leadId,
      mail: {
        to: input.email,
        token,
        leadId,
        publicOrigin,
        locale: mailLocale,
        ...(compatibility ? { compatibility } : {}),
        ...(input.nativeConfirmationKey ? { idempotencyKey: input.nativeConfirmationKey } : {}),
      },
      now: clock,
      onDeliveryFailure: dependencies.onDeliveryFailure,
    }),
  );
  console.info("[watchdive] verification_mail_dispatch", {
    mode: mailDispatchMode,
    at: new Date().toISOString(),
  });
  return floor(pendingResponse(handle));
}

/**
 * Hands the welcome mail to the provider with a hold. Resend keeps the message
 * until then, so the delay needs no scheduler of ours and survives a redeploy.
 *
 * With Buddy Invite switched off (the default until the owner's final go-live)
 * this is exactly the legacy welcome: invite link only, WELCOME_DELAY_MS
 * (24 hours). Switched on, it is the program guide (rewards, status page,
 * rules) after BUDDY_GUIDE_DELAY_MS (30 minutes).
 *
 * Keyed on the lead inside the mailer, so two racing confirmations and a later
 * click of the same link all converge on one scheduled message. A failure never
 * un-confirms a confirmed address: `Welcome email` simply stays empty and the
 * next confirmation of the same link tries again.
 */
/**
 * Writes a pending choice after a new attempt. An omitted choice leaves a
 * pending cell in place, so a later signed confirmation of that attempt
 * still has the refusal or the grant. A verified row and a durable or
 * unreadable cell are left alone: an anonymous submit is not proof.
 */
async function syncEmailMarketingIntent(
  store: LeadStore,
  pageId: string,
  choice: boolean | undefined,
  prior: LeadRecord | undefined,
): Promise<void> {
  if (!store.recordEmailMarketingConsent) return;
  if (prior && (prior.status === "verified" || prior.emailVerified)) return;
  if (typeof choice !== "boolean") return;
  const fresh = await store.reread(pageId);
  if (!fresh || fresh.status === "verified" || fresh.emailVerified) return;
  const kind = parseEmailMarketingConsent(fresh.emailMarketingConsent);
  if (kind === "granted" || kind === "declined" || kind === "unrecognised") return;
  const next = pendingEmailMarketingConsent(choice);
  if (fresh.emailMarketingConsent === next) return;
  await store.recordEmailMarketingConsent(pageId, next);
}

// Notion date fields round to the minute. Bind new choices to the entire signed link.
function verificationChoiceDigest(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function signedExpiryMatches(stored: string | undefined, tokenExpiresAtMs: number): boolean {
  const storedMs = stored ? Date.parse(stored) : Number.NaN;
  if (!Number.isFinite(storedMs) || !Number.isFinite(tokenExpiresAtMs)) return false;
  return Math.floor(storedMs / 1000) === Math.floor(tokenExpiresAtMs / 1000);
}

/** Writes a durable choice and reads it back. A miss is not a confirmation. */
async function writeDurableMarketingConsent(
  store: LeadStore,
  pageId: string,
  choice: boolean,
): Promise<string> {
  if (!store.recordEmailMarketingConsent) throw new EmailMarketingConsentUnstored();
  const value = durableEmailMarketingConsent(choice);
  await store.recordEmailMarketingConsent(pageId, value);
  const fresh = await store.reread(pageId);
  if (fresh?.emailMarketingConsent !== value) throw new EmailMarketingConsentUnstored();
  return value;
}

/**
 * Promotes the attempt's choice to a durable cell before the row is marked
 * verified. A signed bit wins over a pending cell from the same attempt.
 * A durable or unreadable cell is kept. An older link with no bit preserves
 * a pending refusal and does not commit a pending grant. A choice that
 * cannot be stored throws, so the caller does not acknowledge confirmation.
 */
async function commitEmailMarketingConsent(
  record: LeadRecord,
  tokenChoice: boolean | undefined,
  store: LeadStore,
): Promise<string | undefined> {
  const storedKind = parseEmailMarketingConsent(record.emailMarketingConsent);
  if (storedKind === "granted" || storedKind === "declined" || storedKind === "unrecognised") {
    return record.emailMarketingConsent;
  }
  if (typeof tokenChoice !== "boolean" && storedKind === "pending-granted") {
    return record.emailMarketingConsent;
  }
  const next =
    typeof tokenChoice === "boolean"
      ? durableEmailMarketingConsent(tokenChoice)
      : promotedEmailMarketingConsent(record.emailMarketingConsent);
  if (!next) return record.emailMarketingConsent;
  if (!store.recordEmailMarketingConsent) throw new EmailMarketingConsentUnstored();
  try {
    const fresh = await store.reread(record.pageId);
    if (!fresh) throw new EmailMarketingConsentUnstored();
    if (fresh.status === "verified" || fresh.emailVerified) return fresh.emailMarketingConsent;
    const freshKind = parseEmailMarketingConsent(fresh.emailMarketingConsent);
    if (freshKind === "granted" || freshKind === "declined" || freshKind === "unrecognised") {
      return fresh.emailMarketingConsent;
    }
    if (typeof tokenChoice !== "boolean" && freshKind === "pending-granted") {
      return fresh.emailMarketingConsent;
    }
    const freshNext =
      typeof tokenChoice === "boolean"
        ? durableEmailMarketingConsent(tokenChoice)
        : (promotedEmailMarketingConsent(fresh.emailMarketingConsent) ?? next);
    if (!freshNext) return fresh.emailMarketingConsent;
    await store.recordEmailMarketingConsent(record.pageId, freshNext);
    const stored = await store.reread(record.pageId);
    if (stored?.emailMarketingConsent !== freshNext) throw new EmailMarketingConsentUnstored();
    return freshNext;
  } catch (error) {
    if (error instanceof EmailMarketingConsentUnstored) throw error;
    throw new EmailMarketingConsentUnstored();
  }
}

/**
 * A verified owner's later link may change the cell only when it is the
 * latest one we issued. An explicit decline replaces a grant or an empty
 * cell. An explicit grant commits an empty historic cell or a still-pending
 * grant. A stored decline, an unreadable cell, and a global unsubscribe
 * stay. A bit-less reconfirmation never reaches the write.
 */
async function applyReturningConsent(
  record: LeadRecord,
  tokenChoice: boolean | undefined,
  tokenExpiresAtMs: number,
  rawToken: string,
  store: LeadStore,
): Promise<string | undefined> {
  if (typeof tokenChoice !== "boolean") return undefined;
  const currentLink = record.verificationChoiceDigest
    ? verificationChoiceDigest(rawToken) === record.verificationChoiceDigest
    : signedExpiryMatches(record.expiresAt, tokenExpiresAtMs);
  if (!currentLink) return undefined;
  const kind = parseEmailMarketingConsent(record.emailMarketingConsent);
  if (tokenChoice === false) {
    if (kind === "declined" || kind === "unrecognised") return undefined;
    return writeDurableMarketingConsent(store, record.pageId, false);
  }
  if (rowOptedOut(record)) return undefined;
  if (kind === "absent" || kind === "pending-granted") {
    return writeDurableMarketingConsent(store, record.pageId, true);
  }
  return undefined;
}

async function scheduleWelcome(
  record: LeadRecord,
  dependencies: ServiceDependencies,
  now: Date,
  locale: Locale,
): Promise<void> {
  // Dedicated QA aliases skip delayed mail. The owner's primary inbox receives it.
  if (/^jay\+wdtest-[a-z0-9_-]+@diveroid\.com$/i.test(record.email.trim())) return;
  // This row's own cell. Checked before any address lookup so the legacy
  // welcome, with Buddy Invite off, still does not read other rows.
  if (!marketingSendAllowed(record.emailMarketingConsent)) return;
  // Already handed over, no link to give, or the same abuse signals that
  // disqualify a conversion — an invite link is exactly what a farmer wants.
  if (record.welcomeAt || !record.refCode || conversionBlocked(record.flags)) return;
  // A stored id, a finished cancel, or an untracked historical date already
  // accounts for this welcome. A second send would be a second message.
  if (parseWelcomeSchedule(record.welcomeSchedule).kind !== "absent") return;

  const env = (dependencies.env ?? process.env) as TokenEnvironment &
    Record<string, string | undefined>;
  let publicOrigin: string;
  let guideLinks: { statusUrl: string; rulesUrl: string } | undefined;
  try {
    publicOrigin = requirePublicOrigin(env);
    if (referralProgramEnabled(env)) {
      // The guide is promotional: an address that opted out of mail (status or
      // an `unsubscribed` Launch/Reservation mail marker) on this row OR ANY
      // other row of the same inbox gets no guide at all — the same rule the
      // Buddy Invite notices apply (notices.ts `optedOutAddresses`).
      if (rowOptedOut(record)) return;
      if (await addressOptedOut(record, dependencies.store)) return;
      // The guide links the signed status page. Without the referral signing
      // secret there is no page to link, so the welcome waits, exactly like a
      // missing public origin: `Welcome email` stays empty and a later
      // confirmation of the same link tries again once the secret is set.
      const secret = referralSecret(env);
      if (!secret) return;
      guideLinks = {
        statusUrl: statusUrl(publicOrigin, record.refCode, locale, secret),
        rulesUrl: rulesUrl(publicOrigin, locale),
      };
    }
  } catch {
    return;
  }

  let shareCode: string | null = null;
  if (guideLinks && record.emailVerified && dependencies.resolveWelcomeShareCode) {
    try {
      shareCode = await dependencies.resolveWelcomeShareCode(record.refCode);
    } catch {
      // Code availability must never prevent confirmation or the welcome guide.
    }
  }
  const delay = guideLinks ? BUDDY_GUIDE_DELAY_MS : WELCOME_DELAY_MS;
  const scheduledAt = new Date(now.getTime() + delay).toISOString();
  let acceptedId = "";
  let idStored = false;
  try {
    const accepted = await dependencies.mailer.sendWelcome({
      to: record.email,
      refCode: record.refCode,
      leadId: record.leadId,
      publicOrigin,
      scheduledAt,
      locale,
      ...(guideLinks ?? {}),
      ...(guideLinks && shareCode ? { shareCode } : {}),
      ...(guideLinks && record.signupCountry ? { signupCountry: record.signupCountry } : {}),
    });
    const providerId = typeof accepted?.id === "string" ? accepted.id : "";
    if (!isWelcomeProviderId(providerId)) {
      // A double, or a success we cannot name, still counts as handed over.
      // Recording the date blocks a second send. A later decline has no id.
      await dependencies.store.markWelcomeScheduled(record.pageId, { scheduledAt }).catch(() => {});
      return;
    }
    acceptedId = providerId;
    idStored = await persistWelcomeSchedule(
      record.pageId,
      scheduledAt,
      providerId,
      dependencies,
    );
    if (!idStored) {
      // The date fence stays. The id did not, so a later decline could not
      // name this message. Cancel it now, while this call still holds the id.
      await cancelUnstoredWelcome(record.pageId, providerId, dependencies);
      return;
    }
    await cancelWelcomeAfterRefusal(record.pageId, providerId, dependencies);
  } catch {
    // Confirmation already succeeded. Do not send a replacement. An id that
    // was accepted and not confirmed stored is cancelled from this call.
    if (acceptedId && !idStored) {
      await cancelUnstoredWelcome(record.pageId, acceptedId, dependencies).catch(() => {});
    }
  }
}

/**
 * Writes the date and the provider id. True only when a following read shows
 * that same id. A missing column, a failed write, or a failed read is false:
 * the date is kept when this call can still write it, and the caller cancels.
 */
async function persistWelcomeSchedule(
  pageId: string,
  scheduledAt: string,
  providerId: string,
  dependencies: ServiceDependencies,
): Promise<boolean> {
  try {
    await dependencies.store.markWelcomeScheduled(pageId, { scheduledAt, providerId });
  } catch (error) {
    if (!(error instanceof WelcomeScheduleUnstored)) {
      await dependencies.store.markWelcomeScheduled(pageId, { scheduledAt }).catch(() => {});
    }
    return false;
  }
  try {
    const fresh = await dependencies.store.reread(pageId);
    const parsed = parseWelcomeSchedule(fresh?.welcomeSchedule);
    return parsed.kind === "scheduled" && parsed.id === providerId;
  } catch {
    return false;
  }
}

/** Cancels one just-accepted welcome whose id was not confirmed stored. */
async function cancelUnstoredWelcome(
  pageId: string,
  id: string,
  dependencies: ServiceDependencies,
): Promise<void> {
  const mailer = dependencies.mailer;
  let outcome: "cancelled" | "settled" | "uncertain" = "uncertain";
  if (mailer.cancelScheduledWelcome) {
    try {
      const result = await mailer.cancelScheduledWelcome(id);
      if (
        result?.id === id &&
        (result.outcome === "cancelled" || result.outcome === "settled" || result.outcome === "uncertain")
      ) {
        outcome = result.outcome;
      }
    } catch {
      outcome = "uncertain";
    }
  }
  if (outcome === "uncertain") {
    console.error("[watchdive] welcome_cancel_uncertain", {
      provider: "resend",
      operation: "welcome_cancel",
      outcome: "uncertain",
      reason: "id_unstored",
    });
  }
  await rememberWelcomeSchedule(pageId, welcomeScheduleCell(outcome, id), dependencies);
}

async function cancelWelcomeAfterRefusal(
  pageId: string,
  id: string,
  dependencies: ServiceDependencies,
): Promise<void> {
  const fresh = await dependencies.store.reread(pageId).catch(() => undefined);
  if (!fresh || !explicitMarketingRefusal(fresh.emailMarketingConsent)) return;
  const parsed = parseWelcomeSchedule(fresh.welcomeSchedule);
  if (parsed.kind === "scheduled" || parsed.kind === "uncertain") {
    await releaseScheduledWelcome(fresh, dependencies);
    return;
  }
  if (welcomeScheduleTerminal(parsed.kind)) return;
  await cancelHeldWelcome(fresh, id, dependencies);
}

/**
 * Stops the welcome this row owns after a proven marketing refusal.
 * A missing id on a row that only has the old date is recorded as untracked
 * and is not looked up. A duplicate row is left alone so a copied id cannot
 * cancel the source message. Provider uncertainty stays on the cell and does
 * not change the refusal.
 */
async function releaseScheduledWelcome(
  record: LeadRecord,
  dependencies: ServiceDependencies,
): Promise<void> {
  if (record.duplicate) return;
  if (!explicitMarketingRefusal(record.emailMarketingConsent)) return;
  const parsed = parseWelcomeSchedule(record.welcomeSchedule);
  if (welcomeScheduleTerminal(parsed.kind) || parsed.kind === "unrecognised") return;
  if ((parsed.kind === "scheduled" || parsed.kind === "uncertain") && parsed.id) {
    await cancelHeldWelcome(record, parsed.id, dependencies);
    return;
  }
  if (parsed.kind === "absent" && record.welcomeAt) {
    await rememberWelcomeSchedule(record.pageId, WELCOME_SCHEDULE_UNTRACKED, dependencies);
  }
}

async function cancelHeldWelcome(
  record: LeadRecord,
  id: string,
  dependencies: ServiceDependencies,
): Promise<void> {
  const mailer = dependencies.mailer;
  if (!mailer.cancelScheduledWelcome) {
    await rememberWelcomeSchedule(record.pageId, welcomeScheduleCell("uncertain", id), dependencies);
    return;
  }
  let outcome: "cancelled" | "settled" | "uncertain" = "uncertain";
  try {
    // Call on the mailer. A detached method loses `this` and would look like
    // a provider failure, leaving a cancel that never reached Resend.
    const result = await mailer.cancelScheduledWelcome(id);
    if (
      result?.id === id &&
      (result.outcome === "cancelled" || result.outcome === "settled" || result.outcome === "uncertain")
    ) {
      outcome = result.outcome;
    }
  } catch {
    outcome = "uncertain";
  }
  await rememberWelcomeSchedule(record.pageId, welcomeScheduleCell(outcome, id), dependencies);
}

async function rememberWelcomeSchedule(
  pageId: string,
  value: string,
  dependencies: ServiceDependencies,
): Promise<void> {
  const store = dependencies.store;
  if (!store.recordWelcomeSchedule) return;
  try {
    const current = parseWelcomeSchedule((await store.reread(pageId))?.welcomeSchedule);
    if (welcomeScheduleTerminal(current.kind)) return;
    await store.recordWelcomeSchedule(pageId, value);
  } catch {
    // The refusal is already stored. The previous cell remains, so a later
    // confirmation can retry a cancel that is still scheduled or uncertain.
  }
}

/**
 * Whether any row of this inbox carries an opt-out. Rows are matched by the
 * opt-out inbox key (Gmail dots/plus, googlemail), the key notices use, so
 * the guide and the notices always agree on who opted out. Fails closed: a
 * store that cannot list the rows means no guide (and `Welcome email` stays
 * empty, so a later confirmation tries again).
 */
async function addressOptedOut(record: LeadRecord, store: LeadStore): Promise<boolean> {
  if (!store.listByAddress) return true;
  const key = optOutAddressKey(record.email);
  const rows = await store.listByAddress(canonicalEmail(record.email), record.email);
  return rows.some(
    (row) =>
      Boolean(row.email) &&
      optOutAddressKey(row.email) === key &&
      (rowOptedOut(row) || explicitMarketingRefusal(row.emailMarketingConsent)),
  );
}

function welcomeLocale(record: LeadRecord): Locale {
  if (isLocale(record.signupLocale)) return record.signupLocale;
  if (record.landingPath) {
    try {
      return parseLocalePath(record.landingPath).locale;
    } catch {
      return DEFAULT_LOCALE;
    }
  }
  return DEFAULT_LOCALE;
}

function socialRowVerified(record: LeadRecord): boolean {
  return record.emailVerified || record.status === "verified" || Boolean(record.verifiedAt);
}

/**
 * First verification of a social row. `markVerified` always rewrites Verified at,
 * so this returns before that write unless the reread is still an unverified
 * lead. `already` means this call observed a verified row. A missing reread, a
 * duplicate, an unsubscribe, or a lead id that cannot confirm is `unavailable`:
 * the caller must not present the signup as confirmed.
 */
export async function completeSocialVerification(
  record: LeadRecord,
  dependencies: ServiceDependencies,
  context: ConversionContext,
  now: Date,
): Promise<"verified" | "already" | "unavailable"> {
  if (record.duplicate || record.status === "unsubscribed") return "unavailable";
  if (socialRowVerified(record)) {
    await recordStageVerified(record.email, now.toISOString(), "oauth");
    return "already";
  }
  if (!isLeadId(record.leadId)) {
    return "unavailable";
  }
  const fresh = await dependencies.store.reread(record.pageId).catch(() => undefined);
  if (!fresh || fresh.duplicate || fresh.status === "unsubscribed") return "unavailable";
  if (socialRowVerified(fresh)) {
    await recordStageVerified(fresh.email, now.toISOString(), "oauth");
    return "already";
  }
  if (!isLeadId(fresh.leadId)) {
    return "unavailable";
  }
  const secret = requireSecret(dependencies.env ?? process.env);
  const metaEventId = deterministicMetaEventId(fresh.leadId, secret);
  const verifiedAt = now.toISOString();
  let emailMarketingConsent: string | undefined;
  try {
    emailMarketingConsent = await commitEmailMarketingConsent(fresh, undefined, dependencies.store);
  } catch (error) {
    // A pending refusal is already a hold. Social verification may finish.
    // Anything else, including a grant that could not be stored, stops here.
    if (!(error instanceof EmailMarketingConsentUnstored) || !explicitMarketingRefusal(fresh.emailMarketingConsent)) {
      throw error;
    }
    emailMarketingConsent = fresh.emailMarketingConsent;
  }
  await dependencies.store.markVerified(fresh.pageId, { verifiedAt, metaEventId });
  await recordStageVerified(fresh.email, verifiedAt, "oauth");
  await sendConversions(
    { ...fresh, emailVerified: true, status: "verified", verifiedAt },
    metaEventId,
    false,
    context,
    dependencies,
    secret,
  );
  await scheduleWelcome(
    {
      ...fresh,
      emailVerified: true,
      status: "verified",
      ...(emailMarketingConsent ? { emailMarketingConsent } : {}),
    },
    dependencies,
    now,
    welcomeLocale(fresh),
  );
  await reportPressNow(dependencies, "confirmed", fresh, now);
  return "verified";
}

/**
 * Sends one confirmation mail for the row's current Lead ID.
 * Does not call `startAttempt` and does not move Verified at.
 * Without `noteVerificationSend`, sends nothing.
 */
export async function sendSocialVerificationMail(
  record: LeadRecord,
  dependencies: ServiceDependencies,
  now: Date,
  locale: Locale,
): Promise<"sent" | "skipped"> {
  if (!dependencies.store.noteVerificationSend) return "skipped";
  if (!isLeadId(record.leadId)) return "skipped";
  if (
    record.duplicate ||
    record.status === "unsubscribed" ||
    record.emailVerified ||
    record.status === "verified" ||
    record.verifiedAt
  ) {
    return "skipped";
  }
  if (!attemptCooled(record, now.getTime()) || record.sends >= VERIFICATION_MAX_SENDS)
    return "skipped";
  const env = dependencies.env ?? process.env;
  let secret: string;
  let publicOrigin: string;
  try {
    secret = requireSecret(env);
    publicOrigin = requirePublicOrigin(env);
  } catch {
    return "skipped";
  }
  const token = createVerificationToken(
    record.leadId,
    now.getTime() + VERIFICATION_TTL_MS,
    false,
    secret,
    locale,
  );
  await dependencies.mailer.send({
    to: record.email,
    token,
    leadId: record.leadId,
    publicOrigin,
    locale,
  });
  await dependencies.store.noteVerificationSend(record.pageId, {
    sends: record.sends + 1,
    sentAt: now.toISOString(),
  });
  return "sent";
}

export async function confirmVerificationService(
  rawToken: string,
  dependencies: ServiceDependencies,
  context: ConversionContext = {},
  options: { localRefusal?: boolean } = {},
): Promise<ConfirmResponse> {
  const env = dependencies.env ?? process.env;
  const secret = requireSecret(env);
  const now = (dependencies.now ?? (() => new Date()))();

  // Shape and signature are checked before any I/O. An authentic token past
  // its signed instant is expired, so the page can say the 24 hours ran out.
  // A bad signature stays invalid and still costs no CRM read.
  if (!isVerificationTokenShape(rawToken)) return { ok: true, status: "invalid" };
  const rejection = rejectVerificationToken(rawToken, secret, now.getTime());
  if (rejection === "expired") return { ok: true, status: "expired" };
  if (rejection) return { ok: true, status: "invalid" };
  const parsed = parseVerificationToken(rawToken, secret, now.getTime());
  if (!parsed) return { ok: true, status: "invalid" };

  const record = await dependencies.store.findByLeadId(parsed.leadId);
  // No row carries this attempt id — forged, or superseded by a resend that
  // replaced `Lead ID`.
  if (!record) return { ok: true, status: "invalid" };
  if (record.status === "unsubscribed") return { ok: true, status: "invalid" };

  // The confirming browser has a refusal stored (a No thanks or Reject all
  // whose server write may not have landed): record it before anything is sent.
  // A refusal that could not be written is reported back, so the page keeps
  // Try again instead of showing it as saved.
  let refusalUnrecorded = false;
  if (options.localRefusal) {
    // The row this call just read, by page: a resend that replaced `Lead ID`
    // in between must not make the refusal miss.
    refusalUnrecorded = !(await withdrawRecord(record, dependencies));
    // Even an unavailable CRM cannot override this request's explicit refusal.
    dependencies = { ...dependencies, gpc: true };
  }
  const refusal = {
    ...(refusalUnrecorded ? { refusalRecorded: false as const } : {}),
    // A refusal credential for this signup that survives a resend: the sealed
    // address finds the row even after `Lead ID` changes. Withdrawals only.
    // Under a fresh attempt id no row carries, so it can never poll or grant;
    // a withdrawal finds the row through the sealed address alone.
    refusalHandle: signPollHandle(
      (dependencies.leadId ?? newLeadId)(),
      now.getTime(),
      false,
      secret,
      record.email,
    ),
  };

  const metaEventId = deterministicMetaEventId(parsed.leadId, secret);

  const alreadyVerified = record.emailVerified || record.status === "verified";
  let confirmed = record;
  if (!alreadyVerified) {
    // Notion is the authority on the attempt window, not the signed expiry.
    const expiresAt = record.expiresAt ? Date.parse(record.expiresAt) : Number.NaN;
    if (!Number.isFinite(expiresAt) || expiresAt <= now.getTime()) {
      // A stored refusal that could not be written is still reported, so the
      // page does not show it as saved; no refusal handle for a dead link.
      return {
        ok: true,
        status: "expired",
        ...(refusalUnrecorded ? { refusalRecorded: false as const } : {}),
      };
    }

    const emailMarketingConsent = await commitEmailMarketingConsent(
      record,
      parsed.emailMarketingConsent,
      dependencies.store,
    );
    await dependencies.store.markVerified(record.pageId, {
      verifiedAt: now.toISOString(),
      metaEventId,
    });
    confirmed = {
      ...record,
      ...(emailMarketingConsent ? { emailMarketingConsent } : {}),
    };
  } else {
    const emailMarketingConsent = await applyReturningConsent(
      record,
      parsed.emailMarketingConsent,
      parsed.expiresAtMs,
      rawToken,
      dependencies.store,
    );
    if (emailMarketingConsent) {
      confirmed = { ...record, emailMarketingConsent };
    }
    const refusal = explicitMarketingRefusal(emailMarketingConsent ?? confirmed.emailMarketingConsent);
    if (refusal) {
      try {
        const fresh = await dependencies.store.reread(record.pageId);
        const row = fresh
          ? {
              ...fresh,
              ...(emailMarketingConsent ? { emailMarketingConsent } : {}),
              welcomeSchedule: fresh.welcomeSchedule ?? record.welcomeSchedule,
              welcomeAt: fresh.welcomeAt ?? record.welcomeAt,
            }
          : confirmed;
        await releaseScheduledWelcome(row, dependencies);
      } catch {
        // The decline is already stored. A later confirmation retries.
      }
    }
  }
  const verified = {
    ...confirmed,
    emailVerified: true,
    status: "verified" as const,
    ...(alreadyVerified ? {} : { verifiedAt: now.toISOString(), metaEventId }),
  };
  let sent = false;
  let registration: ConfirmResponse["registration"];
  const mode = await settleVerificationMail(dependencies.scheduleAfterResponse, async () => {
    // All sinks retain their own persisted consent checks and deterministic IDs.
    // An unavailable integration must not prevent the other independent work.
    const work: Array<() => Promise<unknown>> = [
      ...(alreadyVerified && dependencies.store.noteReconfirmation
        ? [() => dependencies.store.noteReconfirmation!(record.pageId, now.toISOString())]
        : []),
      () => recordStageVerified(record.email, now.toISOString(), "email"),
      () =>
        sendConversions(
          verified,
          metaEventId,
          parsed.measurementConsent,
          context,
          dependencies,
          secret,
        ).then((value) => {
          sent = value;
        }),
      () => scheduleWelcome(verified, dependencies, now, parsed.locale),
      ...(!alreadyVerified
        ? [
            () => reportPressNow(dependencies, "confirmed", record, now),
            () =>
              emitEmailRegistration(
                verified,
                dependencies,
                secret,
                context,
                Math.floor(now.getTime() / 1000),
              ).then((value) => {
                registration = value;
              }),
          ]
        : []),
    ];
    for (const run of work) {
      try {
        await run();
      } catch {
        console.warn("verification_post_confirmation_incomplete");
      }
    }
  });
  return {
    ok: true,
    status: alreadyVerified ? "already_verified" : "verified",
    refCode: record.refCode,
    ...(referralProgramEnabled(env as Record<string, string | undefined>) && record.refCode
      ? { statusToken: signStatusToken(record.refCode, referralSecret(env)) }
      : {}),
    ...(record.phone && !record.suspect ? { phoneAdded: true as const } : {}),
    ...(mode === "scheduled"
      ? {
          completionHandle: signPollHandle(
            parsed.leadId,
            now.getTime(),
            parsed.measurementConsent,
            secret,
          ),
        }
      : {
          ...(sent ? browserLead(record, metaEventId) : {}),
          ...(registration ? { registration } : {}),
        }),
    ...measurementAsk(record, parsed.measurementConsent, options.localRefusal),
    ...refusal,
  };
}

export async function pollVerificationService(
  handle: string,
  dependencies: ServiceDependencies,
): Promise<PollResponse> {
  const env = dependencies.env ?? process.env;
  const secret = requireSecret(env);
  const now = (dependencies.now ?? (() => new Date()))();

  // A bad signature is rejected before the gate, so junk handles never occupy
  // an entry in it.
  const parsed = verifyPollHandle(handle, secret, now.getTime(), POLL_HANDLE_TTL_MS);
  if (!parsed) return { ok: true, status: "expired" };

  const read = async (): Promise<PollResponse> => {
    // A handle minted for a skipped send names no row, so it reads pending
    // until it ages out — the same answer a genuinely waiting tab gets.
    const record = await dependencies.store.findByLeadId(parsed.leadId);
    if (!record || !record.emailVerified) return { ok: true, status: "pending" };

    const registration = storedRegistrationBrowser(
      record,
      secret,
      Math.floor(now.getTime() / 1000),
      dependencies.gpc === true,
    );
    return {
      ok: true,
      status: "verified",
      refCode: record.refCode,
      ...(!dependencies.gpc &&
      record.metaEventId &&
      measurementAllows(record, parsed.measurementConsent)
        ? browserLead(record, record.metaEventId)
        : {}),
      // Read only. The send already happened on confirm or on the grant.
      ...(registration ? { registration } : {}),
    };
  };

  return dependencies.pollGate ? dependencies.pollGate.run(handle, read) : read();
}

// --- advertising measurement -------------------------------------------------

/** A refusal recorded on the row, in either of the two places it can live. */
export function measurementWithdrawn(record: LeadRecord): boolean {
  return (
    record.measurementConsent === MEASUREMENT_CONSENT_WITHDRAWN ||
    record.flags.includes(FLAG_MEASUREMENT_WITHDRAWN)
  );
}

/**
 * Whether advertising measurement is allowed for this lead now. Any refusal
 * on the row beats everything. A granted cell (in either granted state)
 * allows it; a withheld cell does not. Only a pre-release row with an empty
 * cell falls back to the attempt's signed consent bit.
 */
export function measurementAllows(record: LeadRecord, signedConsent: boolean): boolean {
  if (ownerTestInbox(record.email)) return false;
  if (
    record.status === "unsubscribed" ||
    measurementWithdrawn(record) ||
    conversionBlocked(record.flags)
  )
    return false;
  const cell = record.measurementConsent ?? "";
  if (cell === MEASUREMENT_CONSENT_GRANTED || cell === MEASUREMENT_CONSENT_LEAD_PENDING)
    return true;
  if (cell === MEASUREMENT_CONSENT_WITHHELD) return false;
  return signedConsent;
}

/** @deprecated name kept for callers and tests: same rule as `measurementAllows`. */
export const effectiveMeasurement = measurementAllows;

/** Ask once on the confirmation page: nobody allowed it, nobody refused it. */
function measurementAsk(
  record: LeadRecord,
  signedConsent: boolean,
  localRefusal = false,
): { measurementAsk?: true } {
  if (localRefusal || measurementAllows(record, signedConsent)) return {};
  if (measurementWithdrawn(record) || conversionBlocked(record.flags)) return {};
  return { measurementAsk: true };
}

/**
 * The browser half of the confirmation. Only ever returned for a conversion
 * the server actually sent in the same call (or, on poll, one the row allows).
 */
function browserLead(record: LeadRecord, eventId: string): { browserLead?: BrowserLead } {
  if (!eventId) return {};
  return { browserLead: { eventId, source: record.source, hasPhone: Boolean(record.phone) } };
}

/**
 * The click cookie: the confirming browser's when it has one, else the one
 * stored with the lead when measurement was allowed. No value is invented.
 */
function conversionContext(record: LeadRecord, context: ConversionContext): ConversionContext {
  const fbc = context.fbc || record.metaFbc;
  return {
    ...(context.fbp ? { fbp: context.fbp } : {}),
    ...(fbc ? { fbc } : {}),
  };
}

/**
 * The gate every send passes through, immediately before it leaves: a fresh
 * read of the row. It fails closed — an unreadable row sends nothing. That
 * never loses a conversion for good: a `granted-lead-pending` Lead stays
 * pending and the next grant, resend or confirmation retries it, and a
 * confirmation is re-sent on the next click of the link.
 */
async function rowAllowsSend(
  pageId: string,
  signedConsent: boolean,
  dependencies: ServiceDependencies,
): Promise<LeadRecord | undefined> {
  if (dependencies.gpc) return undefined;
  const row = await dependencies.store.reread(pageId).catch(() => undefined);
  if (!row || !measurementAllows(row, signedConsent)) return undefined;
  return row;
}

/**
 * Closes a `granted-lead-pending` cell after a later Allow. It does not emit a
 * standard Lead: that event belongs only to the request that created the row.
 * A refusal racing the close still wins: it lives in `Flags`, which this never
 * touches. A failed close leaves the cell pending for the next Allow.
 */
async function flushPendingLead(
  pageId: string,
  _context: ConversionContext,
  dependencies: ServiceDependencies,
  _secret: string,
  _browserEventId?: string,
): Promise<void> {
  // Historical submit Lead stopped. A late Allow records consent and does not
  // emit another standard Lead: the row was not created by this request.
  const row = await rowAllowsSend(pageId, false, dependencies);
  if (!row || row.measurementConsent !== MEASUREMENT_CONSENT_LEAD_PENDING) return;
  const after = await dependencies.store.reread(pageId).catch(() => undefined);
  if (
    after &&
    !measurementWithdrawn(after) &&
    after.measurementConsent === MEASUREMENT_CONSENT_LEAD_PENDING
  ) {
    await dependencies.store
      .recordMeasurementState(pageId, MEASUREMENT_CONSENT_GRANTED)
      .catch(() => {
        // Stays pending: the next Allow tries the close again. No Lead is sent.
      });
    // A refusal whose write landed between that read and this write must not
    // be left overwritten.
    const settled = await dependencies.store.reread(pageId).catch(() => undefined);
    if (
      settled &&
      settled.flags.includes(FLAG_MEASUREMENT_WITHDRAWN) &&
      settled.measurementConsent !== MEASUREMENT_CONSENT_WITHDRAWN
    ) {
      await dependencies.store.recordMeasurementWithdrawal(pageId).catch(() => {});
      await recordStageMeasurementCell(
        settled.email,
        (dependencies.now ?? (() => new Date()))().toISOString(),
        MEASUREMENT_CONSENT_WITHDRAWN,
      );
    } else if (settled?.measurementConsent === MEASUREMENT_CONSENT_GRANTED) {
      await recordStageMeasurementCell(
        settled.email,
        (dependencies.now ?? (() => new Date()))().toISOString(),
        settled.measurementConsent,
      );
    }
  }
}

async function dispatchDurable(
  dependencies: ServiceDependencies,
  plan: MeasurementPlan,
  consent: RetargetingConsent,
  row: LeadRecord,
  context: ConversionContext,
  nowSeconds: number,
): Promise<void> {
  const input = {
    plan,
    consent,
    email: row.email,
    landingPath: row.landingPath ?? null,
    fbp: context.fbp ?? null,
    fbc: context.fbc || row.metaFbc || null,
    nowSeconds,
  };
  if (dependencies.dispatchDurableMeasurement) {
    await dependencies.dispatchDurableMeasurement(input);
    return;
  }
  if (plan.browser?.eventName === "CompleteRegistration") {
    await deliverRetargetingRegistration(input);
    return;
  }
  await deliverRetargetingLead(input);
}

/** Server Lead for the request that created the row. Nothing is returned to the browser. */
async function emitDurableSignupLead(
  pageId: string,
  context: ConversionContext,
  dependencies: ServiceDependencies,
  secret: string,
  nowSeconds: number,
): Promise<void> {
  const row = await rowAllowsSend(pageId, false, dependencies);
  if (!row) return;
  const consent = retargetingConsentFromRow({
    measurementConsent: row.measurementConsent,
    gpc: dependencies.gpc === true,
    unsubscribed: row.status === "unsubscribed",
  });
  const plan = planDurableLead({
    rowCreated: true,
    resend: false,
    duplicate: row.duplicate === true,
    abusive: ownerTestInbox(row.email) || conversionBlocked(row.flags),
    suspect: row.suspect,
    unsubscribed: row.status === "unsubscribed",
    pageId: row.pageId,
    secret,
    consent,
    source: row.source,
    signupLocale: row.signupLocale,
    occurredAtSeconds: nowSeconds,
    nowSeconds,
  });
  if (!plan.emit || !plan.browser) return;
  await dispatchDurable(dependencies, plan, consent, row, context, nowSeconds);
}

/** First email-link verification only. The browser payload has no address. */
async function emitEmailRegistration(
  record: LeadRecord,
  dependencies: ServiceDependencies,
  secret: string,
  context: ConversionContext,
  nowSeconds: number,
): Promise<BrowserRegistration | undefined> {
  const row = await rowAllowsSend(record.pageId, true, dependencies);
  if (!row) return undefined;
  const consent = retargetingConsentFromRow({
    measurementConsent: row.measurementConsent,
    gpc: dependencies.gpc === true,
    unsubscribed: row.status === "unsubscribed",
  });
  const plan = planCompleteRegistration({
    verified: true,
    source: "email_link",
    pageId: row.pageId,
    secret,
    consent,
    duplicate: row.duplicate === true,
    abusive: ownerTestInbox(row.email) || conversionBlocked(row.flags),
    suspect: row.suspect,
    unsubscribed: row.status === "unsubscribed",
    signupLocale: row.signupLocale,
    occurredAtSeconds: nowSeconds,
    nowSeconds,
  });
  const registration = registrationFromPlan(plan, nowSeconds);
  if (!registration) return undefined;
  await dispatchDurable(dependencies, plan, consent, row, context, nowSeconds);
  return registration;
}

/**
 * CRM `Verified at` only. This is the instant markVerified wrote, not Signed up,
 * the welcome, the grant clock, or a checkbox. Missing and unparseable are absent.
 */
function authoritativeVerifiedAtSeconds(record: LeadRecord): number | undefined {
  if (!record.verifiedAt) return undefined;
  const ms = Date.parse(record.verifiedAt);
  if (!Number.isFinite(ms)) return undefined;
  const seconds = Math.floor(ms / 1000);
  if (!Number.isInteger(seconds) || seconds < 0) return undefined;
  return seconds;
}

/**
 * Same registration id as the first email-link send. The event time is the
 * stored verification. deduped_retry refuses a missing time instead of using now.
 */
function planStoredRegistration(
  row: LeadRecord,
  secret: string,
  nowSeconds: number,
  gpc: boolean,
): { plan: MeasurementPlan; occurredAtSeconds: number | undefined } {
  const occurredAtSeconds = authoritativeVerifiedAtSeconds(row);
  const consent = retargetingConsentFromRow({
    measurementConsent: row.measurementConsent,
    gpc,
    unsubscribed: row.status === "unsubscribed",
  });
  const plan = planCompleteRegistration({
    verified: row.emailVerified || row.status === "verified",
    source: "deduped_retry",
    pageId: row.pageId,
    secret,
    consent,
    duplicate: row.duplicate === true,
    abusive: ownerTestInbox(row.email) || conversionBlocked(row.flags),
    suspect: row.suspect,
    unsubscribed: row.status === "unsubscribed",
    signupLocale: row.signupLocale,
    ...(occurredAtSeconds == null ? {} : { occurredAtSeconds }),
    nowSeconds,
  });
  return { plan, occurredAtSeconds };
}

function registrationFromPlan(
  plan: MeasurementPlan,
  occurredAtSeconds: number,
): BrowserRegistration | undefined {
  const registration = plan.browser;
  if (!plan.emit || registration?.eventName !== "CompleteRegistration") return undefined;
  if (plan.eventTime !== occurredAtSeconds || registration.eventTime !== occurredAtSeconds) {
    return undefined;
  }
  return {
    eventName: "CompleteRegistration",
    eventId: registration.eventId,
    eventTime: registration.eventTime,
    contentName: registration.contentName,
    value: registration.value,
    currency: registration.currency,
    signupLocale: registration.signupLocale,
    source: registration.source,
  };
}

/** Browser half for a poll. Does not send. */
function storedRegistrationBrowser(
  record: LeadRecord,
  secret: string,
  nowSeconds: number,
  gpc: boolean,
): BrowserRegistration | undefined {
  const { plan, occurredAtSeconds } = planStoredRegistration(record, secret, nowSeconds, gpc);
  if (occurredAtSeconds == null) return undefined;
  return registrationFromPlan(plan, occurredAtSeconds);
}

/** Server send for a late Allow. Uses the stored verification time. */
async function emitStoredRegistration(
  pageId: string,
  context: ConversionContext,
  dependencies: ServiceDependencies,
  secret: string,
  nowSeconds: number,
): Promise<BrowserRegistration | undefined> {
  const row = await rowAllowsSend(pageId, false, dependencies);
  if (!row) return undefined;
  const { plan, occurredAtSeconds } = planStoredRegistration(
    row,
    secret,
    nowSeconds,
    dependencies.gpc === true,
  );
  if (occurredAtSeconds == null) return undefined;
  const registration = registrationFromPlan(plan, occurredAtSeconds);
  if (!registration) return undefined;
  const consent = retargetingConsentFromRow({
    measurementConsent: row.measurementConsent,
    gpc: dependencies.gpc === true,
    unsubscribed: row.status === "unsubscribed",
  });
  await dispatchDurable(dependencies, plan, consent, row, context, nowSeconds);
  return registration;
}

function submitContext(input: RequestVerificationInput): ConversionContext {
  return {
    ...(input.metaFbp ? { fbp: input.metaFbp } : {}),
    ...(input.metaFbc ? { fbc: input.metaFbc } : {}),
  };
}

/**
 * A consented submit for an address that already has a row: the same grant as
 * the inbox card (re-read, refusal wins), then the pending cell is closed.
 * No standard Lead is emitted. The row was not created by this request.
 * Legacy and unsubscribed rows are left alone.
 */
async function grantFromSubmit(
  existing: LeadRecord,
  input: RequestVerificationInput,
  dependencies: ServiceDependencies,
  secret: string,
): Promise<void> {
  if (conversionBlocked(existing.flags)) return;
  if (existing.status !== "pending" && existing.status !== "verified") return;
  try {
    const outcome = await applyGrant(existing, dependencies);
    if (outcome !== "granted" && outcome !== "opened") return;
    await flushPendingLead(
      existing.pageId,
      submitContext(input),
      dependencies,
      secret,
      outcome === "opened" ? input.submitEventId : undefined,
    );
  } catch {
    // Measurement never fails a submit.
  }
}

/** The confirmation, through the same gate. True when it was sent. */
async function sendConfirmation(
  pageId: string,
  eventId: string,
  signedConsent: boolean,
  context: ConversionContext,
  dependencies: ServiceDependencies,
): Promise<boolean> {
  if (!dependencies.dispatchVerifiedLead) return false;
  const row = await rowAllowsSend(pageId, signedConsent, dependencies);
  if (!row || !(row.emailVerified || row.status === "verified")) return false;
  const stillAllowed = async () =>
    Boolean(await rowAllowsSend(pageId, signedConsent, dependencies));
  const acknowledged = await dependencies
    .dispatchVerifiedLead({
      eventId,
      email: row.email,
      ...(row.phone ? { phone: row.phone } : {}),
      source: row.source,
      ...(row.landingPath ? { landingPath: row.landingPath } : {}),
      ...conversionContext(row, context),
      stillAllowed,
    })
    .catch(() => false);
  // Legacy injected dispatchers return void; production returns Meta's receipt.
  if (acknowledged === false) return false;
  return stillAllowed();
}

/**
 * Everything a confirmed (or confirming) lead may send: a pending submit Lead
 * first, then the confirmation. Each passes the row gate on its own.
 */
async function sendConversions(
  record: LeadRecord,
  confirmationEventId: string,
  signedConsent: boolean,
  context: ConversionContext,
  dependencies: ServiceDependencies,
  secret: string,
): Promise<boolean> {
  if (context.googleClientId && dependencies.captureGoogleContext) {
    try {
      const fresh = dependencies.gpc ? undefined : await dependencies.store.reread(record.pageId);
      // Keep the client id from the signup browser. Another device opening the
      // confirmation must not replace it. A row with no stored id still takes
      // this browser's id.
      await dependencies.captureGoogleContext(
        record.email,
        context.googleClientId,
        Boolean(fresh && measurementAllows(fresh, signedConsent)),
        { keepExisting: true },
      );
    } catch {
      /* Preserve context on transient CRM failure; send fails closed below. */
    }
  }
  // Independent of Meta configuration and of the browser polling lifecycle.
  // The sink rechecks persisted refusal immediately before dispatch.
  if (
    dependencies.dispatchGoogleVerified &&
    (record.emailVerified || record.status === "verified")
  ) {
    const allowed = async () => {
      if (dependencies.gpc) return false;
      // A failed read propagates as retry, rather than deleting allowed context.
      const fresh = await dependencies.store.reread(record.pageId);
      return Boolean(
        fresh &&
        !fresh.duplicate &&
        measurementAllows(fresh, signedConsent) &&
        (fresh.emailVerified || fresh.status === "verified"),
      );
    };
    await dependencies.dispatchGoogleVerified(record, allowed).catch(() => {});
  }
  await flushPendingLead(record.pageId, context, dependencies, secret);
  return sendConfirmation(record.pageId, confirmationEventId, signedConsent, context, dependencies);
}

/** Stores the click cookie, then makes sure no refusal landed meanwhile. */
async function storeClickCookie(
  pageId: string,
  fbc: string | undefined,
  dependencies: ServiceDependencies,
): Promise<void> {
  if (!fbc || !(await rowAllowsSend(pageId, false, dependencies))) return;
  await dependencies.store.recordMeasurementFbc(pageId, fbc).catch(() => {});
  const after = await dependencies.store.reread(pageId).catch(() => undefined);
  if (after && measurementWithdrawn(after)) {
    // The withdrawal write clears the click cookie; repeat it so it is gone.
    await dependencies.store.recordMeasurementWithdrawal(pageId).catch(() => {});
  }
}

export type AttemptGrantInput = ConversionContext & { source?: string };

// Grants and refusals per attempt, per server process. A real browser sends
// one or two; anything beyond this is a replay, answered without touching the
// CRM or Meta. Bounded so a flood cannot grow it without limit.
const GRANT_CALLS_PER_ATTEMPT = 6;
export function createGrantGate(limit = GRANT_CALLS_PER_ATTEMPT): (leadId: string) => boolean {
  const calls = new Map<string, number>();
  return (leadId) => {
    if (calls.size > 10_000) calls.clear();
    const count = (calls.get(leadId) ?? 0) + 1;
    calls.set(leadId, count);
    return count <= limit;
  };
}
const processGrantGate = createGrantGate();
const processWithdrawGate = createGrantGate();

// The refusal budget is spent only by refusals that were recorded: replays of
// a refusal this process has already seen land `limit` times are answered
// from memory (a grant can never undo a recorded refusal, so that answer stays
// true). A failed write never spends it, so Try again always reaches Notion.
const saturatedRefusals = new WeakMap<(leadId: string) => boolean, Set<string>>();
async function withdrawWithinBudget(
  leadId: string,
  dependencies: ServiceDependencies,
  refusalCanonical?: string,
  missIsRecorded = true,
): Promise<boolean> {
  const gate = dependencies.withdrawGate ?? processWithdrawGate;
  let saturated = saturatedRefusals.get(gate);
  if (!saturated) {
    saturated = new Set();
    saturatedRefusals.set(gate, saturated);
  }
  if (saturated.has(leadId)) return true;
  const recorded = await withdraw(leadId, dependencies, refusalCanonical, missIsRecorded);
  if (recorded && !gate(leadId)) {
    if (saturated.size > 10_000) saturated.clear();
    saturated.add(leadId);
  }
  return recorded;
}

/**
 * Records a grant so that a refusal always wins. Notion has no
 * compare-and-set, so: re-read, refuse if withdrawn; write only the consent
 * cell; re-read again, and if a refusal landed meanwhile (the flag a grant
 * never writes), put the cell back and refuse. A failed write is a refusal.
 *
 * Only a cell that says `withheld` moves to `granted-lead-pending` ("opened":
 * this call made that change). An empty cell is a row from before the cell
 * existed: whatever its submit did is already done, and no signed bit can
 * prove otherwise (reminder links are minted without one), so it moves
 * straight to `granted` and no submit Lead follows. Losing that one
 * pre-release Lead beats counting it twice.
 */
async function applyGrant(
  record: LeadRecord,
  dependencies: ServiceDependencies,
): Promise<"granted" | "opened" | "refused" | "uncertain"> {
  if (dependencies.gpc) return "refused";
  const { store } = dependencies;
  const fresh = await store.reread(record.pageId).catch(() => undefined);
  if (!fresh) return "uncertain";
  if (
    fresh.status === "unsubscribed" ||
    measurementWithdrawn(fresh) ||
    conversionBlocked(fresh.flags)
  )
    return "refused";
  const cell = fresh.measurementConsent ?? "";
  if (cell === MEASUREMENT_CONSENT_GRANTED || cell === MEASUREMENT_CONSENT_LEAD_PENDING) {
    await recordStageMeasurementCell(
      fresh.email,
      (dependencies.now ?? (() => new Date()))().toISOString(),
      cell,
    );
    return "granted";
  }
  const target =
    cell === MEASUREMENT_CONSENT_WITHHELD
      ? MEASUREMENT_CONSENT_LEAD_PENDING
      : MEASUREMENT_CONSENT_GRANTED;
  try {
    await store.recordMeasurementState(record.pageId, target);
  } catch {
    // The write may have landed. Never infer permission from its exception.
  }
  const after = await store.reread(record.pageId).catch(() => undefined);
  if (!after) return "uncertain";
  if (measurementWithdrawn(after)) {
    await store.recordMeasurementWithdrawal(record.pageId).catch(() => {});
    return "refused";
  }
  if (after.status === "unsubscribed" || conversionBlocked(after.flags)) return "refused";
  if (!measurementAllows(after, false)) return "uncertain";
  await recordStageMeasurementCell(
    after.email,
    (dependencies.now ?? (() => new Date()))().toISOString(),
    after.measurementConsent,
  );
  return target === MEASUREMENT_CONSENT_LEAD_PENDING ? "opened" : "granted";
}

/** Same floor as submit: a decoy and a real attempt answer in the same time. */
function grantFloor(dependencies: ServiceDependencies) {
  const clock = dependencies.now ?? (() => new Date());
  const sleep = dependencies.sleep ?? defaultSleep;
  const startedAtMs = clock().getTime();
  return <T>(result: T) => withResponseFloor(startedAtMs, () => clock().getTime(), sleep, result);
}

/**
 * Measurement allowed from the inbox card (or the banner) after the submit.
 * The poll handle — held only by the submitting tab, signed, short-lived —
 * names the attempt. The answer is always `{ ok: true }` after the same floor,
 * real attempt or decoy: nothing in it says what the row is. A form submit
 * does not emit a Lead or a CompleteRegistration. A row that is already
 * verified can emit CompleteRegistration from its stored time. This answer
 * still carries no browser event; the poll does.
 */
export async function grantAttemptMeasurementService(
  handle: string,
  input: AttemptGrantInput,
  dependencies: ServiceDependencies,
): Promise<MeasurementGrantResponse> {
  const floor = grantFloor(dependencies);
  const env = dependencies.env ?? process.env;
  const secret = requireSecret(env);
  const now = (dependencies.now ?? (() => new Date()))();
  if (dependencies.gpc) return floor({ ok: true });
  const parsed = verifyPollHandle(handle, secret, now.getTime(), POLL_HANDLE_TTL_MS);
  if (!parsed || !(dependencies.grantGate ?? processGrantGate)(parsed.leadId)) {
    return floor({ ok: true });
  }

  const record = await dependencies.store.findByLeadId(parsed.leadId).catch(() => undefined);
  if (!record || record.status === "unsubscribed") return floor({ ok: true });

  const outcome = await applyGrant(record, dependencies);
  if (outcome === "granted" || outcome === "opened") {
    const context = {
      ...(input.googleClientId ? { googleClientId: input.googleClientId } : {}),
      ...(input.fbp ? { fbp: input.fbp } : {}),
      ...(input.fbc ? { fbc: input.fbc } : {}),
    };
    await sendConversions(
      record,
      record.metaEventId || deterministicMetaEventId(parsed.leadId, secret),
      parsed.measurementConsent,
      context,
      dependencies,
      secret,
    );
    await storeClickCookie(record.pageId, input.fbc, dependencies);
    // Unverified rows produce no registration. The answer stays `{ ok: true }`.
    await emitStoredRegistration(
      record.pageId,
      context,
      dependencies,
      secret,
      Math.floor(now.getTime() / 1000),
    );
  }
  return floor({ ok: true });
}

/**
 * Measurement allowed on the confirmation page. The confirmation token names
 * the attempt; the lead must already be confirmed. Sends what was withheld.
 * The legacy browser half comes back only if that send landed. CompleteRegistration
 * uses the stored verification time and the same event id as the first path.
 */
export async function grantConfirmationMeasurementService(
  rawToken: string,
  input: ConversionContext,
  dependencies: ServiceDependencies,
): Promise<MeasurementGrantResponse> {
  const floor = grantFloor(dependencies);
  const env = dependencies.env ?? process.env;
  const secret = requireSecret(env);
  const now = (dependencies.now ?? (() => new Date()))();
  if (dependencies.gpc) return floor({ ok: true });
  if (!isVerificationTokenShape(rawToken)) return floor({ ok: true });
  const parsed = parseVerificationToken(rawToken, secret, now.getTime());
  if (!parsed || !(dependencies.grantGate ?? processGrantGate)(parsed.leadId)) {
    return floor({ ok: true });
  }

  let record: LeadRecord | undefined;
  try {
    record = await dependencies.store.findByLeadId(parsed.leadId);
  } catch {
    return floor({ ok: true, status: "retry" });
  }
  if (!record || record.status === "unsubscribed") return floor({ ok: true });
  if (!(record.emailVerified || record.status === "verified")) return floor({ ok: true });

  const outcome = await applyGrant(record, dependencies);
  if (outcome === "uncertain") return floor({ ok: true, status: "retry" });
  if (outcome === "refused") return floor({ ok: true });
  const eventId = deterministicMetaEventId(parsed.leadId, secret);
  const sent = await sendConversions(
    record,
    eventId,
    parsed.measurementConsent,
    input,
    dependencies,
    secret,
  );
  await storeClickCookie(record.pageId, input.fbc, dependencies);
  const final = await dependencies.store.reread(record.pageId).catch(() => undefined);
  if (!final) return floor({ ok: true, status: "retry" });
  if (!measurementAllows(final, parsed.measurementConsent)) return floor({ ok: true });
  // A failed legacy EmailVerified receipt must not suppress the independent
  // standard registration payload (including the Google verified-signup label).
  const registration = await emitStoredRegistration(
    final.pageId,
    input,
    dependencies,
    secret,
    Math.floor(now.getTime() / 1000),
  );
  return floor({
    ok: true,
    ...(sent ? browserLead(final, eventId) : { status: "retry" as const }),
    ...(registration ? { registration } : {}),
  });
}

/**
 * A refusal after the submit (inbox card, banner, or confirmation page) while
 * this browser still holds the attempt's handle or token. Recorded on the row,
 * so a later confirmation in any browser sends nothing. Retried and re-read:
 * `recorded` is true only when the row really shows the refusal (or there is
 * no row to refuse for).
 */
async function withdraw(
  leadId: string,
  dependencies: ServiceDependencies,
  refusalCanonical?: string,
  /**
   * Whether "no row for this id" counts as recorded. True for poll handles (a
   * decoy names no row, and its sealed address was already tried). False for
   * a confirmation token: it named a real row, and a resend that replaced
   * `Lead ID` must not turn a refusal into a silent no-op.
   */
  missIsRecorded = true,
): Promise<boolean> {
  let record: LeadRecord | undefined;
  try {
    record = await dependencies.store.findByLeadId(leadId);
    // A decoy handle (cooldown, send ceiling, already confirmed) names no row,
    // but the person's mail still confirms one: find it by the sealed address.
    // Every handle a submit returns carries it, so this lookup says nothing
    // about which kind of handle it was, and the answer stays the same.
    if (!record && refusalCanonical) {
      // The seal holds the address as stored (the row's title); the canonical
      // form is derived from it, so either column finds the row.
      record = await dependencies.store.findByEmail(
        canonicalEmail(refusalCanonical),
        refusalCanonical,
      );
    }
  } catch {
    return false;
  }
  if (!record) return missIsRecorded;
  return withdrawRecord(record, dependencies);
}

/** Writes the refusal onto a row already in hand, and confirms it by re-reading. */
async function withdrawRecord(
  record: LeadRecord,
  dependencies: ServiceDependencies,
): Promise<boolean> {
  let contextErased = true;
  try {
    await dependencies.forgetGoogleContext?.(record.email);
  } catch {
    contextErased = false;
  }
  // Persist refusal even if external context cleanup failed. The UI gets a
  // retry response until both are acknowledged; dispatch checks the row now.
  if (measurementWithdrawn(record)) {
    await recordStageMeasurementCell(
      record.email,
      (dependencies.now ?? (() => new Date()))().toISOString(),
      MEASUREMENT_CONSENT_WITHDRAWN,
    );
    return contextErased;
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await dependencies.store.recordMeasurementWithdrawal(record.pageId);
    } catch {
      // The re-read decides; the write may have landed before the error.
    }
    const after = await dependencies.store.reread(record.pageId).catch(() => undefined);
    if (after && measurementWithdrawn(after)) {
      await recordStageMeasurementCell(
        after.email,
        (dependencies.now ?? (() => new Date()))().toISOString(),
        MEASUREMENT_CONSENT_WITHDRAWN,
      );
      return contextErased;
    }
  }
  return false;
}

/** `recorded: false` only when a real refusal could not be written; retry. */
export type WithdrawResponse = { ok: true; recorded: boolean };

export async function withdrawAttemptMeasurementService(
  handle: string,
  dependencies: ServiceDependencies,
): Promise<WithdrawResponse> {
  const floor = grantFloor(dependencies);
  const secret = requireSecret(dependencies.env ?? process.env);
  const now = (dependencies.now ?? (() => new Date()))();
  // Longer than a poll or a grant may use it: a refusal has to land for as
  // long as any confirmation link for the signup can still be opened.
  const parsed = verifyPollHandle(handle, secret, now.getTime(), WITHDRAW_HANDLE_TTL_MS);
  const recorded = parsed
    ? await withdrawWithinBudget(parsed.leadId, dependencies, parsed.refusalCanonical)
    : false;
  return floor({ ok: true as const, recorded });
}

export async function withdrawConfirmationMeasurementService(
  rawToken: string,
  dependencies: ServiceDependencies,
): Promise<WithdrawResponse> {
  const floor = grantFloor(dependencies);
  const secret = requireSecret(dependencies.env ?? process.env);
  const now = (dependencies.now ?? (() => new Date()))();
  const parsed = isVerificationTokenShape(rawToken)
    ? parseVerificationToken(rawToken, secret, now.getTime())
    : undefined;
  const recorded = parsed
    ? await withdrawWithinBudget(parsed.leadId, dependencies, undefined, false)
    : false;
  return floor({ ok: true as const, recorded });
}

function defaultRefCode(): string {
  // Exactly 8 lowercase alphanumerics, matching every code already in the CRM.
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(12));
  return Buffer.from(bytes)
    .toString("base64url")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toLowerCase()
    .slice(0, 8);
}
