import { encodeLeadExperiment } from "../../src/lib/conversionExperimentContract.ts";
// In-memory doubles for the verification flow. Nothing here touches a network.
import type {
  CreatePendingInput,
  LeadRecord,
  LeadStore,
  MarkSentInput,
  MarkVerifiedInput,
  MarkWelcomeInput,
  StartAttemptInput,
} from "../../src/lib/verification/contracts.ts";
import type {
  VerificationMail,
  VerificationMailer,
  WelcomeMail,
} from "../../src/lib/verification/resend.ts";
import { verificationUrl } from "../../src/lib/verification/token.ts";
import { canonicalEmail } from "../../src/lib/api/abuse.ts";
import { DUE_WELCOME_OPEN_PREFIXES } from "../../src/lib/verification/dueWelcome.ts";
import { EMAIL_MARKETING_CONSENT_PENDING_GRANTED } from "../../src/lib/verification/emailMarketingConsent.ts";

export const TEST_SECRET = "test-verification-secret-at-least-32b";
export const TEST_ORIGIN = "https://watchdive.diveroid.com";

export const TEST_ENV = {
  WATCHDIVE_VERIFICATION_SECRET: TEST_SECRET,
  WATCHDIVE_PUBLIC_ORIGIN: TEST_ORIGIN,
};

let pageCounter = 0;

export function nextPageId(): string {
  pageCounter += 1;
  return `page-${pageCounter}`;
}

/** Deterministic lead ids so tests can name an attempt. */
export function leadIdFactory(prefix = 0): () => string {
  let n = prefix;
  return () => {
    n += 1;
    return `aaaaaaaa-bbbb-4ccc-8ddd-${n.toString(16).padStart(12, "0")}`;
  };
}

export class FakeLeadStore implements LeadStore {
  rows = new Map<string, LeadRecord>();
  byCanonical = new Map<string, string>();
  /** Attribution is written once and never read back, so the call is the record. */
  createPendingInputs: CreatePendingInput[] = [];
  markVerifiedCalls = 0;
  startAttemptCalls = 0;
  markSentCalls = 0;
  markWelcomeCalls = 0;
  /** Lets a test simulate a racing confirmation landing between write and read. */
  onMarkVerified?: (pageId: string, input: MarkVerifiedInput) => void;

  seed(record: Partial<LeadRecord> & { email: string; canonical: string }): LeadRecord {
    const row: LeadRecord = {
      pageId: record.pageId ?? nextPageId(),
      email: record.email,
      status: record.status ?? "pending",
      emailVerified: record.emailVerified ?? false,
      refCode: record.refCode ?? "seedcode",
      source: record.source ?? "hero",
      suspect: record.suspect ?? false,
      flags: record.flags ?? [],
      phone: record.phone ?? "",
      ...(record.smsConsent ? { smsConsent: record.smsConsent } : {}),
      leadId: record.leadId ?? "",
      metaEventId: record.metaEventId ?? "",
      sends: record.sends ?? 0,
      ...(record.sentAt ? { sentAt: record.sentAt } : {}),
      ...(record.expiresAt ? { expiresAt: record.expiresAt } : {}),
      ...(record.verifiedAt ? { verifiedAt: record.verifiedAt } : {}),
      ...(record.welcomeAt ? { welcomeAt: record.welcomeAt } : {}),
      ...(record.welcomeSchedule ? { welcomeSchedule: record.welcomeSchedule } : {}),
      ...(record.launchMail ? { launchMail: record.launchMail } : {}),
      ...(record.reservationMail ? { reservationMail: record.reservationMail } : {}),
      ...(record.reminder ? { reminder: record.reminder } : {}),
      ...(record.landingPath ? { landingPath: record.landingPath } : {}),
      ...(record.measurementConsent ? { measurementConsent: record.measurementConsent } : {}),
      ...(record.emailMarketingConsent ? { emailMarketingConsent: record.emailMarketingConsent } : {}),
      ...(record.metaFbc ? { metaFbc: record.metaFbc } : {}),
      ...(record.signupCountry ? { signupCountry: record.signupCountry } : {}),
      ...(record.signupCountrySource ? { signupCountrySource: record.signupCountrySource } : {}),
      ...(record.signupCountryObservedAt
        ? { signupCountryObservedAt: record.signupCountryObservedAt }
        : {}),
      ...(record.signupMethod ? { signupMethod: record.signupMethod } : {}),
      ...(record.googleSubject ? { googleSubject: record.googleSubject } : {}),
      ...(record.appleSubject ? { appleSubject: record.appleSubject } : {}),
      ...(record.authVerificationProvenance
        ? { authVerificationProvenance: record.authVerificationProvenance }
        : {}),
      ...(record.signupLocale ? { signupLocale: record.signupLocale } : {}),
      ...(record.experimentCell ? { experimentCell: record.experimentCell } : {}),
      ...(record.signedUpAt ? { signedUpAt: record.signedUpAt } : {}),
      ...(record.duplicate ? { duplicate: true } : {}),
      ...(record.pressOutbox ? { pressOutbox: record.pressOutbox } : {}),
      ...(record.pressSync ? { pressSync: record.pressSync } : {}),
    };
    this.rows.set(row.pageId, row);
    this.byCanonical.set(record.canonical, row.pageId);
    return row;
  }

  async findByEmail(canonical: string): Promise<LeadRecord | undefined> {
    const pageId = this.byCanonical.get(canonical);
    return pageId ? this.rows.get(pageId) : undefined;
  }

  listByAddressCalls = 0;
  /** Lets a test simulate a Notion failure on the address lookup. */
  failListByAddress = false;
  /** Same match as the Notion store: canonical email, or the exact address. */
  async listByAddress(canonical: string, email: string): Promise<LeadRecord[]> {
    this.listByAddressCalls += 1;
    if (this.failListByAddress) throw new Error("notion down");
    return [...this.rows.values()].filter(
      (row) => canonicalEmail(row.email) === canonical || row.email === email,
    );
  }

  async recordPhoneOptIn(pageId: string, phone: string, consent: string): Promise<void> {
    const row = this.rows.get(pageId);
    if (row) this.rows.set(pageId, { ...row, phone, smsConsent: consent });
  }

  async findByLeadId(leadId: string): Promise<LeadRecord | undefined> {
    if (!leadId) return undefined;
    for (const row of this.rows.values()) if (row.leadId === leadId) return row;
    return undefined;
  }

  async createPending(input: CreatePendingInput): Promise<LeadRecord> {
    this.createPendingInputs.push(input);
    return this.seed({
      email: input.email,
      canonical: input.canonical,
      status: "pending",
      refCode: input.refCode,
      source: input.source,
      suspect: input.suspect,
      flags: input.flags,
      phone: input.phone ?? "",
      leadId: input.leadId,
      expiresAt: input.expiresAt,
      sends: 1,
      ...(input.metaFbc ? { metaFbc: input.metaFbc } : {}),
      ...(input.measurementState ? { measurementConsent: input.measurementState } : {}),
      ...(input.emailMarketingConsent ? { emailMarketingConsent: input.emailMarketingConsent } : {}),
      // As the Notion store writes it.
      ...(input.experiment ? { experimentCell: encodeLeadExperiment(input.experiment) ?? "" } : {}),
      ...(input.signupCountry
        ? {
            signupCountry: input.signupCountry.country,
            signupCountrySource: input.signupCountry.countrySource,
            signupCountryObservedAt: input.signupCountry.countryObservedAt,
          }
        : {}),
      ...(input.pressOutbox ? { pressOutbox: input.pressOutbox } : {}),
      ...(input.pressSync ? { pressSync: input.pressSync } : {}),
      ...(input.signupMethod ? { signupMethod: input.signupMethod } : {}),
      ...(input.googleSubject ? { googleSubject: input.googleSubject } : {}),
      ...(input.appleSubject ? { appleSubject: input.appleSubject } : {}),
      ...(input.authVerificationProvenance
        ? { authVerificationProvenance: input.authVerificationProvenance }
        : {}),
      ...(input.signupLocale ? { signupLocale: input.signupLocale } : {}),
      signedUpAt: input.signedUpAt,
    });
  }

  async listByProviderSubject(provider: "google" | "apple", sub: string): Promise<LeadRecord[]> {
    return [...this.rows.values()].filter((row) =>
      provider === "google" ? row.googleSubject === sub : row.appleSubject === sub,
    );
  }

  async attachProviderSubject(
    pageId: string,
    provider: "google" | "apple",
    sub: string,
    provenance: string,
  ): Promise<"attached" | "present" | "conflict"> {
    const row = this.rows.get(pageId);
    if (!row) return "conflict";
    const current = provider === "google" ? row.googleSubject : row.appleSubject;
    if (current === sub) return "present";
    if (current) return "conflict";
    if (provider === "google") row.googleSubject = sub;
    else row.appleSubject = sub;
    if (!row.authVerificationProvenance) row.authVerificationProvenance = provenance;
    return "attached";
  }

  async markDuplicate(pageId: string): Promise<void> {
    const row = this.rows.get(pageId);
    if (row) this.rows.set(pageId, { ...row, duplicate: true });
  }

  reconfirmations: {pageId: string; at: string}[] = [];
  async noteReconfirmation(pageId: string, at: string): Promise<void> {
    this.reconfirmations.push({pageId, at});
  }

  async noteVerificationSend(
    pageId: string,
    input: { sends: number; sentAt: string; leadId?: string; expiresAt?: string; verificationChoiceDigest?: string },
  ): Promise<void> {
    const row = this.rows.get(pageId);
    if (!row) return;
    this.rows.set(pageId, {
      ...row,
      sends: input.sends,
      sentAt: input.sentAt,
      ...(input.leadId ? { leadId: input.leadId } : {}),
      ...(input.expiresAt ? { expiresAt: input.expiresAt } : {}),
      ...(input.verificationChoiceDigest ? { verificationChoiceDigest: input.verificationChoiceDigest } : {}),
    });
  }

  measurementFbcs: { pageId: string; metaFbc: string }[] = [];
  withdrawals: string[] = [];
  /** Every consent-cell write, in order: [pageId, state]. */
  measurementStates: [string, string][] = [];
  /** Test hook: runs inside a consent-cell write, before it lands. */
  onStateWrite?: (pageId: string, state: string) => void;
  failStateWrite = false;
  /** Test hook: runs inside the click-cookie write, before it lands. */
  onFbcWrite?: (pageId: string) => void;

  get measurementGrants(): string[] {
    return this.measurementStates.map(([pageId]) => pageId);
  }

  async recordMeasurementState(pageId: string, state: string): Promise<void> {
    this.onStateWrite?.(pageId, state);
    if (this.failStateWrite) throw new Error("notion down");
    this.measurementStates.push([pageId, state]);
    const row = this.rows.get(pageId);
    if (row) this.rows.set(pageId, { ...row, measurementConsent: state });
  }

  async recordMeasurementFbc(pageId: string, metaFbc: string): Promise<void> {
    this.onFbcWrite?.(pageId);
    this.measurementFbcs.push({ pageId, metaFbc });
    const row = this.rows.get(pageId);
    if (row) this.rows.set(pageId, { ...row, metaFbc });
  }

  async recordMeasurementWithdrawal(pageId: string): Promise<void> {
    this.withdrawals.push(pageId);
    const row = this.rows.get(pageId);
    if (!row) return;
    const flags = row.flags.includes("measurement-withdrawn")
      ? row.flags
      : [...row.flags, "measurement-withdrawn"];
    const { metaFbc: _drop, ...rest } = row;
    this.rows.set(pageId, {
      ...rest,
      flags,
      measurementConsent: "WD-AD-MEASUREMENT-CONSENT-V1:withdrawn",
    });
  }

  async startAttempt(pageId: string, input: StartAttemptInput): Promise<void> {
    this.startAttemptCalls += 1;
    const row = this.rows.get(pageId);
    if (!row) return;
    const countryFill =
      !row.signupCountry && input.signupCountry
        ? {
            signupCountry: input.signupCountry.country,
            signupCountrySource: input.signupCountry.countrySource,
            signupCountryObservedAt: input.signupCountry.countryObservedAt,
          }
        : {};
    this.rows.set(pageId, {
      ...row,
      status: "pending",
      ...(input.verificationAttemptLocale ? { verificationAttemptLocale: input.verificationAttemptLocale } : {}),
      leadId: input.leadId,
      expiresAt: input.expiresAt,
      sends: input.sends,
      ...countryFill,
    });
  }

  async markSent(pageId: string, input: MarkSentInput): Promise<void> {
    this.markSentCalls += 1;
    const row = this.rows.get(pageId);
    if (row) this.rows.set(pageId, { ...row, sentAt: input.sentAt });
  }

  async markVerified(pageId: string, input: MarkVerifiedInput): Promise<void> {
    this.markVerifiedCalls += 1;
    const row = this.rows.get(pageId);
    if (!row) return;
    this.rows.set(pageId, {
      ...row,
      status: "verified",
      emailVerified: true,
      verifiedAt: input.verifiedAt,
      metaEventId: input.metaEventId,
    });
    this.onMarkVerified?.(pageId, input);
  }

  async markWelcomeScheduled(pageId: string, input: MarkWelcomeInput): Promise<void> {
    this.markWelcomeCalls += 1;
    const row = this.rows.get(pageId);
    if (!row) return;
    const welcomeSchedule = input.dueCell ?? (
      input.providerId && /^[A-Za-z0-9][A-Za-z0-9._~-]{0,255}$/.test(input.providerId)
        ? `WD-WELCOME-SCHEDULE-V1:scheduled:${input.providerId}`
        : row.welcomeSchedule
    );
    this.rows.set(pageId, {
      ...row,
      welcomeAt: input.scheduledAt,
      ...(welcomeSchedule ? { welcomeSchedule } : {}),
    });
  }

  async recordWelcomeSchedule(pageId: string, value: string): Promise<void> {
    const row = this.rows.get(pageId);
    if (!row) return;
    this.rows.set(pageId, { ...row, welcomeSchedule: value });
  }

  async findDueWelcomes(query: { limit: number; dueOnOrBefore: string }): Promise<LeadRecord[]> {
    return [...this.rows.values()]
      .filter((row) =>
        row.welcomeAt && Date.parse(row.welcomeAt) <= Date.parse(query.dueOnOrBefore) &&
        row.emailMarketingConsent !== EMAIL_MARKETING_CONSENT_PENDING_GRANTED &&
        DUE_WELCOME_OPEN_PREFIXES.some((prefix) => (row.welcomeSchedule ?? "").startsWith(prefix)),
      )
      .sort((left, right) => Date.parse(left.welcomeAt!) - Date.parse(right.welcomeAt!))
      .slice(0, Math.max(query.limit, 0));
  }

  async reread(pageId: string): Promise<LeadRecord | undefined> {
    return this.rows.get(pageId);
  }

  async recordEmailMarketingConsent(pageId: string, value: string): Promise<void> {
    const row = this.rows.get(pageId);
    if (!row) return;
    if (!value) {
      const { emailMarketingConsent: _drop, ...rest } = row;
      this.rows.set(pageId, rest);
      return;
    }
    this.rows.set(pageId, { ...row, emailMarketingConsent: value });
  }
}

export class FakeMailer implements VerificationMailer {
  sent: VerificationMail[] = [];
  welcomes: WelcomeMail[] = [];
  cancels: string[] = [];
  /** Shifted on each cancel. Empty means the cancel is accepted. */
  cancelResults: Array<"cancelled" | "settled" | "uncertain" | "throw"> = [];
  fail = false;
  failWelcome = false;

  async send(input: VerificationMail): Promise<void> {
    if (this.fail) throw new Error("Resend delivery failed (503)");
    this.sent.push(input);
  }

  async sendWelcome(input: WelcomeMail): Promise<{ id: string }> {
    if (this.failWelcome) throw new Error("Resend delivery failed (503)");
    this.welcomes.push(input);
    return { id: `welcome-${input.leadId}` };
  }

  async cancelScheduledWelcome(id: string): Promise<{
    outcome: "cancelled" | "settled" | "uncertain";
    id: string;
  }> {
    this.cancels.push(id);
    const next = this.cancelResults.shift() ?? "cancelled";
    if (next === "throw") throw new Error("Resend cancel failed");
    return { outcome: next, id };
  }

  /** Fails every send until cleared, for provider-outage paths. */
  get lastUrl(): string | undefined {
    const last = this.sent[this.sent.length - 1];
    if (!last) return undefined;
    return verificationUrl(last.publicOrigin, last.token);
  }
}
