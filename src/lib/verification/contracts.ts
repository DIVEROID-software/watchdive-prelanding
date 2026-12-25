// Shared types, policy constants, and the exact live Notion field names for the
// transactional double opt-in flow.
//
// The Notion columns below are already provisioned on the live waitlist
// database. They are the whole persisted state of a verification: an opaque
// per-attempt `Lead ID`, when the mail went out, when the link dies, and
// whether the person confirmed. The raw token and the confirmation URL are
// never among them.
//
// Nothing here describes a client address. The legacy `IP` and `User agent`
// columns are neither read nor written by this flow — not even as a digest.
// Mail-bomb protection lives in `networkGate.ts`, entirely in process memory.
//
// Kept free of path-alias imports so `npm test` can load it directly.
import { formatKickstarterLaunchDate } from "../launch.ts";
import type { CompatibilityContext } from "../compatibility/context.ts";
import type { ExperimentContext } from "../conversionExperimentContract.ts";

/** Confirmation links last 24 hours. */
export const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
/**
 * How long a poll handle can still record a refusal (never a grant or a poll):
 * as long as any confirmation link for that signup can still be live — a
 * reminder sent up to 7 days after the first mail (reminder.ts
 * VERIFICATION_REMINDER_MAX_AGE_MS), valid for the TTL after the next hour
 * boundary. The browser keeps its handles exactly this long (signupHandles.ts).
 */
export const WITHDRAW_HANDLE_TTL_MS =
  7 * 24 * 60 * 60 * 1000 + VERIFICATION_TTL_MS + 60 * 60 * 1000;

/** Shortest gap between two confirmation mails to one address. */
export const VERIFICATION_RESEND_COOLDOWN_MS = 60 * 1000;

/** Hard ceiling on confirmation mails per lead, counted in `Verification sends`. */
export const VERIFICATION_MAX_SENDS = 5;

/**
 * How long after a confirmation the welcome mail carrying the invite link goes
 * out. Resend holds the message itself, so this needs no scheduler of ours and
 * the delay survives a redeploy.
 *
 * This is the legacy hold, still used while Buddy Invite is switched off
 * (WATCHDIVE_REFERRAL_PROGRAM_ENABLED unset): nothing changes for anyone until
 * the owner's final go-live.
 */
export const WELCOME_DELAY_MS = 24 * 60 * 60 * 1000;

/**
 * The hold for the welcome mail once Buddy Invite is switched on, when that
 * mail is the program guide (tiers, invite link, status page, rules).
 *
 * 30 minutes, not 24 hours (owner request, 2026-10-22): the guide is most
 * useful while the person still remembers signing up and can pass the link to
 * the buddies they dive with. It is not sent at once because the reservation
 * invite already goes out about three minutes after verification
 * (RESERVATION_INVITE_DELAY_MS); two mails in the same minute compete for
 * attention and look like a burst to inbox filters.
 */
export const BUDDY_GUIDE_DELAY_MS = 30 * 60 * 1000;

/** A poll handle outlives the link it belongs to by nothing. */
export const POLL_HANDLE_TTL_MS = VERIFICATION_TTL_MS;

/**
 * Every submit takes at least this long. Without a floor the response time
 * itself is the oracle the generic message exists to close: a new address waits
 * on Notion and Resend, while an already-confirmed one returns immediately.
 */
export const MIN_RESPONSE_MS = 400;

// --- poll gate -------------------------------------------------------------
//
// A poll handle is a bearer string that survives in a tab, so a replayed burst
// is normal traffic, not necessarily an attack. Either way it must not become a
// Notion query per request.

/**
 * A poll answer is reused for this long before the store is asked again. Sized
 * against the client's opening interval so a replayed burst — or several tabs
 * sharing one handle — cannot outpace it.
 */
export const POLL_CACHE_TTL_MS = 8000;

/** Hard ceiling on store reads one handle may ever cause. */
export const POLL_MAX_STORE_READS_PER_HANDLE = 20;

/** Bounded so a flood of distinct handles cannot grow the process heap. */
export const POLL_GATE_MAX_ENTRIES = 5000;

/**
 * One response for a new address, an address already pending, an address
 * already verified, and a provider failure. Anything that varies turns the
 * form into an address-existence oracle.
 *
 * It also does not promise a delivery. A repeat submit inside the cooldown, an
 * already-verified address, and a rejected send all reach this message without
 * any mail going out.
 */
export const GENERIC_PENDING_MESSAGE =
  "If this address can receive email, a confirmation link is on its way. Open it to confirm.";

// --- exact live Notion property names -------------------------------------

export const FIELD_VERIFICATION_STATUS = "Verification status";
export const FIELD_VERIFICATION_SENT = "Verification sent";
export const FIELD_VERIFICATION_EXPIRES = "Verification expires";
export const FIELD_EMAIL_VERIFIED = "Email verified";
export const FIELD_VERIFIED_AT = "Verified at";
export const FIELD_VERIFICATION_SENDS = "Verification sends";
export const FIELD_LEAD_ID = "Lead ID";
export const FIELD_META_EVENT_ID = "Meta Event ID";
export const FIELD_WELCOME_EMAIL = "Welcome email";
/**
 * Rich text. The Resend id of the welcome scheduled for this row.
 * Absent on rows scheduled before the column existed. Never backfilled.
 */
export const FIELD_WELCOME_EMAIL_ID = "Welcome email id";
export const FIELD_VERIFICATION_CHOICE_DIGEST = "Verification choice digest";
export const FIELD_VERIFICATION_ATTEMPT_LOCALE = "Verification attempt locale";
/**
 * The one confirmation reminder (rich_text). NOT yet provisioned: it has to be
 * added to the live database by hand. Until it exists, Notion rejects every
 * query and write that names it, and the reminder job sends nothing at all.
 * Any non-empty value means "this signup has had its reminder, or an attempt
 * at one" and is never cleared, so no signup can be reminded twice.
 */
export const FIELD_VERIFICATION_REMINDER = "Verification reminder";
export const FIELD_SIGNED_UP = "Signed up";
export const FIELD_SUSPECT = "Suspect";
/** PII-free, HMAC-sealed first-touch context used to replay LaunchOS events. */
export const FIELD_LAUNCHOS_REPLAY_METADATA = "LaunchOS replay metadata";
/** Exact, non-PII state of the optional advertising-measurement authority. */
export const FIELD_MEASUREMENT_CONSENT = "Measurement consent";
/** Leaves a small safety margin below Notion's 2,000-character rich-text limit. */
export const LAUNCHOS_REPLAY_METADATA_MAX_LENGTH = 1_980;

export const MEASUREMENT_CONSENT_GRANTED = "WD-AD-MEASUREMENT-CONSENT-V1:granted" as const;
export const MEASUREMENT_CONSENT_WITHDRAWN = "WD-AD-MEASUREMENT-CONSENT-V1:withdrawn" as const;
/**
 * The `Measurement consent` cell is a small state machine (2026-10-08):
 *
 *   withheld ──grant──▶ granted-lead-pending ──Lead acknowledged by Meta──▶ granted
 *       │                       │                                            │
 *       └─────────── any refusal ▶ withdrawn (+ `measurement-withdrawn` flag) ◀┘
 *
 * `withheld`: the submit carried no consent, so its `Lead` was never sent.
 * `granted-lead-pending`: consent given later; that `Lead` still has to go out
 * (and is retried by the next grant, resend or confirmation until Meta takes it).
 * `granted`: consent, and the submit `Lead` is done (or went out at submit).
 * An empty cell is a row from before this release: never read as "withheld".
 */
export const MEASUREMENT_CONSENT_WITHHELD = "WD-AD-MEASUREMENT-CONSENT-V1:withheld" as const;
export const MEASUREMENT_CONSENT_LEAD_PENDING =
  "WD-AD-MEASUREMENT-CONSENT-V1:granted-lead-pending" as const;

// Measurement-only reconciliation context already provisioned on the live
// waitlist database. Withdrawal clears these without touching operational CRM
// state such as the address, verification, Counted, Suspect, or Duplicate.
export const FIELD_ENVIRONMENT = "Environment";
export const FIELD_ACQUISITION_PATH = "Acquisition path";
export const FIELD_QUALIFICATION_RULE_VERSION = "Qualification rule version";
export const FIELD_SOURCE_SCHEMA_VERSION = "Source schema version";
export const FIELD_META_CAMPAIGN_ID = "Meta Campaign ID";
export const FIELD_META_ADSET_ID = "Meta Ad Set ID";
export const FIELD_META_AD_ID = "Meta Ad ID";
/**
 * Meta Instant Form lead id. Rich text. Distinct from verification `Lead ID`,
 * which stays the signed-token UUID. Absent on the live database until root
 * adds it. A native create names it and does not retry without it.
 */
export const FIELD_LEADGEN_ID = "Leadgen ID";

// Attribution columns, already provisioned on the live database as text.
export const FIELD_UTM_SOURCE = "UTM Source";
export const FIELD_UTM_MEDIUM = "UTM Medium";
export const FIELD_UTM_CAMPAIGN = "UTM Campaign";
export const FIELD_UTM_CONTENT = "UTM Content";
export const FIELD_UTM_TERM = "UTM Term";
export const FIELD_LANDING_PATH = "Landing path";

/**
 * Coarse signup geography. Not on the live database yet: a create that names
 * a missing column is retried without these three, and no existing row is
 * rewritten to fill them. `unknown` is a stored value, distinct from an empty
 * cell on a row that predates the columns.
 */
export const FIELD_SIGNUP_COUNTRY = "Signup country";
export const FIELD_SIGNUP_COUNTRY_SOURCE = "Signup country source";
export const FIELD_SIGNUP_COUNTRY_OBSERVED = "Signup country observed";

/**
 * How the row was first created. Written once. A later sign-in must not
 * replace it. `Source` stays the form placement (hero/offer) and is not this.
 */
export const FIELD_SIGNUP_METHOD = "Signup method";
export const FIELD_GOOGLE_SUBJECT = "Google subject";
export const FIELD_APPLE_SUBJECT = "Apple subject";
export const FIELD_AUTH_VERIFICATION_PROVENANCE = "Auth verification provenance";
export const FIELD_SIGNUP_LOCALE = "Signup locale";
export const SIGNUP_METHODS = ["email", "google", "apple"] as const;
export type SignupMethod = (typeof SIGNUP_METHODS)[number];
export const SIGNUP_COUNTRY_UNKNOWN = "unknown";
/** Vercel edge header. A form, a page language, or an email domain is not this. */
export const SIGNUP_COUNTRY_SOURCE_VERCEL = "x-vercel-ip-country";
/**
 * Allowlisted Instant Form market recorded with the new native row.
 * This is the form registry entry, not the person's residence and not a
 * country inferred from language, the email domain, or ad targeting.
 */
export const SIGNUP_COUNTRY_SOURCE_NATIVE_FORM = "native_form_market";
/** No trusted sensor ran, or the claim did not come from one. */
export const SIGNUP_COUNTRY_SOURCE_UNKNOWN = "unknown";

export const STATUS_PENDING = "pending";
export const STATUS_VERIFIED = "verified";

export const COUNTABLE_STATUS_FILTER = {
  or: [
    { property: FIELD_VERIFICATION_STATUS, select: { equals: STATUS_VERIFIED } },
    { property: FIELD_VERIFICATION_STATUS, select: { is_empty: true } },
  ],
} as const;
export const STATUS_UNSUBSCRIBED = "unsubscribed";
/** Existing live option used only for non-operational synthetic tombstones. */
export const STATUS_SUPPRESSED = "suppressed";

/**
 * `legacy` is a row written before this flow existed: no status at all. Those
 * people joined under single opt-in and keep counting, but they are never
 * treated as a confirmation this flow produced.
 */
export type VerificationStatus = "pending" | "verified" | "unsubscribed" | "legacy";

export type LeadRecord = {
  /** Explicitly requested model result, not verification or purchase status. */
  compatibility?: CompatibilityContext;
  pageId: string;
  email: string;
  status: VerificationStatus;
  emailVerified: boolean;
  refCode: string;
  source: string;
  /**
   * Coarse country written at row creation. Absent means the cell was empty
   * (a legacy row, or a create that had to drop the not-yet-provisioned
   * columns). The stored word `unknown` means this signup was observed and
   * had no trusted country. Never an IP address, a phone calling code, or
   * the page language.
   */
  signupCountry?: string;
  signupCountrySource?: string;
  signupCountryObservedAt?: string;
  suspect: boolean;
  flags: string[];
  phone: string;
  /** Versioned, explicit SMS opt-in; separate from advertising measurement. */
  smsConsent?: string;
  leadId: string;
  metaEventId: string;
  sends: number;
  sentAt?: string;
  expiresAt?: string;
  verifiedAt?: string;
  /** Set once the welcome mail has been accepted by the provider. */
  welcomeAt?: string;
  /**
   * Raw `Welcome email id` cell. The owned Resend id and its cancel state.
   * Absent when the welcome predates the column or the id was not stored.
   */
  welcomeSchedule?: string;
  /**
   * Raw `Launch mail` / `Reservation mail` cells, read only for their opt-out
   * markers (`unsubscribed …`, written by /unsubscribe). Absent when empty.
   */
  launchMail?: string;
  reservationMail?: string;
  /** Raw `Verification reminder` cell. Non-empty = reminder already claimed. */
  reminder?: string;
  /** First-touch landing path, read only to pick the reminder's language. */
  landingPath?: string;
  /**
   * Raw `Measurement consent` cell. `MEASUREMENT_CONSENT_GRANTED` is written
   * when the person allows advertising measurement after submitting (the inbox
   * card or the confirmation page); `MEASUREMENT_CONSENT_WITHDRAWN` by the
   * withdrawal registry. Withdrawn always wins over every other signal.
   */
  measurementConsent?: string;
  /**
   * Raw `Email marketing consent` cell. Absent when empty or when the column
   * is not on the page. Empty means a historic signup: marketing eligibility
   * is unchanged. This flow does not backfill those rows.
   */
  emailMarketingConsent?: string;
  verificationChoiceDigest?: string;
  verificationAttemptLocale?: string;
  /**
   * Meta click cookie value (`fb.1.<ms>.<fbclid>`), stored only once measurement
   * was allowed and only when `NOTION_META_FBC_PROPERTY` names the column. It is
   * what lets the confirmation, usually opened in a different browser than the
   * ad click, be attributed to that click.
   */
  metaFbc?: string;
  /** First-touch campaign tags, read back for the late submit `Lead`. */
  utm?: { source?: string; medium?: string; campaign?: string; content?: string; term?: string };
  /** Set on create only. Empty on rows that predate the column. */
  signupMethod?: SignupMethod;
  googleSubject?: string;
  appleSubject?: string;
  authVerificationProvenance?: string;
  signupLocale?: string;
  /** Raw `Conversion experiment` cell as written at signup; empty when unmeasured. */
  experimentCell?: string;
  /** `Signed up` instant, used only to pick the earliest of two raced pages. */
  signedUpAt?: string;
  duplicate?: boolean;
  /** Raw `Press event` / `Press sync` cells; absent unless the row came through a press link. */
  pressOutbox?: string;
  pressSync?: string;
};

/**
 * The campaign that produced a lead, as the CRM stores it.
 *
 * Written once, when the row is created. A resend of the same address goes
 * through `startAttempt`, which never touches these columns, so the campaign
 * frozen by the first accepted submit is the one that survives.
 *
 * `fbclid` is deliberately not here. It names a click rather than a campaign,
 * and its only use is strengthening the Meta match — so it stops at the server
 * and never becomes a column.
 */
export type LeadAttribution = {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  landingPath?: string;
  /**
   * Meta click id. Written to the CRM only when `NOTION_FBCLID_PROPERTY` names
   * an existing rich_text column (an unknown property would make Notion reject
   * the whole row, so it is opt-in).
   */
  fbclid?: string;
};

export type SignupCountrySource =
  | typeof SIGNUP_COUNTRY_SOURCE_VERCEL
  | typeof SIGNUP_COUNTRY_SOURCE_NATIVE_FORM
  | typeof SIGNUP_COUNTRY_SOURCE_UNKNOWN;

/**
 * Server-owned observation stored on a new signup. The browser payload cannot
 * produce one: a client country, cookie, or phone calling code is not this.
 * `native_form_market` is the only non-sensor source that may carry an ISO code.
 */
export type SignupCountryObservation = {
  /** ISO 3166-1 alpha-2, or `unknown` when the trusted Vercel sensor had no country. */
  country: string;
  countrySource: SignupCountrySource;
  /** ISO-8601 UTC time the server recorded this observation. */
  countryObservedAt: string;
};

/** PII-free browser context accepted by the LaunchOS website adapter. */
export type LaunchOsMeasurementContext = {
  funnelInstanceId: string;
  attribution: {
    campaignId?: string;
    adsetId?: string;
    targetId?: string;
    adId?: string;
    contentId?: string;
  };
  measurementConsent: {
    purpose: "advertising_measurement";
    state: "granted";
    version: "WD-AD-MEASUREMENT-CONSENT-V1";
  };
  placement?: "hero" | "offer";
};

/**
 * Server-bound consent evidence. The browser can never provide this field: the
 * request handler derives it from the verified HttpOnly authority cookie and
 * overwrites the browser payload before anything is sealed or dispatched.
 */
export type LaunchOsAuthorizedMeasurementContext = LaunchOsMeasurementContext & {
  authorityReferenceHash: string;
  attributionAuthority: "approved_meta_identity_snapshot_v1";
};

/**
 * Inputs available only after the CRM has accepted the lead. The server turns
 * these into one HMAC-sealed, PII-free replay contract; the canonical address
 * is used to derive the opaque lead id and is never written into the envelope.
 */
export type LaunchOsReplaySeed = {
  canonicalEmail: string;
  suspect: boolean;
  signedUpAt: string;
  context: LaunchOsAuthorizedMeasurementContext;
};

export type CreatePendingInput = {
  /** Required durable field for an explicit compatibility request; never silently dropped. */
  compatibility?: CompatibilityContext;
  email: string;
  canonical: string;
  phone?: string;
  source: string;
  refCode: string;
  referredBy?: string;
  flags: string[];
  suspect: boolean;
  signedUpAt: string;
  leadId: string;
  expiresAt: string;
  attribution?: LeadAttribution;
  /**
   * Coarse country of this new signup. Omitted on purpose when the caller has
   * no server probe — that absence must not be written as `unknown`, which
   * would look like a real observation of a country-less request.
   */
  signupCountry?: SignupCountryObservation;
  /** Present only when the submitting browser allowed measurement. */
  metaFbc?: string;
  /** Initial `Measurement consent` state: granted, or withheld. */
  measurementState?: string;
  /**
   * Pending `Email marketing consent` value for a new row. Omitted when the
   * submit named no choice. A missing column is dropped and the row is still
   * created; confirmation then writes the durable value from the signed link.
   */
  emailMarketingConsent?: string;
  /** New consented, non-suspect row only; never rewritten on resend. */
  experiment?: ExperimentContext;
  /** New rows only. A resend goes through `startAttempt` and does not write this. */
  signupMethod?: SignupMethod;
  googleSubject?: string;
  appleSubject?: string;
  authVerificationProvenance?: string;
  signupLocale?: string;
  /**
   * Social creates fail closed when the provider subject column is missing.
   * Email creates leave this unset so a missing `Signup method` column is dropped.
   */
  requireProviderSubject?: boolean;
  /**
   * Press link reference kept on a new row (pressAttribution.server.ts): the
   * `Press event` cell and the initial `Press sync` state. Optional columns.
   */
  pressOutbox?: string;
  pressSync?: string;
  /**
   * Native Instant Form only. Written on the create request together with
   * Source. Website callers omit it. A missing column fails the create.
   */
  nativeCrm?: {
    leadgenId: string;
    adId?: string;
    adsetId?: string;
    campaignId?: string;
  };
};

/** Written when a new attempt is minted — this is what kills the previous link. */
export type StartAttemptInput = {
  verificationAttemptLocale?: string;
  leadId: string;
  expiresAt: string;
  sends: number;
  /**
   * Filled only when the row has no signup country yet. A present country is
   * not replaced, and this is never inferred from locale.
   */
  signupCountry?: SignupCountryObservation;
};

export type MarkSentInput = {
  sentAt: string;
};

/** When the welcome mail was handed to the provider, not when it will arrive. */
export type MarkWelcomeInput = {
  scheduledAt: string;
  /** First-party welcome marker stored in the same write as its due time. */
  dueCell?: string;
  /** Resend id from the accepted scheduled send. Omitted only when the provider returned none. */
  providerId?: string;
};

export type MarkVerifiedInput = {
  verifiedAt: string;
  metaEventId: string;
};

export interface LeadStore {
  findByEmail(canonical: string, email: string): Promise<LeadRecord | undefined>;
  /**
   * Every row of an address (same canonical email or exact email), for the
   * opt-out check before a promotional mail. Read-only. Throws rather than
   * return a partial list.
   */
  listByAddress?(canonical: string, email: string): Promise<LeadRecord[]>;
  findByLeadId(leadId: string): Promise<LeadRecord | undefined>;
  createPending(input: CreatePendingInput): Promise<LeadRecord>;
  startAttempt(pageId: string, input: StartAttemptInput): Promise<void>;
  markSent(pageId: string, input: MarkSentInput): Promise<void>;
  markVerified(pageId: string, input: MarkVerifiedInput): Promise<void>;
  markWelcomeScheduled(pageId: string, input: MarkWelcomeInput): Promise<void>;
  /**
   * Writes only `Welcome email id`. Does not change the welcome date, consent,
   * or verification. Optional so a store double that predates the column still
   * typechecks. A missing method leaves the previous cell for a later retry.
   */
  recordWelcomeSchedule?(pageId: string, value: string): Promise<void>;
  /**
   * Open first-party welcomes only (`WD-WELCOME-DUE-V1` due, claimed, or
   * uncertain). Never a historic date-only row or a `WD-WELCOME-SCHEDULE-V1` id.
   * Optional so a store double that predates the tick still typechecks.
   */
  findDueWelcomes?(query: { limit: number; dueOnOrBefore: string }): Promise<LeadRecord[]>;
  /** Writes only the `Measurement consent` cell. */
  recordMeasurementState(pageId: string, state: string): Promise<void>;
  /**
   * Writes only `Email marketing consent`. Empty clears a pending choice.
   * Optional so a store double that predates the column still typechecks.
   * Callers treat a missing method as "this choice was not persisted".
   */
  recordEmailMarketingConsent?(pageId: string, value: string): Promise<void>;
  /** Writes only the click-cookie column, when it is configured. */
  recordMeasurementFbc(pageId: string, metaFbc: string): Promise<void>;
  /** `Measurement consent` = withdrawn, adds the withdrawal flag, clears the click cookie. */
  recordMeasurementWithdrawal(pageId: string): Promise<void>;
  reread(pageId: string, options?: { requireMarketingConsent: boolean }): Promise<LeadRecord | undefined>;
  recordCompatibility?(pageId: string, context: CompatibilityContext): Promise<void>;
  recordPhoneOptIn?(pageId: string, phone: string, consent: string): Promise<void>;
  /** Pages whose provider subject cell equals `sub`. Empty when the column is absent. */
  listByProviderSubject?(provider: "google" | "apple", sub: string): Promise<LeadRecord[]>;
  /**
   * Writes only an empty provider subject cell, and provenance when that cell
   * is also empty. Never touches verification, email, source, consent, or payment.
   */
  attachProviderSubject?(
    pageId: string,
    provider: "google" | "apple",
    sub: string,
    provenance: string,
  ): Promise<"attached" | "present" | "conflict">;
  /** Checkbox only. A missing column must not verify the loser. */
  markDuplicate?(pageId: string): Promise<void>;
  /** Send counter and sent time only. Does not replace Lead ID or Verified at. */
  noteVerificationSend?(
    pageId: string,
    input: { sends: number; sentAt: string; leadId?: string; expiresAt?: string; verificationChoiceDigest?: string },
  ): Promise<void>;
  /** Latest signed-link reconfirmation; never overwrites original Verified at. */
  noteReconfirmation?(pageId: string, at: string): Promise<void>;
}

export type PendingResponse = {
  ok: true;
  status: "pending" | "already_verified";
  message: string;
  /** Opaque signed handle: attempt id and issue time, never an address. */
  handle: string;
};

/**
 * The list is full. A cap the page draws but never enforces is invented
 * scarcity, so this is a real outcome the form has to be able to receive.
 */
export type ClosedResponse = {
  ok: true;
  status: "closed";
  message: string;
};

export const WAITLIST_CLOSED_MESSAGE =
  `The pre-launch list is full. WatchDive launches on Kickstarter in ${formatKickstarterLaunchDate("en")}.`;

export type ConfirmStatus = "verified" | "expired" | "already_verified" | "invalid";

/**
 * What the browser needs to fire its half of the Meta conversion. One shape,
 * defined once: confirm and poll hand back the same thing, and three copies of
 * the literal was three places for them to drift apart.
 */
export type BrowserLead = { eventId: string; source: string; hasPhone: boolean };

/**
 * Browser half of a true CompleteRegistration.
 * `eventTime` is the original verification, in unix seconds. It is not the
 * time the tag happens to run.
 */
export type BrowserRegistration = {
  eventName: "CompleteRegistration";
  eventId: string;
  eventTime: number;
  contentName: string;
  value: number;
  currency: string;
  signupLocale: string | null;
  source: string | null;
};

export type ConfirmResponse = {
  /** Read-only receipt handle for browser measurement after the UI completes. */
  completionHandle?: string;
  /** Buddy settings credential; ON + successful confirmation only, kept in memory. */
  statusToken?: string;
  ok: true;
  status: ConfirmStatus;
  refCode?: string;
  /**
   * `YYYY-MM-DD` (KST): the day the advertising consent on this Korean link was
   * given. Present only while that consent is stored.
   */
  adConsentOn?: string;
  /** This signup was shown the USD 179 line. Absent for everyone else. */
  earlyBirdVerified?: true;
  /** Operational preference only; returned to the email-link holder, never a number. */
  phoneAdded?: true;
  /** Present only when measurement is permitted for this lead. */
  browserLead?: BrowserLead;
  /**
   * First email-link CompleteRegistration, for the token holder only.
   * Omitted on resend, already-verified, and every public submit response.
   * `eventTime` is the verification clock. The browser refuses this after 48 hours.
   */
  registration?: BrowserRegistration;
  /**
   * The lead is confirmed but nobody has allowed advertising measurement for
   * it yet (and nobody withdrew it). The page may ask once; the answer goes to
   * `grantConfirmationMeasurement`. Never set for abuse-flagged rows.
   */
  measurementAsk?: true;
  /**
   * The confirming browser sent its stored refusal and it could not be
   * written: nothing was sent, and the page must keep Try again.
   */
  refusalRecorded?: false;
  /**
   * A withdraw-only credential for this signup (a poll handle carrying the
   * sealed address), kept by the page so a later refusal still lands after a
   * resend replaced the attempt id. Present on verified and already_verified.
   */
  refusalHandle?: string;
};

/**
 * The answer to a measurement grant.
 *
 * An attempt grant (poll handle) is exactly `{ ok: true }` for a real row, a
 * decoy, an invalid or expired handle, a withdrawal, and an abuse flag. It
 * never carries a browser event. A confirmation-token grant may include the
 * legacy verification half and, when the stored verification time is still
 * fresh, the CompleteRegistration half. `status: "retry"` is only that
 * confirmation path, and only when the consent write could not be confirmed.
 */
export type MeasurementGrantResponse = {
  ok: true;
  /** Confirmation token only: the server could not confirm the grant. */
  status?: "retry";
  /**
   * The confirmation's legacy browser half — only on the confirmation-page
   * grant, whose caller holds the token, and only when it was actually sent.
   */
  browserLead?: BrowserLead;
  /**
   * CompleteRegistration for a verified row whose stored `Verified at` is
   * still inside 48 hours. Same event id as the first verification path.
   * Omitted when that time is missing, stale, or the row is not allowed.
   */
  registration?: BrowserRegistration;
};

export type PollResponse = {
  ok: true;
  status: "pending" | "verified" | "expired";
  refCode?: string;
  /** Same mark as on the confirmation answer. */
  earlyBirdVerified?: true;
  browserLead?: BrowserLead;
  /**
   * Browser half only. The poll does not send. Present when the verified row
   * allows measurement and its stored `Verified at` is still inside 48 hours.
   */
  registration?: BrowserRegistration;
};

/**
 * A honeypot / disposable / headless signal disqualifies the conversion. A
 * shared IP stays a review flag only — it is not grounds to drop a real
 * confirmed lead, which is how the public counters already treat it.
 */
export function conversionBlocked(flags: string[]): boolean {
  return flags.some((flag) => flag !== "ip-repeat" && flag !== FLAG_MEASUREMENT_WITHDRAWN);
}

/**
 * Written to `Flags` when someone refuses advertising measurement after their
 * submit. A grant only ever writes `Measurement consent`, never `Flags`, so a
 * refusal recorded here cannot be overwritten by a grant racing it. It is not
 * an abuse signal: operational mail (reminder, welcome) ignores it.
 */
export const FLAG_MEASUREMENT_WITHDRAWN = "measurement-withdrawn";

/**
 * Whether a row's stored flags stop a verification message.
 * Disposable and headless do. A stored honeypot flag does not: it describes the
 * submit that created the row, and a later clean submit of the same address
 * (the "resend" button) must still be mailed. A submit whose own honeypot was
 * filled is never mailed; `requestVerificationService` stops it on the request.
 * The honeypot flag still blocks a conversion.
 */
export function verificationSendBlocked(flags: string[]): boolean {
  return flags.some(
    (flag) => flag !== "ip-repeat" && flag !== FLAG_MEASUREMENT_WITHDRAWN && flag !== "honeypot",
  );
}

/** Flags that say something about abuse or review, not about measurement. */
export function reviewFlags(flags: string[]): string[] {
  return flags.filter((flag) => flag !== FLAG_MEASUREMENT_WITHDRAWN);
}
