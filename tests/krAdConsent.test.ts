// Optional advertising consent on the Korean signup form. Fakes only: no
// network, no customer row and no mail provider.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { canonicalEmail } from "../src/lib/api/abuse.ts";
import { KR_AD_CONSENT_COPY, krAdConsentReceipt } from "../src/lib/krAdConsentCopy.ts";
import type { Locale } from "../src/lib/i18n/locale.ts";
import { launchSkipReason, selectAudience, type LaunchRow } from "../src/lib/launchMail/audience.ts";
import { announceSkipReason, type AnnounceRow } from "../src/lib/referral/announce.ts";
import {
  BUDDY_GUIDE_DELAY_MS,
  VERIFICATION_TTL_MS,
  type LeadRecord,
} from "../src/lib/verification/contracts.ts";
import {
  DUE_WELCOME_HELD,
  DUE_WELCOME_NO_CONSENT,
  dueWelcomeCell,
  dueWelcomeProtected,
  parseDueWelcome,
  runDueWelcomes,
} from "../src/lib/verification/dueWelcome.ts";
import {
  adSendAllowed,
  EMAIL_MARKETING_CONSENT_DECLINED,
  EMAIL_MARKETING_CONSENT_GRANTED,
  EMAIL_MARKETING_CONSENT_PENDING_GRANTED,
} from "../src/lib/verification/emailMarketingConsent.ts";
import { createResendMailer, koreanAdConsentRequired } from "../src/lib/verification/resend.ts";
import {
  completeSocialVerification,
  confirmVerificationService,
  requestVerificationService,
} from "../src/lib/verification/service.ts";
import { createVerificationToken } from "../src/lib/verification/token.ts";
import { FakeLeadStore, FakeMailer, leadIdFactory, TEST_ENV, TEST_SECRET } from "./helpers/fakes.ts";

// 23:30 UTC on 28 December is already 29 December in Korea.
const SUBMIT = Date.parse("2026-12-28T23:30:00.000Z");
const MIN = 60_000;
const DAY = 86_400_000;
const EMAIL = "diver@example.com";
const LEAD = "aaaaaaaa-bbbb-4ccc-8ddd-0000000000aa";
const GUIDE_ENV = {
  ...TEST_ENV,
  WATCHDIVE_REFERRAL_PROGRAM_ENABLED: "1",
  WATCHDIVE_SENDER_PHONE: "+82 2-0000-0000",
};

function box(env: Record<string, string> = GUIDE_ENV) {
  const store = new FakeLeadStore();
  const mailer = new FakeMailer();
  const leadId = leadIdFactory();
  let clock = new Date(SUBMIT);
  const deps = () => ({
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
    advance: (ms: number) => void (clock = new Date(clock.getTime() + ms)),
    submit: (consent?: true, locale: Locale = "ko", country?: string) =>
      requestVerificationService(
        {
          email: EMAIL,
          canonical: canonicalEmail(EMAIL),
          source: "hero",
          flags: [],
          suspect: false,
          measurementConsent: false,
          networkSendBlocked: false,
          locale,
          ...(country ? { signupCountryProbe: { trustedVercel: true, header: country } } : {}),
          ...(consent ? { emailMarketingConsent: consent } : {}),
        },
        deps(),
      ),
    confirm: (token = mailer.sent.at(-1)!.token) => confirmVerificationService(token, deps()),
    tick: () => runDueWelcomes({ store, mailer, env, now: () => clock, dryRun: false }),
    row: () => [...store.rows.values()][0]!,
  };
}

function launchRow(row: LeadRecord): LaunchRow {
  return {
    pageId: row.pageId,
    email: row.email,
    leadId: row.leadId,
    status: row.status,
    emailVerified: row.emailVerified,
    suspect: row.suspect,
    ...(row.launchMail ? { launchMail: row.launchMail } : {}),
    ...(row.emailMarketingConsent ? { emailMarketingConsent: row.emailMarketingConsent } : {}),
  };
}
const onLaunchList = (row: LeadRecord) => selectAudience([launchRow(row)], "t-0").recipients.length === 1;

function seedVerified(b: ReturnType<typeof box>, extra: Partial<LeadRecord> = {}) {
  return b.store.seed({
    email: EMAIL,
    canonical: canonicalEmail(EMAIL),
    status: "verified",
    emailVerified: true,
    leadId: LEAD,
    refCode: "abcd1234",
    sends: 1,
    sentAt: "2026-12-01T00:00:00.000Z",
    signupLocale: "ko",
    ...extra,
  });
}

test("both boxes: the grant is stored on confirmation and one labelled welcome goes out", async () => {
  const b = box();
  await b.submit(true);
  assert.equal(b.row().emailMarketingConsent, EMAIL_MARKETING_CONSENT_PENDING_GRANTED);
  b.advance(5 * MIN);
  const confirmed = await b.confirm();
  assert.equal(confirmed.status, "verified");
  assert.equal(confirmed.adConsentOn, "2026-12-29");
  assert.equal(b.row().emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
  assert.equal(onLaunchList(b.row()), true);
  b.advance(BUDDY_GUIDE_DELAY_MS);
  assert.equal((await b.tick()).sent, 1);
  assert.equal((await b.tick()).sent, 0);
  assert.equal(b.mailer.welcomes.length, 1);

  let subject = "";
  const wire = createResendMailer(
    { ...GUIDE_ENV, RESEND_API_KEY: "re_test", WATCHDIVE_EMAIL_FROM: "WatchDive <help@diveroid.com>" },
    async (_url, init) => {
      subject = (JSON.parse(String(init?.body)) as { subject: string }).subject;
      return new Response(JSON.stringify({ id: "msg_1" }), { status: 200 });
    },
    async () => {},
  );
  await wire.sendWelcome(b.mailer.welcomes[0]!);
  assert.ok(subject.startsWith("(광고) "), subject);
});

for (const env of [GUIDE_ENV, TEST_ENV]) {
  const mode = env === GUIDE_ENV ? "guide" : "legacy";
  test(`no consent (${mode}): the signup confirms as before, no welcome, still on the launch list`, async () => {
    const b = box(env);
    assert.equal((await b.submit()).status, "pending");
    b.advance(MIN);
    const confirmed = await b.confirm();
    assert.equal(confirmed.status, "verified");
    assert.equal(confirmed.adConsentOn, undefined);
    assert.equal(b.row().emailMarketingConsent, undefined);
    assert.equal(b.row().welcomeAt, undefined);
    b.advance(2 * DAY);
    assert.equal((await b.tick()).examined, 0);
    assert.equal(b.mailer.welcomes.length, 0);
    assert.equal(onLaunchList(b.row()), true);
  });
}

test("the rule follows the signup language, the mail language and a KR connection", async () => {
  for (const [locale, country, sends] of [
    ["ko", undefined, 0],
    ["ko", "US", 0],
    ["en", "KR", 0],
    ["ja", "KR", 0],
    ["en", "US", 1],
    ["ja", "JP", 1],
    ["fr", undefined, 1],
  ] as const) {
    const b = box();
    await b.submit(undefined, locale, country);
    const confirmed = await b.confirm();
    assert.equal(confirmed.status, "verified");
    b.advance(BUDDY_GUIDE_DELAY_MS);
    assert.equal((await b.tick()).sent, sends, `${locale}/${country}`);
    assert.equal(b.mailer.welcomes.length, sends, `${locale}/${country}`);
    assert.equal(onLaunchList(b.row()), true);
  }
  assert.equal(koreanAdConsentRequired({ signupLocale: "ko" }, "en"), true);
  assert.equal(koreanAdConsentRequired({ landingPath: "/ko/scuba" }, "en"), true);
  assert.equal(koreanAdConsentRequired({ landingPath: "/ko/scuba", signupLocale: "ja" }, "ja"), false);
  assert.equal(koreanAdConsentRequired({ landingPath: "/korea" }, "en"), false);
  assert.equal(adSendAllowed("", false), true);
  assert.equal(adSendAllowed("", true), false);
  assert.equal(adSendAllowed(EMAIL_MARKETING_CONSENT_PENDING_GRANTED, true), false);
  assert.equal(adSendAllowed("someone typed yes", true), false);
});

test("a welcome queued earlier without consent stops, frees the queue, and a later consent sends it once", async () => {
  const b = box();
  const due = (locale: Locale) => ({
    welcomeAt: new Date(SUBMIT - MIN).toISOString(),
    welcomeSchedule: dueWelcomeCell({ kind: "due", dueAtMs: SUBMIT - MIN, mode: "guide", locale }),
  });
  seedVerified(b, due("ko"));
  const other = b.store.seed({
    ...seedVerifiedFields("other@example.com", "bbbbbbbb-bbbb-4ccc-8ddd-0000000000bb"),
    signupLocale: "en",
    ...due("en"),
  });
  const first = await b.tick();
  assert.equal(first.examined, 2);
  assert.equal(first.skipped, 1);
  assert.equal(first.sent, 1);
  assert.equal(b.mailer.welcomes[0]!.leadId, other.leadId);
  assert.equal(b.row().welcomeSchedule, DUE_WELCOME_NO_CONSENT);
  assert.equal(dueWelcomeProtected(DUE_WELCOME_NO_CONSENT), true);
  assert.equal((await b.tick()).examined, 0, "a stopped row leaves the queue");
  assert.equal(onLaunchList(b.row()), true);

  // A plain re-confirmation does not queue it.
  await b.submit();
  await b.confirm();
  assert.equal(b.row().welcomeSchedule, DUE_WELCOME_NO_CONSENT);

  b.advance(2 * MIN);
  await b.submit(true);
  await b.confirm();
  assert.equal(parseDueWelcome(b.row().welcomeSchedule).kind, "due");
  b.advance(BUDDY_GUIDE_DELAY_MS);
  assert.equal((await b.tick()).sent, 1);
  await b.confirm();
  b.advance(DAY / 2);
  assert.equal((await b.tick()).examined, 0);
  assert.equal(b.mailer.welcomes.filter((mail) => mail.leadId === LEAD).length, 1);
});

function seedVerifiedFields(email: string, leadId: string) {
  return { email, canonical: email, status: "verified" as const, emailVerified: true, leadId, refCode: "bbbb1234" };
}

test("an attempt already handed to the provider is held, not retried, when consent is missing", async () => {
  const b = box();
  seedVerified(b, {
    welcomeAt: new Date(SUBMIT - 10 * MIN).toISOString(),
    welcomeSchedule: dueWelcomeCell({ kind: "uncertain", dueAtMs: SUBMIT - 10 * MIN, mode: "guide", locale: "ko" }),
  });
  await b.tick();
  assert.equal(b.row().welcomeSchedule, DUE_WELCOME_HELD);
  assert.equal(b.mailer.welcomes.length, 0);
});

test("consent withdrawn between queueing and the send stops the welcome", async () => {
  const b = box();
  await b.submit(true);
  await b.confirm();
  await b.store.recordEmailMarketingConsent(b.row().pageId, "");
  b.advance(BUDDY_GUIDE_DELAY_MS);
  assert.equal((await b.tick()).skipped, 1);
  assert.equal(b.mailer.welcomes.length, 0);
});

test("a confirmed person who signs up again with consent is committed only by the new link", async () => {
  const b = box();
  const old = createVerificationToken(LEAD, SUBMIT + DAY, false, TEST_SECRET, "ko");
  seedVerified(b);
  await b.submit(true);
  assert.equal(b.row().emailMarketingConsent, undefined);
  assert.equal((await b.confirm(old)).status, "already_verified");
  assert.equal(b.row().emailMarketingConsent, undefined);
  b.advance(MIN);
  const confirmed = await b.confirm();
  assert.equal(confirmed.status, "already_verified");
  assert.equal(confirmed.adConsentOn, "2026-12-29");
  assert.equal(b.row().emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
  b.advance(BUDDY_GUIDE_DELAY_MS);
  assert.equal((await b.tick()).sent, 1);
});

test("someone who opted out is not brought back by ticking the boxes", async () => {
  for (const optOut of [
    { launchMail: "unsubscribed 2026-12-01T00:00:00.000Z" },
    { reservationMail: "unsubscribed 2026-12-01T00:00:00.000Z" },
    { emailMarketingConsent: EMAIL_MARKETING_CONSENT_DECLINED },
    { status: "unsubscribed" as const },
  ]) {
    const b = box();
    seedVerified(b, optOut);
    await b.submit(true);
    if (b.mailer.sent.length) {
      const confirmed = await b.confirm();
      assert.equal(confirmed.adConsentOn, undefined, JSON.stringify(optOut));
    }
    assert.notEqual(b.row().emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
    b.advance(DAY / 2);
    await b.tick();
    assert.equal(b.mailer.welcomes.length, 0, JSON.stringify(optOut));
    if (!optOut.reservationMail) assert.equal(onLaunchList(b.row()), false);
  }
});

test("a later submit without the boxes replaces the earlier tick", async () => {
  const b = box();
  await b.submit(true);
  b.advance(2 * MIN);
  await b.submit();
  assert.equal(b.row().emailMarketingConsent, undefined);
  assert.match(b.mailer.sent[1]!.token, /^v2\./);
  const confirmed = await b.confirm();
  assert.equal(confirmed.status, "verified");
  assert.equal(confirmed.adConsentOn, undefined);
  assert.equal(b.row().emailMarketingConsent, undefined);
  assert.equal(onLaunchList(b.row()), true);
});

test("ticking and then finishing with a social account leaves no consent and keeps the launch notice", async () => {
  const b = box();
  await b.submit(true);
  const emailLink = b.mailer.sent[0]!.token;
  assert.equal(await completeSocialVerification(b.row(), b.deps(), {}, new Date(SUBMIT)), "verified");
  assert.equal(b.row().emailMarketingConsent, undefined);
  assert.equal(b.row().welcomeAt, undefined);
  assert.equal(onLaunchList(b.row()), true);
  // The mailed link still carries the choice, and opening it commits it.
  assert.equal((await b.confirm(emailLink)).adConsentOn, "2026-12-29");
  assert.equal(b.row().emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
});

test("other languages keep a pending grant exactly as before", async () => {
  const b = box();
  await b.submit(true, "en");
  b.advance(2 * MIN);
  await b.submit(undefined, "en");
  assert.equal(b.row().emailMarketingConsent, EMAIL_MARKETING_CONSENT_PENDING_GRANTED);
  assert.match(b.mailer.sent[1]!.token, /^v3\./);
  const confirmed = await b.confirm();
  assert.equal(b.row().emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
  assert.equal(confirmed.adConsentOn, undefined);
});

test("the receipt keeps the submit day when a reminder link is opened a day later", async () => {
  const b = box();
  await b.submit(true);
  b.advance(DAY - MIN);
  const later = SUBMIT + DAY + 60 * MIN;
  b.store.rows.set(b.row().pageId, { ...b.row(), expiresAt: new Date(later + VERIFICATION_TTL_MS).toISOString() });
  const reminder = createVerificationToken(b.row().leadId, later + VERIFICATION_TTL_MS, false, TEST_SECRET, "ko", true);
  b.advance(3 * 60 * MIN);
  assert.equal((await b.confirm(reminder)).adConsentOn, "2026-12-29");
  // Opening the same link again, in any browser, shows the same day.
  assert.equal((await b.confirm(reminder)).adConsentOn, "2026-12-29");
});

test("the referral announcement needs a stored consent under the Korean rules only", () => {
  const release = new Date("2026-12-20T00:00:00Z");
  const row = (over: Partial<AnnounceRow>): AnnounceRow => ({
    pageId: "p1", leadId: LEAD, email: EMAIL, status: "verified", emailVerified: true, suspect: false,
    duplicate: false, verifiedAt: "2026-12-01T00:00:00Z", refCode: "abcd1234", signupLocale: "ko", ...over,
  });
  const missing = "marketing_consent_missing";
  assert.equal(announceSkipReason(row({}), release), missing);
  assert.equal(announceSkipReason(row({ signupLocale: undefined, landingPath: "/ko" }), release), missing);
  assert.equal(announceSkipReason(row({ signupLocale: "en", signupCountry: "KR" }), release), missing);
  assert.equal(announceSkipReason(row({}), release, true), missing);
  assert.equal(announceSkipReason(row({ emailMarketingConsent: EMAIL_MARKETING_CONSENT_GRANTED }), release), null);
  assert.equal(announceSkipReason(row({ signupLocale: "ja", signupCountry: "JP" }), release), null);
  assert.equal(launchSkipReason({ ...launchRow(row({}) as unknown as LeadRecord) }, "t-0"), undefined);
});

test("the wording names the consent, the sender, the content and the medium, and the receipt has no promotion", () => {
  assert.equal(KR_AD_CONSENT_COPY.receive.title, "(선택) WatchDive 광고성 정보 수신동의");
  assert.equal(KR_AD_CONSENT_COPY.privacy.title, "(선택) 홍보 목적 개인정보 수집·이용 동의");
  assert.match(KR_AD_CONSENT_COPY.receive.body.join(""), /DIVEROID.*이메일/);
  assert.equal(
    KR_AD_CONSENT_COPY.privacy.body.join(""),
    "이메일 주소를 홍보 이메일을 보내는 데 이용해요. 이용 기간은 WatchDive 런칭 캠페인이 끝나거나 동의를 철회하실 때까지예요. 동의하지 않아도 출시 알림은 보내드려요. 두 칸에 모두 체크해야 광고성 정보를 보내드립니다.",
  );
  // The purpose and the period of use stand out from the rest of the text.
  assert.deepEqual(KR_AD_CONSENT_COPY.privacy.body.filter((_, index) => index % 2), [
    "홍보 이메일을 보내는 데",
    "WatchDive 런칭 캠페인이 끝나거나 동의를 철회하실 때까지",
  ]);
  assert.equal(
    krAdConsentReceipt("2026-12-29"),
    "DIVEROID(WatchDive)의 광고성 정보 수신동의가 2026년 12월 29일 정상적으로 처리되었습니다.",
  );
  assert.equal(krAdConsentReceipt("2027-01-05").includes("2027년 1월 5일"), true);
  assert.equal(krAdConsentReceipt(undefined), "");
});

test("the form sends only a yes to both, never a refusal, and only in Korean", () => {
  const source = readFileSync(new URL("../src/routes/index.tsx", import.meta.url), "utf8");
  assert.match(source, /const asksAdConsent = locale === "ko";/);
  assert.match(
    source,
    /\(asksAdConsent && adConsent\.receive && adConsent\.privacy\s*\? \{ emailMarketingConsent: true \}\s*: \{\}\)/,
  );
  assert.equal(source.split("emailMarketingConsent").length, 2);
});
