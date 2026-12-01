// Explicit email-marketing consent: parser, signed link, preview join input,
// confirmation, and the marketing audiences. No network and no customer row.
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";

import { selectAudience as selectLaunchAudience } from "../src/lib/launchMail/audience.ts";
import type { LaunchRow } from "../src/lib/launchMail/audience.ts";
import { createNotionLaunchStore } from "../src/lib/launchMail/notionLaunchStore.ts";
import { previewSignupResponse } from "../src/lib/prelaunchPreview/signupRequest.ts";
import { announceSkipReason, runAnnounce } from "../src/lib/referral/announce.ts";
import type { AnnounceRow } from "../src/lib/referral/announce.ts";
import type { ReferralNoticeMail, ReferralRow } from "../src/lib/referral/contract.ts";
import { runReferralNotices } from "../src/lib/referral/notices.ts";
import { REFERRAL_PROGRAM_ID } from "../src/lib/referral/program.ts";
import { selectAudience as selectReservationAudience } from "../src/lib/reservation-mail/audience.ts";
import type { ReservationRow } from "../src/lib/reservation-mail/audience.ts";
import { chooseReturnRecipient, returnRowDecision } from "../src/lib/reservation/returnEligibility.ts";
import type { ReturnAccount } from "../src/lib/reservation/returnEligibility.ts";
import {
  EMAIL_MARKETING_CONSENT_DECLINED,
  EMAIL_MARKETING_CONSENT_GRANTED,
  EMAIL_MARKETING_CONSENT_PENDING_DECLINED,
  EMAIL_MARKETING_CONSENT_PENDING_GRANTED,
  explicitMarketingRefusal,
  isEmailMarketingConsentWrite,
  marketingSendAllowed,
  parseEmailMarketingConsent,
} from "../src/lib/verification/emailMarketingConsent.ts";
import { DUE_WELCOME_SKIPPED, parseDueWelcome } from "../src/lib/verification/dueWelcome.ts";
import { reminderSkipReason, VERIFICATION_REMINDER_DELAY_MS } from "../src/lib/verification/reminder.ts";
import {
  completeSocialVerification,
  confirmVerificationService,
  requestVerificationService,
} from "../src/lib/verification/service.ts";
import { createNotionLeadStore, NotionRequestError, type NotionRequest } from "../src/lib/verification/notionLead.ts";
import { FIELD_SIGNUP_LOCALE, type LeadRecord } from "../src/lib/verification/contracts.ts";
import {
  createVerificationToken,
  isVerificationTokenShape,
  parseVerificationToken,
  verificationTokenLocale,
} from "../src/lib/verification/token.ts";
import { verificationTokenFromFragment } from "../src/lib/verification/tokenShape.ts";
import { canonicalEmail } from "../src/lib/api/abuse.ts";
import type { Locale } from "../src/lib/i18n/locale.ts";
import {
  FakeLeadStore,
  FakeMailer,
  leadIdFactory,
  TEST_ENV,
  TEST_ORIGIN,
  TEST_SECRET,
} from "./helpers/fakes.ts";

const NOW = Date.parse("2026-08-01T00:00:00.000Z");
const LEAD = "aaaaaaaa-bbbb-4ccc-8ddd-0000000000aa";
const LEAD_2 = "aaaaaaaa-bbbb-4ccc-8ddd-0000000000bb";
const LEAD_3 = "aaaaaaaa-bbbb-4ccc-8ddd-0000000000cc";
const EMAIL = "diver@example.com";

test("the consent cell parser allows only the four versioned values", () => {
  assert.equal(parseEmailMarketingConsent(undefined), "absent");
  assert.equal(parseEmailMarketingConsent("  "), "absent");
  assert.equal(parseEmailMarketingConsent(`  ${EMAIL_MARKETING_CONSENT_GRANTED} `), "granted");
  assert.equal(parseEmailMarketingConsent(EMAIL_MARKETING_CONSENT_DECLINED), "declined");
  assert.equal(parseEmailMarketingConsent(EMAIL_MARKETING_CONSENT_PENDING_GRANTED), "pending-granted");
  assert.equal(parseEmailMarketingConsent(EMAIL_MARKETING_CONSENT_PENDING_DECLINED), "pending-declined");
  assert.equal(parseEmailMarketingConsent("yes"), "unrecognised");
  assert.equal(explicitMarketingRefusal(""), false);
  assert.equal(explicitMarketingRefusal(EMAIL_MARKETING_CONSENT_GRANTED), false);
  assert.equal(explicitMarketingRefusal(EMAIL_MARKETING_CONSENT_PENDING_GRANTED), false);
  assert.equal(explicitMarketingRefusal(EMAIL_MARKETING_CONSENT_DECLINED), true);
  assert.equal(explicitMarketingRefusal(EMAIL_MARKETING_CONSENT_PENDING_DECLINED), true);
  assert.equal(explicitMarketingRefusal("granted"), true);
  assert.equal(marketingSendAllowed(undefined), true);
  assert.equal(marketingSendAllowed(EMAIL_MARKETING_CONSENT_GRANTED), true);
  assert.equal(marketingSendAllowed(EMAIL_MARKETING_CONSENT_PENDING_GRANTED), false);
  assert.equal(marketingSendAllowed(EMAIL_MARKETING_CONSENT_DECLINED), false);
  assert.equal(isEmailMarketingConsentWrite(""), true);
  assert.equal(isEmailMarketingConsentWrite(EMAIL_MARKETING_CONSENT_GRANTED), true);
  assert.equal(isEmailMarketingConsentWrite("granted"), false);
});

test("v2 links stay byte-identical and v3 carries the marketing bit and locale", () => {
  const expiresAt = NOW + 60_000;
  const v2 = createVerificationToken(LEAD, expiresAt, true, TEST_SECRET, "ko");
  const v2Again = createVerificationToken(LEAD, expiresAt, true, TEST_SECRET, "ko", undefined);
  assert.equal(v2, v2Again);
  assert.equal(v2.startsWith("v2."), true);
  const parsedV2 = parseVerificationToken(v2, TEST_SECRET, NOW);
  assert.equal(parsedV2?.locale, "ko");
  assert.equal(parsedV2?.measurementConsent, true);
  assert.equal(parsedV2 !== undefined && "emailMarketingConsent" in parsedV2, false);
  assert.equal(verificationTokenLocale(v2), "ko");

  for (const choice of [true, false]) {
    const token = createVerificationToken(LEAD, expiresAt, false, TEST_SECRET, "zh-CN", choice);
    assert.equal(token.startsWith("v3."), true);
    assert.equal(token.split(".").length, 7);
    assert.equal(verificationTokenLocale(token), "zh-CN");
    const parsed = parseVerificationToken(token, TEST_SECRET, NOW);
    assert.equal(parsed?.emailMarketingConsent, choice);
    assert.equal(parsed?.locale, "zh-CN");
    assert.equal(parsed?.measurementConsent, false);
    assert.equal(verificationTokenFromFragment(`#noise${token}`), token);
  }

  const declined = createVerificationToken(LEAD, expiresAt, true, TEST_SECRET, "ko", false);
  const broken = declined.split(".");
  broken[5] = "2";
  assert.equal(isVerificationTokenShape(broken.join(".")), false);
  broken[5] = "1";
  assert.equal(parseVerificationToken(broken.join("."), TEST_SECRET, NOW), undefined);

  const expiresAtSeconds = Math.floor(expiresAt / 1000);
  const legacyPayload = `${LEAD}.${expiresAtSeconds}.0`;
  const legacyMac = createHmac("sha256", TEST_SECRET)
    .update(`verify:v1:${legacyPayload}`)
    .digest("base64url");
  const legacy = `${legacyPayload}.${legacyMac}`;
  const parsedLegacy = parseVerificationToken(legacy, TEST_SECRET, NOW);
  assert.equal(parsedLegacy?.locale, "en");
  assert.equal(parsedLegacy !== undefined && "emailMarketingConsent" in parsedLegacy, false);
  assert.equal(verificationTokenLocale(legacy), "en");
});

test("preview signup defaults a missing marketing choice to false and passes an explicit boolean", async () => {
  const origin = "https://watchdive.diveroid.com";
  const call = async (body: Record<string, unknown>) => {
    let seen: boolean | undefined;
    const response = await previewSignupResponse(
      new Request(`${origin}/api/prelaunch-preview/signup`, {
        method: "POST",
        headers: {
          origin,
          "content-type": "application/json",
          referer: `${origin}/prelaunch-preview`,
          "sec-fetch-site": "same-origin",
        },
        body: JSON.stringify({ email: "Person@Example.com", placement: "hero", ...body }),
      }),
      async (input) => {
        seen = input.emailMarketingConsent;
        assert.equal(input.locale === "en" || input.locale === "fr" || input.locale === "it" || input.locale === "es", true);
        return { status: "pending", message: "If this address can receive email, a confirmation link is on its way. Open it to confirm.", handle: "a".repeat(20) };
      },
    );
    assert.equal(response.status, 200);
    return seen;
  };
  assert.equal(await call({}), false);
  assert.equal(await call({ emailMarketingConsent: true }), true);
  assert.equal(await call({ emailMarketingConsent: false }), false);

  const rejected = await previewSignupResponse(
    new Request(`${origin}/api/prelaunch-preview/signup`, {
      method: "POST",
      headers: {
        origin,
        "content-type": "application/json",
        referer: `${origin}/prelaunch-preview`,
        "sec-fetch-site": "same-origin",
      },
      body: JSON.stringify({
        email: "person@example.com",
        placement: "hero",
        emailMarketingConsent: "true",
      }),
    }),
    async () => {
      throw new Error("a string must not reach the join");
    },
  );
  assert.equal(rejected.status, 400);
});

function serviceHarness() {
  const store = new FakeLeadStore();
  const mailer = new FakeMailer();
  let clock = new Date("2026-08-01T00:00:00.000Z");
  const leadId = leadIdFactory();
  const deps = (env: Record<string, string | undefined> = TEST_ENV) => ({
    store,
    mailer,
    env,
    now: () => clock,
    leadId,
    refCode: () => "abcd1234",
    sleep: async () => {},
    dispatchVerifiedLead: async () => {},
  });
  return {
    store,
    mailer,
    deps,
    advance(ms: number) {
      clock = new Date(clock.getTime() + ms);
    },
  };
}

function submit(choice?: boolean, locale?: Locale) {
  return {
    email: EMAIL,
    canonical: canonicalEmail(EMAIL),
    source: "hero" as const,
    flags: [] as string[],
    suspect: false,
    measurementConsent: false,
    networkSendBlocked: false,
    ...(typeof choice === "boolean" ? { emailMarketingConsent: choice } : {}),
    ...(locale ? { locale } : {}),
  };
}

function seedVerified(store: FakeLeadStore, extra: Partial<LeadRecord> = {}) {
  store.seed({
    email: EMAIL,
    canonical: canonicalEmail(EMAIL),
    status: "verified",
    emailVerified: true,
    leadId: LEAD,
    expiresAt: "2026-08-02T00:00:00.000Z",
    sends: 0,
    sentAt: "2026-07-01T00:00:00.000Z",
    welcomeAt: "2026-07-02T00:00:00.000Z",
    refCode: "abcd1234",
    verifiedAt: "2026-07-01T01:00:00.000Z",
    ...extra,
  });
}

async function confirmLink(mailer: FakeMailer, store: FakeLeadStore, deps: ReturnType<typeof serviceHarness>["deps"]) {
  const token = mailer.sent.at(-1)?.token ?? "";
  const result = await confirmVerificationService(token, deps());
  return { token, result, row: [...store.rows.values()][0] };
}

test("an omitted marketing field keeps the historic welcome and writes no cell", async () => {
  const harness = serviceHarness();
  const pending = await requestVerificationService(submit(), harness.deps());
  assert.equal(pending.status, "pending");
  assert.equal(harness.mailer.sent.length, 1);
  assert.equal(harness.mailer.sent[0]?.token.startsWith("v2."), true);
  assert.equal(harness.store.createPendingInputs[0]?.emailMarketingConsent, undefined);
  const { result, row } = await confirmLink(harness.mailer, harness.store, harness.deps);
  assert.equal(result.status, "verified");
  assert.equal(harness.mailer.welcomes.length, 0);
  assert.equal(parseDueWelcome(row?.welcomeSchedule).kind, "due");
  assert.equal(row?.emailMarketingConsent, undefined);
});

test("an explicit refusal is mailed a verification link and no welcome", async () => {
  const harness = serviceHarness();
  await requestVerificationService(submit(false), harness.deps());
  assert.equal(harness.mailer.sent.length, 1);
  assert.equal(harness.mailer.sent[0]?.token.startsWith("v3."), true);
  assert.equal(
    parseVerificationToken(harness.mailer.sent[0]!.token, TEST_SECRET, Date.parse("2026-08-01T00:00:00.000Z"))
      ?.emailMarketingConsent,
    false,
  );
  const { result, row } = await confirmLink(harness.mailer, harness.store, harness.deps);
  assert.equal(result.status, "verified");
  assert.equal(harness.mailer.welcomes.length, 0);
  assert.equal(row?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);
});

test("an explicit grant is stored and welcomed once", async () => {
  const harness = serviceHarness();
  await requestVerificationService(submit(true), harness.deps());
  const first = await confirmLink(harness.mailer, harness.store, harness.deps);
  assert.equal(first.result.status, "verified");
  assert.equal(first.row?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
  assert.equal(harness.mailer.welcomes.length, 0);
  assert.equal(parseDueWelcome(first.row?.welcomeSchedule).kind, "due");
  const second = await confirmVerificationService(first.token, harness.deps());
  assert.equal(second.status, "already_verified");
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
  assert.equal(harness.mailer.welcomes.length, 0);
  assert.equal(
    [...harness.store.rows.values()].filter((row) => parseDueWelcome(row.welcomeSchedule).kind === "due").length,
    1,
  );
});

test("a verified owner's omitted or granted resend does not change the durable choice", async () => {
  const harness = serviceHarness();
  await requestVerificationService(submit(true), harness.deps());
  await confirmLink(harness.mailer, harness.store, harness.deps);
  harness.advance(61_000);
  await requestVerificationService(submit(), harness.deps());
  assert.equal(harness.mailer.sent.at(-1)?.token.startsWith("v2."), true);
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
  const omitted = await confirmVerificationService(harness.mailer.sent.at(-1)!.token, harness.deps());
  assert.equal(omitted.status, "already_verified");
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
  harness.advance(61_000);
  await requestVerificationService(submit(true), harness.deps());
  assert.equal(harness.mailer.sent.at(-1)?.token.startsWith("v2."), true);
  const grantedAgain = await confirmVerificationService(harness.mailer.sent.at(-1)!.token, harness.deps());
  assert.equal(grantedAgain.status, "already_verified");
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
});

test("a verified owner opts out only after confirming the new declined link", async () => {
  const harness = serviceHarness();
  await requestVerificationService(submit(true), harness.deps());
  const original = harness.mailer.sent[0]!.token;
  await confirmLink(harness.mailer, harness.store, harness.deps);
  harness.advance(61_000);
  await requestVerificationService(submit(false), harness.deps());
  const optOut = harness.mailer.sent.at(-1)!.token;
  assert.equal(optOut.startsWith("v3."), true);
  assert.equal(
    parseVerificationToken(optOut, TEST_SECRET, Date.parse("2026-08-01T00:02:00.000Z"))?.emailMarketingConsent,
    false,
  );
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
  const stale = await confirmVerificationService(original, harness.deps());
  assert.equal(stale.status, "already_verified");
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
  const confirmed = await confirmVerificationService(optOut, harness.deps());
  assert.equal(confirmed.status, "already_verified");
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);
  assert.equal(harness.mailer.welcomes.length, 0);
  assert.equal([...harness.store.rows.values()][0]?.welcomeSchedule, DUE_WELCOME_SKIPPED);
  const replay = await confirmVerificationService(original, harness.deps());
  assert.equal(replay.status, "already_verified");
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);
});

test("a verified legacy address opts in from the latest explicit link and a stored decline stays", async () => {
  const harness = serviceHarness();
  seedVerified(harness.store);
  const seenAt = Date.parse("2026-08-01T00:10:00.000Z");
  await requestVerificationService(submit(), harness.deps());
  const generic = harness.mailer.sent.at(-1)!.token;
  assert.equal(generic.startsWith("v2."), true);
  assert.equal((await confirmVerificationService(generic, harness.deps())).status, "already_verified");
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, undefined);
  assert.equal(harness.store.reconfirmations.length, 1);

  harness.advance(61_000);
  await requestVerificationService(submit(true, "fr"), harness.deps());
  const grant = harness.mailer.sent.at(-1)!.token;
  assert.equal(grant.startsWith("v3."), true);
  assert.equal(parseVerificationToken(grant, TEST_SECRET, seenAt)?.locale, "fr");
  assert.equal(parseVerificationToken(grant, TEST_SECRET, seenAt)?.emailMarketingConsent, true);
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, undefined);
  assert.equal([...harness.store.rows.values()][0]?.leadId, LEAD);
  const granted = await confirmVerificationService(grant, harness.deps());
  assert.equal(granted.status, "already_verified");
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
  assert.equal(harness.mailer.welcomes.length, 0);

  harness.advance(61_000);
  await requestVerificationService(submit(false, "it"), harness.deps());
  const decline = harness.mailer.sent.at(-1)!.token;
  assert.equal(decline.startsWith("v3."), true);
  assert.equal(parseVerificationToken(decline, TEST_SECRET, seenAt)?.locale, "it");
  assert.equal(parseVerificationToken(decline, TEST_SECRET, seenAt)?.emailMarketingConsent, false);
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
  const staleGrant = await confirmVerificationService(grant, harness.deps());
  assert.equal(staleGrant.status, "already_verified");
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
  const declined = await confirmVerificationService(decline, harness.deps());
  assert.equal(declined.status, "already_verified");
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);

  harness.advance(61_000);
  await requestVerificationService(submit(true, "es"), harness.deps());
  const spanish = harness.mailer.sent.at(-1)!.token;
  assert.equal(spanish.startsWith("v2."), true);
  assert.equal(parseVerificationToken(spanish, TEST_SECRET, seenAt)?.locale, "es");
  assert.equal(parseVerificationToken(spanish, TEST_SECRET, seenAt)?.emailMarketingConsent, undefined);
  const repeat = await confirmVerificationService(spanish, harness.deps());
  assert.equal(repeat.status, "already_verified");
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);
  const replayGrant = await confirmVerificationService(grant, harness.deps());
  assert.equal(replayGrant.status, "already_verified");
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);

  harness.advance(61_000);
  await requestVerificationService(submit(), harness.deps());
  const reconfirm = harness.mailer.sent.at(-1)!.token;
  assert.equal(reconfirm.startsWith("v2."), true);
  assert.equal((await confirmVerificationService(reconfirm, harness.deps())).status, "already_verified");
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);
  assert.equal(harness.mailer.welcomes.length, 0);
});

test("a verified visitor's current signed choice survives Notion rounding the date to minutes", async () => {
  const harness = serviceHarness();
  seedVerified(harness.store, { emailMarketingConsent: EMAIL_MARKETING_CONSENT_GRANTED });
  harness.advance(57_000);
  await requestVerificationService(submit(false, "it"), harness.deps());
  const link = harness.mailer.sent.at(-1)!.token;
  const row = [...harness.store.rows.values()][0]!;
  assert.match(row.verificationChoiceDigest ?? "", /^[0-9a-f]{64}$/);
  const rounded = Math.floor(Date.parse(row.expiresAt!) / 60_000) * 60_000;
  assert.notEqual(rounded, Date.parse(row.expiresAt!));
  harness.store.rows.set(row.pageId, { ...row, expiresAt: new Date(rounded).toISOString() });
  assert.equal((await confirmVerificationService(link, harness.deps())).status, "already_verified");
  assert.equal(harness.store.rows.get(row.pageId)?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);
});

test("a pending language change follows the active attempt and preserves the first-touch language", async () => {
  const harness = serviceHarness();
  await requestVerificationService(submit(false, "en"), harness.deps());
  harness.advance(70_000);
  await requestVerificationService(submit(false, "it"), harness.deps());
  const row = [...harness.store.rows.values()][0]!;
  assert.equal(row.signupLocale, "en");
  assert.equal(row.verificationAttemptLocale, "it");
  assert.equal(harness.mailer.sent.at(-1)?.locale, "it");
});

test("an older grant link does not land after a newer decline is issued", async () => {
  const harness = serviceHarness();
  seedVerified(harness.store);
  const seenAt = Date.parse("2026-08-01T00:10:00.000Z");
  await requestVerificationService(submit(true, "fr"), harness.deps());
  const grant = harness.mailer.sent.at(-1)!.token;
  harness.advance(61_000);
  await requestVerificationService(submit(false, "it"), harness.deps());
  const decline = harness.mailer.sent.at(-1)!.token;
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, undefined);
  assert.equal((await confirmVerificationService(grant, harness.deps())).status, "already_verified");
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, undefined);
  assert.equal(parseVerificationToken(decline, TEST_SECRET, seenAt)?.emailMarketingConsent, false);
  const stored = await confirmVerificationService(decline, harness.deps());
  assert.equal(stored.status, "already_verified");
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);
});

test("a verified opt-in does not lift an unsubscribe and fails closed when the write misses", async () => {
  const optedOut = serviceHarness();
  seedVerified(optedOut.store, { launchMail: "unsubscribed 2026-07-01" });
  await requestVerificationService(submit(true, "fr"), optedOut.deps());
  assert.equal(optedOut.mailer.sent.at(-1)?.token.startsWith("v2."), true);
  const row = [...optedOut.store.rows.values()][0]!;
  const crafted = createVerificationToken(
    LEAD,
    Date.parse(row.expiresAt!),
    false,
    TEST_SECRET,
    "fr",
    true,
  );
  assert.equal((await confirmVerificationService(crafted, optedOut.deps())).status, "already_verified");
  assert.equal([...optedOut.store.rows.values()][0]?.emailMarketingConsent, undefined);

  const suppressed = serviceHarness();
  seedVerified(suppressed.store, { status: "suppressed", emailVerified: true });
  await requestVerificationService(submit(true), suppressed.deps());
  assert.equal(suppressed.mailer.sent.at(-1)?.token.startsWith("v2."), true);
  assert.equal([...suppressed.store.rows.values()][0]?.emailMarketingConsent, undefined);

  const missed = serviceHarness();
  seedVerified(missed.store);
  await requestVerificationService(submit(true), missed.deps());
  missed.store.recordEmailMarketingConsent = async () => {
    throw new Error("notion down");
  };
  await assert.rejects(() => confirmLink(missed.mailer, missed.store, missed.deps));
  assert.equal([...missed.store.rows.values()][0]?.emailMarketingConsent, undefined);
  assert.equal([...missed.store.rows.values()][0]?.emailVerified, true);
  assert.equal(missed.mailer.welcomes.length, 0);
});

test("a verified uncommitted grant commits from the latest explicit link", async () => {
  const harness = serviceHarness();
  seedVerified(harness.store, { emailMarketingConsent: EMAIL_MARKETING_CONSENT_PENDING_GRANTED });
  await requestVerificationService(submit(), harness.deps());
  assert.equal(harness.mailer.sent.at(-1)?.token.startsWith("v2."), true);
  assert.equal((await confirmVerificationService(harness.mailer.sent.at(-1)!.token, harness.deps())).status, "already_verified");
  assert.equal(
    [...harness.store.rows.values()][0]?.emailMarketingConsent,
    EMAIL_MARKETING_CONSENT_PENDING_GRANTED,
  );
  harness.advance(61_000);
  await requestVerificationService(submit(true), harness.deps());
  assert.equal(harness.mailer.sent.at(-1)?.token.startsWith("v3."), true);
  const committed = await confirmLink(harness.mailer, harness.store, harness.deps);
  assert.equal(committed.result.status, "already_verified");
  assert.equal(committed.row?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
  assert.equal(harness.mailer.welcomes.length, 0);
});

test("an omitted retry keeps a pending refusal and does not restore a welcome", async () => {
  const pending = serviceHarness();
  await requestVerificationService(submit(false), pending.deps());
  pending.advance(61_000);
  await requestVerificationService(submit(), pending.deps());
  assert.equal(
    [...pending.store.rows.values()][0]?.emailMarketingConsent,
    EMAIL_MARKETING_CONSENT_PENDING_DECLINED,
  );
  assert.equal(pending.mailer.sent.at(-1)?.token.startsWith("v3."), true);
  assert.equal(
    parseVerificationToken(pending.mailer.sent.at(-1)!.token, TEST_SECRET, Date.parse("2026-08-01T00:02:00.000Z"))
      ?.emailMarketingConsent,
    false,
  );
  const kept = await confirmLink(pending.mailer, pending.store, pending.deps);
  assert.equal(kept.result.status, "verified");
  assert.equal(pending.mailer.welcomes.length, 0);
  assert.equal(kept.row?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);

  const durable = serviceHarness();
  durable.store.seed({
    email: EMAIL,
    canonical: canonicalEmail(EMAIL),
    status: "pending",
    leadId: LEAD,
    expiresAt: "2026-08-02T00:00:00.000Z",
    sends: 1,
    sentAt: "2026-07-01T00:00:00.000Z",
    refCode: "abcd1234",
    emailMarketingConsent: EMAIL_MARKETING_CONSENT_DECLINED,
  });
  await requestVerificationService(submit(true), durable.deps());
  assert.equal([...durable.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);
  const durableConfirm = await confirmLink(durable.mailer, durable.store, durable.deps);
  assert.equal(durableConfirm.result.status, "verified");
  assert.equal(durableConfirm.row?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);
  assert.equal(durable.mailer.welcomes.length, 0);
});

test("a later attempt replaces a pending choice and the old link cannot confirm", async () => {
  const harness = serviceHarness();
  await requestVerificationService(submit(false), harness.deps());
  const oldToken = harness.mailer.sent[0]!.token;
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_PENDING_DECLINED);
  harness.advance(61_000);
  await requestVerificationService(submit(true), harness.deps());
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_PENDING_GRANTED);
  assert.equal((await confirmVerificationService(oldToken, harness.deps())).status, "invalid");
  const { result, row } = await confirmLink(harness.mailer, harness.store, harness.deps);
  assert.equal(result.status, "verified");
  assert.equal(row?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
  assert.equal(harness.mailer.welcomes.length, 0);
  assert.equal(parseDueWelcome(row?.welcomeSchedule).kind, "due");
});

test("a reminder-shaped v2 link promotes a pending refusal and does not welcome", async () => {
  const harness = serviceHarness();
  const leadId = LEAD;
  harness.store.seed({
    email: EMAIL,
    canonical: canonicalEmail(EMAIL),
    status: "pending",
    leadId,
    expiresAt: "2026-08-02T00:00:00.000Z",
    sends: 1,
    sentAt: "2026-08-01T00:00:00.000Z",
    refCode: "abcd1234",
    emailMarketingConsent: EMAIL_MARKETING_CONSENT_PENDING_DECLINED,
  });
  const token = createVerificationToken(leadId, Date.parse("2026-08-02T00:00:00.000Z"), false, TEST_SECRET, "ko");
  assert.equal(token.startsWith("v2."), true);
  const result = await confirmVerificationService(token, harness.deps());
  assert.equal(result.status, "verified");
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);
  assert.equal(harness.mailer.welcomes.length, 0);
});

test("a honeypot replay does not replace a pending choice", async () => {
  const harness = serviceHarness();
  await requestVerificationService(submit(true), harness.deps());
  harness.advance(61_000);
  await requestVerificationService(
    { ...submit(false), flags: ["honeypot"], suspect: true },
    harness.deps(),
  );
  assert.equal(harness.mailer.sent.length, 1);
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_PENDING_GRANTED);
});

test("a refusal that cannot be stored is not confirmed", async () => {
  const harness = serviceHarness();
  harness.store.recordEmailMarketingConsent = async () => {
    throw new Error("notion down");
  };
  await requestVerificationService(submit(false), harness.deps());
  await assert.rejects(() => confirmLink(harness.mailer, harness.store, harness.deps));
  const row = [...harness.store.rows.values()][0];
  assert.equal(row?.emailVerified, false);
  assert.equal(row?.status, "pending");
  assert.equal(harness.mailer.welcomes.length, 0);
  assert.equal(row?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_PENDING_DECLINED);
});

test("an explicit retry does not mail or rotate the link when the consent write fails", async () => {
  const harness = serviceHarness();
  await requestVerificationService(submit(false), harness.deps());
  const original = harness.mailer.sent[0]!.token;
  const leadId = [...harness.store.rows.values()][0]?.leadId;
  harness.advance(61_000);
  harness.store.recordEmailMarketingConsent = async () => {
    throw new Error("notion down");
  };
  await assert.rejects(() => requestVerificationService(submit(true), harness.deps()));
  assert.equal(harness.mailer.sent.length, 1);
  const row = [...harness.store.rows.values()][0];
  assert.equal(row?.leadId, leadId);
  assert.equal(row?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_PENDING_DECLINED);
  assert.equal(row?.emailVerified, false);
  harness.store.recordEmailMarketingConsent = async (pageId: string, value: string) => {
    const current = harness.store.rows.get(pageId);
    if (current) harness.store.rows.set(pageId, { ...current, emailMarketingConsent: value });
  };
  const stillValid = await confirmVerificationService(original, harness.deps());
  assert.equal(stillValid.status, "verified");
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);
});

test("an older link does not commit a pending grant", async () => {
  const harness = serviceHarness();
  harness.store.seed({
    email: EMAIL,
    canonical: canonicalEmail(EMAIL),
    status: "pending",
    leadId: LEAD,
    expiresAt: "2026-08-02T00:00:00.000Z",
    sends: 1,
    sentAt: "2026-08-01T00:00:00.000Z",
    refCode: "abcd1234",
    emailMarketingConsent: EMAIL_MARKETING_CONSENT_PENDING_GRANTED,
  });
  const older = createVerificationToken(LEAD, Date.parse("2026-08-02T00:00:00.000Z"), false, TEST_SECRET, "en");
  const result = await confirmVerificationService(older, harness.deps());
  assert.equal(result.status, "verified");
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_PENDING_GRANTED);
  assert.equal(harness.mailer.welcomes.length, 0);
  const grant = createVerificationToken(
    LEAD,
    Date.parse("2026-08-02T00:00:00.000Z"),
    false,
    TEST_SECRET,
    "en",
    true,
  );
  const committed = await confirmVerificationService(grant, harness.deps());
  assert.equal(committed.status, "already_verified");
  assert.equal([...harness.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
  assert.equal(harness.mailer.welcomes.length, 0);
  assert.equal(parseDueWelcome([...harness.store.rows.values()][0]?.welcomeSchedule).kind, "due");
});

test("with Buddy Invite off, a sibling refusal does not consult other rows", async () => {
  const harness = serviceHarness();
  await requestVerificationService(submit(true), harness.deps());
  const own = [...harness.store.rows.values()][0]!;
  harness.store.rows.set("sib", {
    ...own,
    pageId: "sib",
    leadId: LEAD_2,
    emailMarketingConsent: EMAIL_MARKETING_CONSENT_DECLINED,
  });
  const { result, row } = await confirmLink(harness.mailer, harness.store, harness.deps);
  assert.equal(result.status, "verified");
  assert.equal(harness.mailer.welcomes.length, 0);
  assert.equal(parseDueWelcome(row?.welcomeSchedule).kind, "due");
  assert.equal(harness.store.listByAddressCalls, 0);
});

test("with Buddy Invite on, a sibling refusal holds the guide", async () => {
  const harness = serviceHarness();
  const env = { ...TEST_ENV, WATCHDIVE_REFERRAL_PROGRAM_ENABLED: "1" };
  await requestVerificationService(submit(true), harness.deps(env));
  const own = [...harness.store.rows.values()][0]!;
  harness.store.rows.set("sib", {
    ...own,
    pageId: "sib",
    leadId: LEAD_2,
    emailMarketingConsent: EMAIL_MARKETING_CONSENT_DECLINED,
  });
  const token = harness.mailer.sent[0]!.token;
  const result = await confirmVerificationService(token, harness.deps(env));
  assert.equal(result.status, "verified");
  assert.equal(harness.mailer.welcomes.length, 0);
  assert.equal(harness.store.listByAddressCalls, 1);
});

function launchRow(pageId: string, leadId: string, overrides: Partial<LaunchRow> = {}): LaunchRow {
  return {
    pageId,
    email: EMAIL,
    leadId,
    status: "verified",
    emailVerified: true,
    suspect: false,
    ...overrides,
  };
}

test("launch mail skips a refusal and an unverified refusal holds the inbox", () => {
  const open = selectLaunchAudience(
    [launchRow("a", LEAD), launchRow("b", LEAD_2, { email: "other@example.com", emailMarketingConsent: EMAIL_MARKETING_CONSENT_GRANTED })],
    "t-0",
  );
  assert.equal(open.recipients.length, 2);

  const declined = selectLaunchAudience(
    [launchRow("a", LEAD, { emailMarketingConsent: EMAIL_MARKETING_CONSENT_DECLINED })],
    "t-0",
  );
  assert.equal(declined.recipients.length, 0);
  assert.equal(declined.skipped.marketing_declined, 1);

  const unreadable = selectLaunchAudience(
    [launchRow("a", LEAD, { emailMarketingConsent: "yes please" })],
    "t-0",
  );
  assert.equal(unreadable.skipped.marketing_declined, 1);

  const poisoned = selectLaunchAudience(
    [
      launchRow("pending", LEAD, {
        status: "pending",
        emailVerified: false,
        emailMarketingConsent: EMAIL_MARKETING_CONSENT_PENDING_DECLINED,
      }),
      launchRow("verified", LEAD_2),
    ],
    "t-0",
  );
  assert.equal(poisoned.recipients.length, 0);
  assert.equal(poisoned.skipped.not_verified, 1);
  assert.equal(poisoned.skipped.duplicate_address, 1);

  const uncommitted = selectLaunchAudience(
    [
      launchRow("pending-grant", LEAD, { emailMarketingConsent: EMAIL_MARKETING_CONSENT_PENDING_GRANTED }),
      launchRow("sibling", LEAD_2, { email: "other@example.com" }),
    ],
    "t-0",
  );
  assert.equal(uncommitted.recipients.length, 1);
  assert.equal(uncommitted.recipients[0]?.row.pageId, "sibling");
  assert.equal(uncommitted.skipped.marketing_uncommitted, 1);
});

function reservationRow(pageId: string, leadId: string, overrides: Partial<ReservationRow> = {}): ReservationRow {
  return {
    pageId,
    email: EMAIL,
    leadId,
    status: "verified",
    emailVerified: true,
    suspect: false,
    verifiedAt: "2026-08-01T00:00:00.000Z",
    ...overrides,
  };
}

test("reservation invites treat a refusal as address poison under unsubscribe", () => {
  const open = selectReservationAudience([reservationRow("a", LEAD)]);
  assert.equal(open.recipients.length, 1);

  const held = selectReservationAudience([
    reservationRow("pending", LEAD, {
      status: "pending",
      emailVerified: false,
      emailMarketingConsent: EMAIL_MARKETING_CONSENT_DECLINED,
    }),
    reservationRow("verified", LEAD_2),
  ]);
  assert.equal(held.recipients.length, 0);
  assert.equal(held.skipped.not_verified, 1);
  assert.equal(held.skipped.marketing_declined_address, 1);

  const ranked = selectReservationAudience([
    reservationRow("u", LEAD, { status: "unsubscribed", emailVerified: false }),
    reservationRow("d", LEAD_2, { emailMarketingConsent: EMAIL_MARKETING_CONSENT_DECLINED }),
    reservationRow("h", LEAD_3),
  ]);
  assert.equal(ranked.recipients.length, 0);
  assert.equal(ranked.skipped.unsubscribed, 1);
  assert.equal(ranked.skipped.marketing_declined, 1);
  assert.equal(ranked.skipped.unsubscribed_address, 1);
  assert.equal(ranked.skipped.marketing_declined_address, undefined);

  const uncommitted = selectReservationAudience([
    reservationRow("grant", LEAD, { emailMarketingConsent: EMAIL_MARKETING_CONSENT_PENDING_GRANTED }),
    reservationRow("sibling", LEAD_2, { email: "other@example.com" }),
  ]);
  assert.equal(uncommitted.recipients.length, 1);
  assert.equal(uncommitted.recipients[0]?.row.pageId, "sibling");
  assert.equal(uncommitted.skipped.marketing_uncommitted, 1);
});

function returnAccount(overrides: Partial<ReturnAccount> = {}): ReturnAccount {
  return {
    leadId: LEAD,
    email: EMAIL,
    status: "verified",
    emailVerified: true,
    suspect: false,
    duplicate: false,
    flags: [],
    payment: "absent",
    mirrorStatus: null,
    refundedCents: null,
    refundPendingCents: null,
    dispute: null,
    ...overrides,
  };
}

test("a requested reservation link still sends after a marketing refusal", () => {
  assert.equal(returnRowDecision(returnAccount()), "send");
  assert.equal(
    returnRowDecision(returnAccount({ emailMarketingConsent: EMAIL_MARKETING_CONSENT_DECLINED })),
    "send",
  );
  assert.equal(
    returnRowDecision(returnAccount({ emailMarketingConsent: EMAIL_MARKETING_CONSENT_PENDING_GRANTED })),
    "send",
  );
  assert.equal(
    returnRowDecision(returnAccount({ status: "unsubscribed", emailMarketingConsent: EMAIL_MARKETING_CONSENT_DECLINED })),
    "poison",
  );
  assert.equal(
    returnRowDecision(returnAccount({ status: "pending", emailVerified: false, emailMarketingConsent: EMAIL_MARKETING_CONSENT_PENDING_DECLINED })),
    "skip",
  );
  const recipient = chooseReturnRecipient([
    returnAccount({ status: "pending", emailVerified: false, emailMarketingConsent: EMAIL_MARKETING_CONSENT_DECLINED }),
    returnAccount({ leadId: LEAD_2, emailMarketingConsent: EMAIL_MARKETING_CONSENT_DECLINED }),
  ], EMAIL);
  assert.equal(recipient?.leadId, LEAD_2);
  assert.equal(chooseReturnRecipient([
    returnAccount({ status: "unsubscribed" }),
    returnAccount({ leadId: LEAD_2 }),
  ], EMAIL), null);
});

test("a verification reminder still sends when marketing was refused", () => {
  const now = Date.parse("2026-08-04T00:00:00.000Z");
  const record = {
    pageId: "page",
    email: EMAIL,
    status: "pending",
    emailVerified: false,
    refCode: "abcd1234",
    source: "hero",
    suspect: false,
    flags: [],
    phone: "",
    leadId: LEAD,
    metaEventId: "",
    sends: 1,
    sentAt: new Date(now - VERIFICATION_REMINDER_DELAY_MS - 60_000).toISOString(),
    emailMarketingConsent: EMAIL_MARKETING_CONSENT_DECLINED,
  } as LeadRecord;
  assert.equal(reminderSkipReason(record, now), undefined);
});

test("referral announcement and notices skip a refused inbox", async () => {
  const releasedAt = new Date("2026-10-01T00:00:00.000Z");
  const announced = (pageId: string, leadId: string, overrides: Partial<AnnounceRow> = {}): AnnounceRow => ({
    pageId,
    leadId,
    email: EMAIL,
    status: "verified",
    emailVerified: true,
    suspect: false,
    duplicate: false,
    verifiedAt: "2026-09-01T00:00:00.000Z",
    refCode: "abcd1234",
    ...overrides,
  });
  assert.equal(announceSkipReason(announced("a", LEAD), releasedAt), null);
  assert.equal(
    announceSkipReason(announced("a", LEAD, { emailMarketingConsent: EMAIL_MARKETING_CONSENT_DECLINED }), releasedAt),
    "marketing_declined",
  );
  assert.equal(
    announceSkipReason(announced("a", LEAD, { emailMarketingConsent: EMAIL_MARKETING_CONSENT_PENDING_GRANTED }), releasedAt),
    "marketing_uncommitted",
  );
  const dry = await runAnnounce(
    { apply: false, confirm: REFERRAL_PROGRAM_ID, releasedAt },
    {
      rows: [
        announced("pending", LEAD, {
          status: "pending",
          emailVerified: false,
          emailMarketingConsent: EMAIL_MARKETING_CONSENT_PENDING_DECLINED,
          refCode: "pending1",
        }),
        announced("verified", LEAD_2),
      ],
      env: { WATCHDIVE_REFERRAL_PROGRAM_ENABLED: "1" },
      mark: async () => {},
      links: () => ({ share: TEST_ORIGIN, status: TEST_ORIGIN, rules: TEST_ORIGIN }),
      send: async () => {
        throw new Error("dry run must not send");
      },
    },
  );
  assert.equal(dry.eligible, 0);
  assert.ok((dry.skipped.marketing_declined ?? 0) >= 1);

  const referrer: ReferralRow = {
    pageId: "referrer",
    leadId: LEAD,
    refCode: "referrer",
    canonicalEmail: canonicalEmail(EMAIL),
    email: EMAIL,
    status: "verified",
    emailVerified: true,
    verifiedAt: "2026-10-22T01:00:00.000Z",
    suspect: false,
    duplicate: false,
    flags: [],
    leaderboard: false,
    nicknameHidden: false,
    noticesOff: false,
    notifiedCount: 0,
    emailMarketingConsent: EMAIL_MARKETING_CONSENT_DECLINED,
  };
  const friend: ReferralRow = {
    ...referrer,
    pageId: "friend",
    leadId: LEAD_2,
    refCode: "friend01",
    email: "friend@example.com",
    canonicalEmail: "friend@example.com",
    referredBy: "referrer",
    verifiedAt: "2026-10-23T02:00:00.000Z",
    emailMarketingConsent: undefined,
  };
  const notices = await runReferralNotices({
    env: {
      WATCHDIVE_REFERRAL_PROGRAM_ENABLED: "1",
      WATCHDIVE_REFERRAL_NOTICES_ENABLED: "1",
      WATCHDIVE_VERIFICATION_SECRET: "v".repeat(40),
    },
    store: {
      async missingColumns() {
        return [];
      },
      async listProgramRows() {
        return [referrer, friend];
      },
      async markNotified() {},
    },
    mailer: {
      async sendReferralNotice(_input: ReferralNoticeMail) {
        throw new Error("declined referrer must not be mailed");
      },
    },
    now: () => new Date("2026-10-23T12:00:00.000Z"),
    publicOrigin: TEST_ORIGIN,
    secret: "status-secret",
    closesAt: null,
  });
  assert.equal(notices.sent, 0);
  assert.equal(notices.skippedIneligible, 1);
});

test("the launch reader keeps an unverified refusal and survives a missing column", async () => {
  const declinedPage = {
    id: "pending-page",
    properties: {
      Email: { title: [{ plain_text: EMAIL }] },
      "Lead ID": { rich_text: [{ plain_text: LEAD }] },
      "Verification status": { select: { name: "pending" } },
      "Email verified": { checkbox: false },
      Suspect: { checkbox: false },
      "Email marketing consent": {
        rich_text: [{ plain_text: EMAIL_MARKETING_CONSENT_PENDING_DECLINED }],
      },
    },
  };
  const verifiedPage = {
    id: "verified-page",
    properties: {
      Email: { title: [{ plain_text: EMAIL }] },
      "Lead ID": { rich_text: [{ plain_text: LEAD_2 }] },
      "Verification status": { select: { name: "verified" } },
      "Email verified": { checkbox: true },
      Suspect: { checkbox: false },
    },
  };
  const request: NotionRequest = async (method, path, body) => {
    if (method === "GET") {
      return {
        properties: {
          Email: { type: "title" },
          "Verification status": { type: "select" },
          "Email verified": { type: "checkbox" },
          Suspect: { type: "checkbox" },
          "Lead ID": { type: "rich_text" },
          "Launch mail": { type: "rich_text" },
        },
      };
    }
    const filter = JSON.stringify(body);
    if (filter.includes("Email marketing consent")) return { results: [declinedPage], has_more: false };
    return { results: [verifiedPage], has_more: false };
  };
  const store = createNotionLaunchStore(request, "db");
  const schema = await store.readSchema();
  const rows = await store.listAudienceRows(schema);
  assert.equal(rows.length, 2);
  const audience = selectLaunchAudience(rows, "t-0");
  assert.equal(audience.recipients.length, 0);
  assert.equal(audience.skipped.duplicate_address, 1);

  let queries = 0;
  const missing: NotionRequest = async (method, path, body) => {
    if (method === "GET") return request(method, path);
    queries += 1;
    if (JSON.stringify(body).includes("Email marketing consent")) {
      throw new NotionRequestError(
        400,
        JSON.stringify({
          code: "validation_error",
          message: "Email marketing consent is not a property that exists.",
        }),
      );
    }
    return { results: [verifiedPage], has_more: false };
  };
  const fallback = createNotionLaunchStore(missing, "db");
  const fallbackRows = await fallback.listAudienceRows(await fallback.readSchema());
  assert.equal(fallbackRows.length, 1);
  assert.equal(fallbackRows[0]?.emailMarketingConsent, undefined);
  assert.equal(queries, 2);
});

test("social verification leaves a pending grant uncommitted", async () => {
  const harness = serviceHarness();
  const record = harness.store.seed({
    email: EMAIL,
    canonical: canonicalEmail(EMAIL),
    status: "pending",
    leadId: LEAD,
    expiresAt: "2026-08-02T00:00:00.000Z",
    sends: 1,
    sentAt: "2026-08-01T00:00:00.000Z",
    refCode: "abcd1234",
    emailMarketingConsent: EMAIL_MARKETING_CONSENT_PENDING_GRANTED,
  });
  const status = await completeSocialVerification(
    record,
    harness.deps(),
    {},
    new Date("2026-08-01T00:00:00.000Z"),
  );
  assert.equal(status, "verified");
  assert.equal(
    [...harness.store.rows.values()][0]?.emailMarketingConsent,
    EMAIL_MARKETING_CONSENT_PENDING_GRANTED,
  );
  assert.equal(harness.mailer.welcomes.length, 0);
});

function pendingCreate(consent?: string) {
  return {
    email: EMAIL,
    canonical: EMAIL,
    source: "hero" as const,
    refCode: "abcd1234",
    flags: [] as string[],
    suspect: false,
    signedUpAt: "2026-08-01T00:00:00.000Z",
    leadId: LEAD,
    expiresAt: "2026-08-02T00:00:00.000Z",
    signupLocale: "en",
    ...(consent ? { emailMarketingConsent: consent } : {}),
  };
}

test("an explicit marketing choice is not dropped when the column is rejected", async () => {
  const bodies: Record<string, unknown>[] = [];
  const request: NotionRequest = async (_method, _path, body) => {
    const properties = ((body ?? {}) as { properties?: Record<string, unknown> }).properties ?? {};
    bodies.push(properties);
    const message = properties[FIELD_SIGNUP_LOCALE]
      ? "Email marketing consent is not a property that exists. Signup locale is not a property that exists."
      : "Email marketing consent is not a property that exists.";
    throw new NotionRequestError(400, JSON.stringify({ code: "validation_error", message }));
  };
  await assert.rejects(() =>
    createNotionLeadStore(request, "wait-db").createPending(
      pendingCreate(EMAIL_MARKETING_CONSENT_PENDING_DECLINED),
    ),
  );
  assert.equal(bodies.length, 2);
  assert.equal("Email marketing consent" in bodies[0]!, true);
  assert.equal(FIELD_SIGNUP_LOCALE in bodies[0]!, true);
  assert.equal("Email marketing consent" in bodies[1]!, true);
  assert.equal(FIELD_SIGNUP_LOCALE in bodies[1]!, false);
});

test("a created row without the requested consent cell is not accepted", async () => {
  const request: NotionRequest = async () => ({
    id: "page-blank",
    properties: { Email: { title: [{ plain_text: EMAIL }] } },
  });
  await assert.rejects(
    () =>
      createNotionLeadStore(request, "wait-db").createPending(
        pendingCreate(EMAIL_MARKETING_CONSENT_PENDING_DECLINED),
      ),
    /email_marketing_consent_unstored/,
  );
});

test("a historic create still omits the marketing column", async () => {
  let sawMarketing = false;
  const request: NotionRequest = async (_method, _path, body) => {
    const properties = ((body ?? {}) as { properties?: Record<string, unknown> }).properties ?? {};
    if ("Email marketing consent" in properties) sawMarketing = true;
    return {
      id: "page-historic",
      properties: { Email: { title: [{ plain_text: EMAIL }] } },
    };
  };
  const record = await createNotionLeadStore(request, "wait-db").createPending(pendingCreate());
  assert.equal(record.pageId, "page-historic");
  assert.equal(sawMarketing, false);
  assert.equal(record.emailMarketingConsent, undefined);
});
