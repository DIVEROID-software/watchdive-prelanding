// First-party welcome delivery for welcomes authorized after this change.
//
// Confirm writes a due cell and the due instant. It does not call Resend.
// The office launchd job `com.diveroid.watchdive-verification-reminder`
// (StartInterval 300, RunAtLoad) already calls
// /api/cron/verification-reminder-v2. That job owns the schedule.
// handleVerificationReminderCron calls runDueWelcomes on the same request.
// This module owns eligibility and the send. Do not add a second cron or a
// second sender for this flow. A due welcome can be one tick late.
//
// Rows that already carry WD-WELCOME-SCHEDULE-V1 stay on the cancel path.
// This query never selects them, and it never backfills a date-only row.
//
// Cells, all in `Welcome email id`:
//   WD-WELCOME-DUE-V1:due:<epochMs>:<legacy|guide>:<locale>
//   WD-WELCOME-DUE-V1:claimed:<epochMs>:<mode>:<locale>:<claimedAtMs>
//   WD-WELCOME-DUE-V1:uncertain:<epochMs>:<mode>:<locale>
//   WD-WELCOME-DUE-V1:sent:<providerId>
//   WD-WELCOME-DUE-V1:skipped
//   WD-WELCOME-DUE-V1:no-consent   Korean rules and no committed consent. Not
//                                  sent; a consent confirmed later queues it once
//   WD-WELCOME-DUE-V1:held    prior send outcome requires provider reconciliation
//   WD-WELCOME-DUE-V1:failed
import { canonicalEmail } from "../api/abuse.ts";
import { isLocale, type Locale } from "../i18n/locale.ts";
import { optOutAddressKey, rowOptedOut } from "../referral/notices.ts";
import { referralSecret, rulesUrl, statusUrl } from "../referral/statusToken.ts";
import { conversionBlocked, type LeadRecord, type LeadStore } from "./contracts.ts";
import {
  adSendAllowed,
  explicitMarketingRefusal,
  marketingSendAllowed,
} from "./emailMarketingConsent.ts";
import {
  buddyAdFooter,
  buddyUnsubscribeUrl,
  classifyDeliveryFailure,
  koreanAdConsentRequired,
  type VerificationMailer,
} from "./resend.ts";
import { requirePublicOrigin, type TokenEnvironment } from "./token.ts";
import { isWelcomeProviderId } from "./welcomeSchedule.ts";

export const DUE_WELCOME_PREFIX = "WD-WELCOME-DUE-V1";
export const DUE_WELCOME_SKIPPED = `${DUE_WELCOME_PREFIX}:skipped`;
export const DUE_WELCOME_NO_CONSENT = `${DUE_WELCOME_PREFIX}:no-consent`;
export const DUE_WELCOME_HELD = `${DUE_WELCOME_PREFIX}:held`;
// Resend retains idempotency keys for 24 hours. The original due instant is
// a conservative lower bound for the first possible provider attempt.
export const DUE_WELCOME_RETRY_WINDOW_MS = 23 * 60 * 60 * 1000;
export const DUE_WELCOME_FAILED = `${DUE_WELCOME_PREFIX}:failed`;
/** Open cells the tick may select. Historic schedule ids use another prefix. */
export const DUE_WELCOME_OPEN_PREFIXES = [
  `${DUE_WELCOME_PREFIX}:due:`,
  `${DUE_WELCOME_PREFIX}:uncertain:`,
  `${DUE_WELCOME_PREFIX}:claimed:`,
] as const;

export const DUE_WELCOME_MAX_ROWS = 20;
export const DUE_WELCOME_BUDGET_MS = 12_000;
/** A claim newer than this is left for the tick that wrote it. */
export const DUE_WELCOME_CLAIM_HOLD_MS = 2 * 60 * 1000;

const EPOCH = /^[0-9]{1,16}$/;
const MODES = new Set(["legacy", "guide"]);

export type DueWelcomeMode = "legacy" | "guide";

export type DueWelcome =
  | { kind: "absent" }
  | { kind: "other" }
  | { kind: "unrecognised" }
  | { kind: "skipped" | "no-consent" }
  | { kind: "failed" | "held" }
  | { kind: "sent"; id: string }
  | { kind: "due" | "uncertain"; dueAtMs: number; mode: DueWelcomeMode; locale: Locale }
  | {
      kind: "claimed";
      dueAtMs: number;
      mode: DueWelcomeMode;
      locale: Locale;
      claimedAtMs: number;
    };

export type DueWelcomeSummary = {
  examined: number;
  sent: number;
  skipped: number;
  deferred: number;
  uncertain: number;
  failed: number;
  dryRun: boolean;
};

type OpenDue = Extract<DueWelcome, { kind: "due" | "uncertain" | "claimed" }>;

function safeEpoch(value: string | undefined): number | undefined {
  if (!value || !EPOCH.test(value)) return undefined;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 0) return undefined;
  return parsed;
}

function asMode(value: string | undefined): DueWelcomeMode | undefined {
  return value && MODES.has(value) ? (value as DueWelcomeMode) : undefined;
}

export function dueWelcomeCell(
  input:
    | { kind: "due" | "uncertain"; dueAtMs: number; mode: DueWelcomeMode; locale: Locale }
    | {
        kind: "claimed";
        dueAtMs: number;
        mode: DueWelcomeMode;
        locale: Locale;
        claimedAtMs: number;
      }
    | { kind: "sent"; id: string },
): string {
  if (input.kind === "sent") {
    if (!isWelcomeProviderId(input.id)) throw new Error("invalid welcome provider id");
    return `${DUE_WELCOME_PREFIX}:sent:${input.id}`;
  }
  if (!Number.isSafeInteger(input.dueAtMs) || input.dueAtMs < 0 || !isLocale(input.locale)) {
    throw new Error("invalid due welcome");
  }
  const head = `${DUE_WELCOME_PREFIX}:${input.kind}:${input.dueAtMs}:${input.mode}:${input.locale}`;
  if (input.kind !== "claimed") return head;
  if (!Number.isSafeInteger(input.claimedAtMs) || input.claimedAtMs < 0) {
    throw new Error("invalid due welcome claim");
  }
  return `${head}:${input.claimedAtMs}`;
}

export function parseDueWelcome(cell: string | undefined | null): DueWelcome {
  const value = (cell ?? "").trim();
  if (!value) return { kind: "absent" };
  const prefix = `${DUE_WELCOME_PREFIX}:`;
  if (!value.startsWith(prefix)) return { kind: "other" };
  const rest = value.slice(prefix.length);
  if (rest === "skipped" || rest === "no-consent") return { kind: rest };
  if (rest === "failed" || rest === "held") return { kind: rest };
  const parts = rest.split(":");
  const head = parts[0];
  if (head === "sent") {
    const id = parts.slice(1).join(":");
    if (!isWelcomeProviderId(id)) return { kind: "unrecognised" };
    return { kind: "sent", id };
  }
  if (head !== "due" && head !== "claimed" && head !== "uncertain") return { kind: "unrecognised" };
  const dueAtMs = safeEpoch(parts[1]);
  const mode = asMode(parts[2]);
  if (dueAtMs === undefined || !mode) return { kind: "unrecognised" };
  if (head === "claimed") {
    const claimedAtMs = safeEpoch(parts[parts.length - 1]);
    const locale = parts.slice(3, -1).join(":");
    if (claimedAtMs === undefined || !isLocale(locale)) return { kind: "unrecognised" };
    return { kind: "claimed", dueAtMs, mode, locale, claimedAtMs };
  }
  const locale = parts.slice(3).join(":");
  if (!isLocale(locale)) return { kind: "unrecognised" };
  return { kind: head, dueAtMs, mode, locale };
}

/** A due cell that must not be replaced by a schedule-id write. */
export function dueWelcomeProtected(cell: string | undefined | null): boolean {
  const parsed = parseDueWelcome(cell);
  return parsed.kind !== "absent" && parsed.kind !== "other";
}

function openDue(parsed: DueWelcome): OpenDue | undefined {
  if (parsed.kind === "due" || parsed.kind === "uncertain" || parsed.kind === "claimed") return parsed;
  return undefined;
}

function sameOpen(left: OpenDue, right: OpenDue): boolean {
  return (
    left.kind === right.kind &&
    left.dueAtMs === right.dueAtMs &&
    left.mode === right.mode &&
    left.locale === right.locale &&
    (left.kind !== "claimed" || right.kind !== "claimed" || left.claimedAtMs === right.claimedAtMs)
  );
}

function qaAlias(email: string): boolean {
  return /^jay\+wdtest-[a-z0-9_-]+@diveroid\.com$/i.test(email.trim());
}

type Eligibility = "allow" | "skip" | "no-consent" | "defer";

function eligibility(record: LeadRecord, mailLocale: Locale): Eligibility {
  if (record.duplicate || record.suspect || qaAlias(record.email) || !record.refCode ||
      conversionBlocked(record.flags) || rowOptedOut(record) || explicitMarketingRefusal(record.emailMarketingConsent)) {
    return "skip";
  }
  if (!adSendAllowed(record.emailMarketingConsent, koreanAdConsentRequired(record, mailLocale)) &&
      marketingSendAllowed(record.emailMarketingConsent)) {
    return "no-consent";
  }
  if (record.status !== "verified" || !record.emailVerified || !marketingSendAllowed(record.emailMarketingConsent)) {
    return "defer";
  }
  return "allow";
}

async function guideBlocked(
  record: LeadRecord,
  store: LeadStore,
): Promise<"yes" | "no" | "unknown"> {
  if (!store.listByAddress) return "unknown";
  try {
    const key = optOutAddressKey(record.email);
    const rows = await store.listByAddress(canonicalEmail(record.email), record.email);
    const blocked = rows.some(
      (row) =>
        Boolean(row.email) &&
        optOutAddressKey(row.email) === key &&
        (rowOptedOut(row) || explicitMarketingRefusal(row.emailMarketingConsent)),
    );
    return blocked ? "yes" : "no";
  } catch {
    return "unknown";
  }
}

function guideReady(
  record: LeadRecord,
  env: Record<string, string | undefined>,
  locale: Locale,
): { publicOrigin: string; statusUrl: string; rulesUrl: string } | undefined {
  if (!record.refCode) return undefined;
  try {
    const publicOrigin = requirePublicOrigin(env as TokenEnvironment);
    const secret = referralSecret(env as TokenEnvironment);
    const unsubscribeUrl = buddyUnsubscribeUrl(publicOrigin, record.leadId, locale, env);
    buddyAdFooter({
      locale,
      signupCountry: record.signupCountry,
      unsubscribeUrl,
      env,
    });
    return {
      publicOrigin,
      statusUrl: statusUrl(publicOrigin, record.refCode, locale, secret),
      rulesUrl: rulesUrl(publicOrigin, locale),
    };
  } catch {
    return undefined;
  }
}

async function writeCell(store: LeadStore, pageId: string, value: string): Promise<boolean> {
  if (!store.recordWelcomeSchedule) return false;
  try {
    await store.recordWelcomeSchedule(pageId, value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Stops an open due welcome after a proven marketing refusal.
 * Does not call Resend and does not clear the welcome date.
 */
export async function skipOpenDueWelcome(store: LeadStore, pageId: string): Promise<void> {
  if (!store.reread || !store.recordWelcomeSchedule) return;
  try {
    const current = parseDueWelcome((await store.reread(pageId))?.welcomeSchedule);
    if (current.kind !== "due" && current.kind !== "claimed" && current.kind !== "uncertain") return;
    await store.recordWelcomeSchedule(pageId, current.kind === "due" ? DUE_WELCOME_SKIPPED : DUE_WELCOME_HELD);
  } catch {
    // The refusal is already stored. The open cell remains for a later tick.
  }
}

export async function runDueWelcomes(input: {
  store: LeadStore;
  mailer: VerificationMailer;
  env: Record<string, string | undefined>;
  now: () => Date;
  dryRun: boolean;
  maxRows?: number;
  budgetMs?: number;
  claimHoldMs?: number;
  resolveShareCode?: (refCode: string) => Promise<string | null>;
}): Promise<DueWelcomeSummary> {
  const summary: DueWelcomeSummary = {
    examined: 0,
    sent: 0,
    skipped: 0,
    deferred: 0,
    uncertain: 0,
    failed: 0,
    dryRun: input.dryRun,
  };
  if (!input.store.findDueWelcomes) return { ...summary, failed: 1 };
  const limit = Math.min(Math.max(input.maxRows ?? DUE_WELCOME_MAX_ROWS, 1), DUE_WELCOME_MAX_ROWS);
  const budgetMs = input.budgetMs ?? DUE_WELCOME_BUDGET_MS;
  const holdMs = input.claimHoldMs ?? DUE_WELCOME_CLAIM_HOLD_MS;
  const started = Date.now();
  let rows: LeadRecord[] = [];
  try {
    rows = await input.store.findDueWelcomes({ limit, dueOnOrBefore: input.now().toISOString() });
  } catch (error) {
    summary.failed += 1;
    console.error("[watchdive] due_welcome_failed", {
      error: error instanceof Error ? error.name : "unknown",
    });
    return summary;
  }
  for (const row of rows) {
    if (Date.now() - started > budgetMs) break;
    summary.examined += 1;
    try {
      await deliverOne(row, input, summary, holdMs);
    } catch (error) {
      summary.deferred += 1;
      console.error("[watchdive] due_welcome_failed", {
        error: error instanceof Error ? error.name : "unknown",
      });
    }
  }
  return summary;
}

async function deliverOne(
  row: LeadRecord,
  input: {
    store: LeadStore;
    mailer: VerificationMailer;
    env: Record<string, string | undefined>;
    now: () => Date;
    dryRun: boolean;
    resolveShareCode?: (refCode: string) => Promise<string | null>;
  },
  summary: DueWelcomeSummary,
  holdMs: number,
): Promise<void> {
  const selected = openDue(parseDueWelcome(row.welcomeSchedule));
  if (!selected) {
    summary.deferred += 1;
    return;
  }
  const nowMs = input.now().getTime();
  if (selected.dueAtMs > nowMs) {
    summary.deferred += 1;
    return;
  }
  if (selected.kind === "claimed" && nowMs - selected.claimedAtMs < holdMs) {
    summary.deferred += 1;
    return;
  }
  if (input.dryRun) return;

  const store = input.store;
  const fresh = await store.reread(row.pageId, { requireMarketingConsent: true });
  const current = openDue(parseDueWelcome(fresh?.welcomeSchedule));
  if (!fresh || !current || !sameOpen(current, selected)) {
    summary.deferred += 1;
    return;
  }
  if (current.kind !== "due" && nowMs - current.dueAtMs >= DUE_WELCOME_RETRY_WINDOW_MS) {
    await writeCell(store, fresh.pageId, DUE_WELCOME_HELD);
    summary.uncertain += 1;
    return;
  }
  const priorAttempt = current.kind !== "due";
  async function stop(decision: Exclude<Eligibility, "allow">) {
    if (decision === "defer") {
      summary.deferred += 1;
      return;
    }
    if (priorAttempt) {
      await writeCell(store, row.pageId, DUE_WELCOME_HELD);
      summary.uncertain += 1;
    } else if (
      await writeCell(
        store,
        row.pageId,
        decision === "no-consent" ? DUE_WELCOME_NO_CONSENT : DUE_WELCOME_SKIPPED,
      )
    ) summary.skipped += 1;
    else summary.deferred += 1;
  }
  const eligible = eligibility(fresh, current.locale);
  if (eligible !== "allow") return stop(eligible);

  let shareCode: string | null = null;
  if (current.mode === "guide" && input.resolveShareCode) {
    try { shareCode = await input.resolveShareCode(fresh.refCode); } catch { /* optional public code */ }
  }
  const ready = welcomeLinks(fresh, current, input.env);
  if (!ready) return stop("defer");

  const beforeClaim = await store.reread(fresh.pageId, { requireMarketingConsent: true });
  if (!beforeClaim || beforeClaim.welcomeSchedule !== fresh.welcomeSchedule) {
    summary.deferred += 1;
    return;
  }
  const beforeDecision = eligibility(beforeClaim, current.locale);
  if (beforeDecision !== "allow") return stop(beforeDecision);
  const claim = dueWelcomeCell({ ...current, kind: "claimed", claimedAtMs: nowMs });
  if (!(await writeCell(store, fresh.pageId, claim))) {
    summary.deferred += 1;
    return;
  }
  const siblingRefusal = current.mode === "guide" ? await guideBlocked(beforeClaim, store) : "no";
  // This read must follow all link construction, share-code and sibling lookups.
  const claimed = await store.reread(fresh.pageId, { requireMarketingConsent: true });
  if (!claimed || claimed.welcomeSchedule !== claim || claimed.leadId !== fresh.leadId ||
      claimed.email !== fresh.email || claimed.refCode !== fresh.refCode || claimed.signupCountry !== fresh.signupCountry) {
    summary.deferred += 1;
    return;
  }
  const finalDecision = eligibility(claimed, current.locale);
  if (finalDecision === "skip" || siblingRefusal === "yes") return stop("skip");
  if (finalDecision === "no-consent") return stop("no-consent");
  if (finalDecision === "defer" || siblingRefusal === "unknown") {
    await writeCell(store, fresh.pageId, fresh.welcomeSchedule!);
    return stop("defer");
  }
  if (priorAttempt && input.now().getTime() - current.dueAtMs >= DUE_WELCOME_RETRY_WINDOW_MS) {
    await writeCell(store, fresh.pageId, DUE_WELCOME_HELD);
    summary.uncertain += 1;
    return;
  }
  const scheduledAt = new Date(current.dueAtMs).toISOString();
  try {
    const accepted = await input.mailer.sendWelcome({
      to: claimed.email,
      refCode: claimed.refCode,
      leadId: claimed.leadId,
      publicOrigin: ready.publicOrigin,
      scheduledAt,
      locale: current.locale,
      deliverAt: "now",
      welcomeBody: current.mode,
      ...(current.mode === "guide"
        ? {
            statusUrl: ready.statusUrl,
            rulesUrl: ready.rulesUrl,
            ...(shareCode ? { shareCode } : {}),
            ...(claimed.signupCountry ? { signupCountry: claimed.signupCountry } : {}),
          }
        : {}),
    });
    const providerId = typeof accepted?.id === "string" ? accepted.id : "";
    if (!isWelcomeProviderId(providerId)) {
      await writeCell(
        store,
        fresh.pageId,
        dueWelcomeCell({
          kind: "uncertain",
          dueAtMs: current.dueAtMs,
          mode: current.mode,
          locale: current.locale,
        }),
      );
      summary.uncertain += 1;
      return;
    }
    if (
      await writeCell(store, fresh.pageId, dueWelcomeCell({ kind: "sent", id: providerId }))
    ) {
      summary.sent += 1;
    } else {
      summary.uncertain += 1;
    }
  } catch (error) {
    const { status } = classifyDeliveryFailure(error);
    if (status === 409) {
      // A conflicting request may already have been accepted for this lead.
      await writeCell(store, fresh.pageId, DUE_WELCOME_HELD);
      summary.uncertain += 1;
      return;
    }
    const terminal = status === 422;
    await writeCell(
      store,
      fresh.pageId,
      terminal
        ? DUE_WELCOME_FAILED
        : dueWelcomeCell({
            kind: "uncertain",
            dueAtMs: current.dueAtMs,
            mode: current.mode,
            locale: current.locale,
          }),
    );
    if (terminal) summary.failed += 1;
    else summary.uncertain += 1;
  }
}

function welcomeLinks(record: LeadRecord, due: OpenDue, env: Record<string, string | undefined>):
  { publicOrigin: string; statusUrl?: string; rulesUrl?: string } | undefined {
  if (due.mode === "guide") return guideReady(record, env, due.locale);
  try {
    return { publicOrigin: requirePublicOrigin(env as TokenEnvironment) };
  } catch {
    return undefined;
  }
}
