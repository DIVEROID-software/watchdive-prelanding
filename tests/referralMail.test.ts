// Buddy Invite mails: the welcome guide (only with the master switch on), the
// unchanged legacy welcome (switch off), and the friend-joined notice.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";

import { BUDDY_GUIDE_DELAY_MS, WELCOME_DELAY_MS } from "../src/lib/verification/contracts.ts";
import { DUE_WELCOME_SKIPPED, parseDueWelcome, runDueWelcomes } from "../src/lib/verification/dueWelcome.ts";
import {
  EMAIL_MARKETING_CONSENT_DECLINED,
  EMAIL_MARKETING_CONSENT_GRANTED,
  EMAIL_MARKETING_CONSENT_PENDING_DECLINED,
  EMAIL_MARKETING_CONSENT_PENDING_GRANTED,
} from "../src/lib/verification/emailMarketingConsent.ts";
import {
  BUTTON_BG,
  BUTTON_INK,
  createResendMailer,
  createResendReferralMailer,
  KR_AD_SUBJECT_PREFIX,
  KR_OPT_OUT_LINE,
  readSenderPhone,
  referralNoticeBody,
  type AdFooter,
  type WelcomeMail,
} from "../src/lib/verification/resend.ts";
import { toLeadRecord } from "../src/lib/verification/notionLead.ts";
import { toReferralRow } from "../src/lib/referral/store.ts";
import { completeSocialVerification, confirmVerificationService } from "../src/lib/verification/service.ts";
import { createVerificationToken } from "../src/lib/verification/token.ts";
import { SUPPORTED_LOCALES, type Locale } from "../src/lib/i18n/locale.ts";
import type { ReferralNoticeMail } from "../src/lib/referral/contract.ts";
import { FakeLeadStore, FakeMailer, TEST_ENV, TEST_ORIGIN, TEST_SECRET } from "./helpers/fakes.ts";

const BASE_ENV = {
  RESEND_API_KEY: "re_test_key",
  WATCHDIVE_EMAIL_FROM: "hello@watchdive.example",
  WATCHDIVE_EMAIL_REPLY_TO: "help@diveroid.com",
};
const ON_ENV = {
  ...BASE_ENV,
  WATCHDIVE_REFERRAL_PROGRAM_ENABLED: "1",
  // Signs the guide's opt-out link (launch-mail unsubscribe token).
  WATCHDIVE_VERIFICATION_SECRET: "s".repeat(40),
  WATCHDIVE_SENDER_PHONE: "+82 2-0000-0000",
};
const PHONE = ON_ENV.WATCHDIVE_SENDER_PHONE;
const UNSUB = new RegExp(
  `^https://watchdive\\.example/unsubscribe/u1\\.${"aaaaaaaa-bbbb-4ccc-8ddd-000000000001"}\\.[a-z-]+\\.[A-Za-z0-9_-]{43}$`,
);
const LEAD_ID = "aaaaaaaa-bbbb-4ccc-8ddd-000000000001";
const ORIGIN = "https://watchdive.example";
const SCHEDULED = "2026-08-02T00:00:00.000Z";

// Parsed Resend request JSON; tests read nested fields freely.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Captured = { url: string; init: RequestInit; body: Record<string, any> };

function capture(status = 200) {
  const calls: Captured[] = [];
  const impl = (async (url: unknown, init: RequestInit) => {
    calls.push({ url: String(url), init, body: JSON.parse(String(init.body)) });
    return new Response(JSON.stringify(status === 200 ? { id: "msg_1" } : {}), { status });
  }) as unknown as typeof fetch;
  return { calls, impl };
}

function welcome(locale: Locale, extra: Partial<WelcomeMail> = {}): WelcomeMail {
  return {
    to: "diver@example.com",
    refCode: "abc12345",
    leadId: LEAD_ID,
    publicOrigin: ORIGIN,
    scheduledAt: SCHEDULED,
    locale,
    ...extra,
  };
}

function guideLinks(locale: Locale) {
  const prefix = locale === "en" ? "" : `/${locale}`;
  return {
    statusUrl: `${ORIGIN}${prefix}/buddy#abc12345.v1.Zm9vYmFy`,
    rulesUrl: `${ORIGIN}${prefix}/buddy-rules`,
  };
}

// --- Switch off: nothing changes for anyone --------------------------------

// sha256 of the welcome request bodies (one per locale, joined by "\n") produced
// by createResendMailer().sendWelcome while the program switch is off.
// The 2026-10-26 brutalism pass replaced the visual HTML. The 2026-10-30
// sender fix put WatchDive <help@diveroid.com> in From, and Dutch was added.
// 2026-12-01: Italian bodies joined this digest. The previous 10-locale digest
// is 31e0fe892dfa550dab663336fa1df4bb1da187908b70c5d24216c24e2982309c.
// Subjects, plain text, the single share link, and the idempotency key stay.
const LEGACY_WELCOME_BODIES_SHA256 =
  "458055ff09e790f4cb5171fdca283ddaf595a63e432c3f0e18acf4835b5e1c55";

test("switch off: the welcome request bodies are byte-identical to the pre-program mail", async () => {
  for (const withLinks of [false, true]) {
    const { calls, impl } = capture();
    const mailer = createResendMailer(BASE_ENV, impl, async () => {});
    for (const locale of SUPPORTED_LOCALES) {
      // Even if a caller passes the guide links, the switch decides.
      await mailer.sendWelcome(welcome(locale, withLinks ? guideLinks(locale) : {}));
    }
    const joined = calls.map((c) => String(c.init.body)).join("\n");
    assert.equal(createHash("sha256").update(joined).digest("hex"), LEGACY_WELCOME_BODIES_SHA256);
    for (const call of calls) {
      assert.equal(
        (call.init.headers as Record<string, string>)["Idempotency-Key"],
        `watchdive-welcome-${LEAD_ID}`,
      );
      assert.equal(call.body.html.includes("buddy"), false);
    }
  }
});

test("switch on but a link missing: still the legacy welcome", async () => {
  const off = capture();
  const on = capture();
  await createResendMailer(BASE_ENV, off.impl, async () => {}).sendWelcome(welcome("en"));
  await createResendMailer(ON_ENV, on.impl, async () => {}).sendWelcome(
    welcome("en", { statusUrl: guideLinks("en").statusUrl }),
  );
  assert.equal(on.calls[0]!.init.body, off.calls[0]!.init.body);
});

function confirmable(env: Record<string, string>, signupLocale?: Locale, email = "diver@example.com") {
  const confirmedAt = new Date("2026-10-22T03:00:00.000Z");
  let clock = confirmedAt;
  const store = new FakeLeadStore();
  store.seed({
    email,
    canonical: email,
    status: "pending",
    refCode: "abc12345",
    leadId: LEAD_ID,
    expiresAt: new Date(confirmedAt.getTime() + 60_000).toISOString(),
  });
  const mailer = new FakeMailer();
  const token = createVerificationToken(
    LEAD_ID,
    confirmedAt.getTime() + 60_000,
    false,
    TEST_SECRET,
    signupLocale,
    // A Korean reader gets the guide only with the advertising consent.
    signupLocale === "ko" ? true : undefined,
  );
  return {
    mailer,
    token,
    confirmedAt,
    store,
    deps: { store, mailer, env, now: () => clock },
    clock: () => clock,
    advance(ms: number) {
      clock = new Date(clock.getTime() + ms);
    },
  };
}

/** Puts `scheduled_at` back where the historical scheduled payload carried it. */
function withScheduledAt(raw: string, scheduledAt: string): string {
  assert.equal(raw.includes("scheduled_at"), false, "the immediate payload omits scheduled_at");
  const needle = ',"headers":';
  const at = raw.lastIndexOf(needle);
  assert.ok(at > 0, "the immediate payload still ends with headers");
  return `${raw.slice(0, at)},"scheduled_at":${JSON.stringify(scheduledAt)}${raw.slice(at)}`;
}

type DueDeps = { store: FakeLeadStore; env: Record<string, string | undefined> };
type ShareCodeResolver = (refCode: string) => Promise<string | null>;

function openDueAt(store: FakeLeadStore): number {
  return [...store.rows.values()].reduce((latest, row) => {
    const parsed = parseDueWelcome(row.welcomeSchedule);
    if (parsed.kind === "due" || parsed.kind === "uncertain" || parsed.kind === "claimed") {
      return Math.max(latest, parsed.dueAtMs);
    }
    return latest;
  }, 0);
}

function tickAt(
  deps: DueDeps,
  mailer: FakeMailer,
  atMs: number,
  resolveShareCode?: ShareCodeResolver,
) {
  return runDueWelcomes({
    store: deps.store,
    mailer,
    env: deps.env,
    now: () => new Date(atMs),
    dryRun: false,
    ...(resolveShareCode ? { resolveShareCode } : {}),
  });
}

async function sendDue(deps: DueDeps, mailer: FakeMailer, resolveShareCode?: ShareCodeResolver) {
  return tickAt(deps, mailer, openDueAt(deps.store), resolveShareCode);
}

/**
 * The grant records a due instant and does not call Resend. The tick before
 * that instant selects nothing. The tick at that instant sends one welcome.
 * The same tick again does not.
 */
async function releaseWelcome(
  deps: DueDeps,
  mailer: FakeMailer,
  resolveShareCode?: ShareCodeResolver,
) {
  const dueAtMs = openDueAt(deps.store);
  assert.ok(dueAtMs > 0, "confirmation records a due instant");
  const lookups = deps.store.listByAddressCalls;
  const early = await tickAt(deps, mailer, dueAtMs - 1, resolveShareCode);
  assert.equal(early.sent, 0, "before the due instant the tick sends nothing");
  assert.equal(early.examined, 0, "a future due row is not selected");
  assert.equal(mailer.welcomes.length, 0, "confirmation records the due instant and does not call Resend");
  assert.equal(deps.store.listByAddressCalls, lookups, "the early tick does not read sibling rows");
  const sent = await sendDue(deps, mailer, resolveShareCode);
  assert.equal(sent.sent, 1);
  assert.equal(mailer.welcomes.length, 1);
  assert.equal(mailer.cancels.length, 0, "an immediate welcome has no Resend schedule to cancel");
  const again = await tickAt(deps, mailer, dueAtMs, resolveShareCode);
  assert.equal(again.sent, 0, "a repeat tick does not deliver again");
  assert.equal(again.examined, 0, "a sent cell is not selected again");
  assert.equal(mailer.welcomes.length, 1);
  assert.equal(mailer.cancels.length, 0);
  assert.equal(deps.store.listByAddressCalls, lookups + (mailer.welcomes[0]?.welcomeBody === "guide" ? 1 : 0));
  return sent;
}

/** Runs the selector where no welcome is allowed, including a repeat. */
async function assertIdleTick(deps: DueDeps, mailer: FakeMailer) {
  const before = mailer.welcomes.length;
  const dueAtMs = openDueAt(deps.store);
  const at = dueAtMs > 0 ? dueAtMs : Date.parse("2027-01-01T00:00:00.000Z");
  if (dueAtMs > 0) {
    const early = await tickAt(deps, mailer, dueAtMs - 1);
    assert.equal(early.sent, 0);
    assert.equal(mailer.welcomes.length, before);
  }
  const tick = await tickAt(deps, mailer, at);
  assert.equal(tick.sent, 0);
  assert.equal(mailer.welcomes.length, before);
  const again = await tickAt(deps, mailer, at);
  assert.equal(again.sent, 0);
  assert.equal(mailer.welcomes.length, before);
  assert.equal(mailer.cancels.length, 0);
  return tick;
}

test("switch off: confirmation schedules the legacy welcome 24 hours out with no guide links", async () => {
  const { mailer, token, confirmedAt, deps } = confirmable(TEST_ENV);
  assert.equal((await confirmVerificationService(token, deps)).status, "verified");
  assert.equal(mailer.welcomes.length, 0);
  const due = parseDueWelcome([...deps.store.rows.values()][0]?.welcomeSchedule);
  assert.equal(due.kind, "due");
  if (due.kind !== "due") return;
  assert.equal(due.mode, "legacy");
  assert.equal(due.dueAtMs, confirmedAt.getTime() + WELCOME_DELAY_MS);
  assert.equal(WELCOME_DELAY_MS, 24 * 60 * 60 * 1000);
  assert.equal(deps.store.listByAddressCalls, 0);
  await releaseWelcome(deps, mailer);
  const sent = mailer.welcomes[0]!;
  assert.equal(sent.deliverAt, "now");
  assert.equal(sent.welcomeBody, "legacy");
  assert.equal(sent.scheduledAt, new Date(due.dueAtMs).toISOString());
  assert.equal("statusUrl" in sent, false);
  assert.equal("rulesUrl" in sent, false);
  assert.equal(deps.store.listByAddressCalls, 0);
});

test("switch on: confirmation schedules the guide 30 minutes out with signed status and rules links", async () => {
  const env = {
    ...TEST_ENV,
    WATCHDIVE_REFERRAL_PROGRAM_ENABLED: "1",
    WATCHDIVE_SENDER_PHONE: "+82 2-0000-0000",
  };
  const { mailer, token, confirmedAt, deps } = confirmable(env, "ko");
  assert.equal((await confirmVerificationService(token, deps)).status, "verified");
  assert.equal(mailer.welcomes.length, 0);
  const due = parseDueWelcome([...deps.store.rows.values()][0]?.welcomeSchedule);
  assert.equal(due.kind, "due");
  if (due.kind !== "due") return;
  assert.equal(due.mode, "guide");
  assert.equal(BUDDY_GUIDE_DELAY_MS, 30 * 60 * 1000);
  assert.equal(due.dueAtMs, confirmedAt.getTime() + BUDDY_GUIDE_DELAY_MS);
  assert.ok(BUDDY_GUIDE_DELAY_MS > 3 * 60 * 1000);
  await releaseWelcome(deps, mailer);
  const sent = mailer.welcomes[0]!;
  assert.equal(sent.deliverAt, "now");
  assert.equal(sent.welcomeBody, "guide");
  assert.equal(sent.scheduledAt, new Date(due.dueAtMs).toISOString());
  assert.match(sent.statusUrl ?? "", new RegExp(`^${TEST_ORIGIN}/ko/buddy#[^/?#=]+$`));
  assert.equal(sent.rulesUrl, `${TEST_ORIGIN}/ko/buddy-rules`);
});

test("dedicated QA aliases skip welcome mail while the primary owner inbox receives it", async () => {
  for (const enabled of [false, true]) {
    for (const email of ["jay@diveroid.com", "JAY@diveroid.com", "jay+wdtest-us-20261114@diveroid.com"]) {
      const env = { ...TEST_ENV, ...(enabled ? { WATCHDIVE_REFERRAL_PROGRAM_ENABLED: "1" } : {}) };
      const { mailer, token, deps } = confirmable(env, "en", email);
      assert.equal((await confirmVerificationService(token, deps)).status, "verified");
      assert.equal((await confirmVerificationService(token, deps)).status, "already_verified");
      assert.equal(deps.store.markVerifiedCalls, 1, "first verification is preserved");
      const expected = email.toLowerCase() === "jay@diveroid.com" ? 1 : 0;
      assert.equal(mailer.welcomes.length, 0);
      assert.equal(deps.store.markWelcomeCalls, expected);
      assert.equal(
        parseDueWelcome([...deps.store.rows.values()][0]?.welcomeSchedule).kind,
        expected === 1 ? "due" : "absent",
      );
      if (expected === 1) {
        await releaseWelcome(deps, mailer);
        assert.equal(mailer.welcomes[0]!.deliverAt, "now");
        assert.equal(mailer.welcomes[0]!.welcomeBody, enabled ? "guide" : "legacy");
      } else {
        const tick = await assertIdleTick(deps, mailer);
        assert.equal(tick.examined, 0, "a QA alias never enters the due queue");
      }
    }
  }
});

test("social verification uses the same dedicated QA alias exclusion", async () => {
  const { deps, mailer, confirmedAt } = confirmable(
    { ...TEST_ENV, WATCHDIVE_REFERRAL_PROGRAM_ENABLED: "1" }, "en", "jay+wdtest-social@diveroid.com",
  );
  const record = [...deps.store.rows.values()][0]!;
  assert.equal(await completeSocialVerification(record, deps, {}, confirmedAt), "verified");
  assert.equal(deps.store.markVerifiedCalls, 1);
  assert.equal(mailer.welcomes.length, 0);
  assert.equal(deps.store.markWelcomeCalls, 0);
  const tick = await assertIdleTick(deps, mailer);
  assert.equal(tick.examined, 0, "social QA aliases are not queued");
  assert.equal(parseDueWelcome([...deps.store.rows.values()][0]?.welcomeSchedule).kind, "absent");
});

test("QA exclusion is narrow: a customer's similarly named inbox still receives the guide", async () => {
  for (const email of ["jay@example.com", "jay+customer@diveroid.com", "other+wdtest-us-20261114@example.com"]) {
    const { mailer, token, deps } = confirmable({ ...TEST_ENV, WATCHDIVE_REFERRAL_PROGRAM_ENABLED: "1" }, "en", email);
    assert.equal((await confirmVerificationService(token, deps)).status, "verified");
    assert.equal(mailer.welcomes.length, 0);
    const due = parseDueWelcome([...deps.store.rows.values()][0]?.welcomeSchedule);
    assert.equal(due.kind, "due");
    if (due.kind !== "due") return;
    assert.equal(due.mode, "guide");
    await releaseWelcome(deps, mailer);
    assert.equal(mailer.welcomes[0]!.deliverAt, "now");
    assert.equal(mailer.welcomes[0]!.welcomeBody, "guide");
    assert.ok(mailer.welcomes[0]!.statusUrl);
  }
});

// --- Switch on: the guide ----------------------------------------------------

const EXPECTED_REWARD_FRAGMENTS: Record<"en" | "ko", string[]> = {
  en: ["Bonus event!", "First invite", "Get the launch email 1 hour early", "Buddy", "Get the launch email 2 hours early", "Dive Team", "$149", "Dive Leader", "30 units", "Top 3", "each get one WatchDive", "one pledge per member", "Recipients pay shipping and taxes", "during the live campaign on the Kickstarter website"],
  ko: ["추가 이벤트!", "첫 초대", "1시간 먼저", "버디", "2시간 먼저", "다이브 팀", "$149", "다이브 리더", "30개", "상위 3명", "WatchDive", "회원당 한 번", "배송비와 세금", "캠페인 진행 중 Kickstarter 웹사이트"],
};

for (const locale of ["en", "ko"] as const) {
  test(`switch on (${locale}): the guide carries the share, status and rules links and all five reward lines`, async () => {
    const { calls, impl } = capture();
    const links = guideLinks(locale);
    await createResendMailer(ON_ENV, impl, async () => {}).sendWelcome(welcome(locale, links));
    const { body, init } = calls[0]!;
    // Unprefixed, like core `shareUrl`: the friend's language picks the page.
    const share = `${ORIGIN}/r/abc12345`;
    for (const part of [body.html, body.text]) {
      assert.ok(part.includes(share), "share link");
      assert.ok(part.includes(links.statusUrl), "status link");
      assert.ok(part.includes(links.rulesUrl), "rules link");
      for (const fragment of EXPECTED_REWARD_FRAGMENTS[locale]) {
        assert.ok(part.includes(fragment), `${locale}: ${fragment}`);
      }
      // Every placeholder was filled.
      assert.equal(/\{\w+\}/.test(part), false);
      // No `=` in any link: quoted-printable cannot mangle them.
      for (const link of [share, links.statusUrl, links.rulesUrl])
        assert.equal(link.includes("="), false);
    }
    // Five reward blocks (four tiers + top prize).
    assert.equal(body.text.split("\n").filter((line: string) => line.startsWith("- ")).length, 5);
    assert.equal((body.html.match(/<strong[ >]/g) ?? []).length, 5);
    assert.ok(body.html.includes(`lang="${locale}"`));
    assert.ok(body.html.includes(`href="${share}"`), "primary button points at the share link");
    assert.equal(body.scheduled_at, SCHEDULED);
    assert.deepEqual(body.to, ["diver@example.com"]);
    const [oneClick, mailto] = body.headers["List-Unsubscribe"].split(", ");
    assert.match(oneClick.slice(1, -1), UNSUB);
    assert.equal(mailto, "<mailto:help@diveroid.com?subject=unsubscribe>");
    assert.equal(body.headers["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click");
    for (const part of [body.html, body.text]) assert.ok(part.includes(oneClick.slice(1, -1)));
    const headers = init.headers as Record<string, string>;
    assert.equal(headers["Idempotency-Key"], `watchdive-welcome-${LEAD_ID}`);
    assert.equal(
      body.subject,
      locale === "en"
        ? "You’re on the WatchDive waitlist — invite your buddies"
        : "(광고) WatchDive 출시 알림 신청 완료 · 버디를 초대하세요",
    );
    assert.equal(/guarantee|certified|approved/i.test(body.html + body.text), false);
  });
}

test("switch on: every interpolated value is escaped in the guide HTML", async () => {
  const { calls, impl } = capture();
  const hostile = `${ORIGIN}/buddy#x"><script>alert(1)</script>`;
  await createResendMailer(ON_ENV, impl, async () => {}).sendWelcome(
    welcome("en", { statusUrl: hostile, rulesUrl: `${ORIGIN}/buddy-rules?a=1&b=<i>` }),
  );
  const { html } = calls[0]!.body;
  assert.equal(html.includes("<script>"), false);
  assert.equal(html.includes('x"><script'), false);
  assert.ok(html.includes("&lt;script&gt;"));
  assert.ok(html.includes("a=1&amp;b=&lt;i&gt;"));
});

// --- Friend-joined notice ---------------------------------------------------

const EN_FOOTER: AdFooter = {
  unsubscribeUrl: `${ORIGIN}/unsubscribe/u1.${LEAD_ID}.en.${"A".repeat(43)}`,
  korean: false,
};
const KO_FOOTER: AdFooter = {
  unsubscribeUrl: `${ORIGIN}/unsubscribe/u1.${LEAD_ID}.ko.${"A".repeat(43)}`,
  korean: true,
  senderPhone: PHONE,
};

function notice(overrides: Partial<ReferralNoticeMail> = {}): ReferralNoticeMail {
  return {
    to: "referrer@example.com",
    locale: "en",
    credited: 3,
    crossed: ["buddy"],
    nextTier: "team",
    remainingToNext: 2,
    statusUrl: `${ORIGIN}/buddy#abc12345.v1.Zm9vYmFy`,
    unsubscribeUrl: `${ORIGIN}/unsubscribe/u1.${LEAD_ID}.en.${"A".repeat(43)}`,
    idempotencyKey: "wd-buddy-invite-20261022-notice-abc12345-3",
    ...overrides,
  };
}

test("notice: count in subject, reached tier name, status link, no invite-more pitch", async () => {
  const { calls, impl } = capture();
  const shareUrl = `${ORIGIN}/r/abc12345`;
  await createResendReferralMailer(ON_ENV, impl, async () => {}).sendReferralNotice(
    notice({ shareUrl, shareCode: "REEF42" }),
  );
  const { body, init } = calls[0]!;
  assert.equal(body.subject, "A buddy joined through your link (3 so far)");
  for (const part of [body.html, body.text]) {
    assert.ok(part.includes("So far, 3 buddies have joined through your link and confirmed their email."));
    assert.ok(part.includes("Reached: Buddy · 3 friends"));
    assert.equal(part.includes("Get the launch email 2 hours early"), false);
    assert.equal(part.includes("2 more for"), false);
    assert.equal(part.includes(shareUrl), false);
    assert.equal(part.includes("REEF42"), false);
    assert.equal(part.includes("Bonus event!"), false);
    assert.ok(part.includes(notice().statusUrl));
    assert.ok(part.includes("You can turn these emails off on your invite page."));
    assert.equal(/\{\w+\}/.test(part), false);
  }
  assert.ok(body.html.includes(`href="${notice().statusUrl}"`));
  assert.ok(body.html.includes("See my invites"));
  assert.ok(body.html.includes('lang="en"'));
  assert.deepEqual(body.to, ["referrer@example.com"]);
  assert.equal(
    (init.headers as Record<string, string>)["Idempotency-Key"],
    notice().idempotencyKey,
  );
  assert.equal(
    body.headers["List-Unsubscribe"],
    `<${notice().unsubscribeUrl}>, <mailto:help@diveroid.com?subject=unsubscribe>`,
  );
  assert.equal(body.headers["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click");
  assert.ok(body.html.includes(`href="${notice().unsubscribeUrl}"`));
  assert.equal(body.scheduled_at, undefined);
});

test("notice: crossed tiers are named, with no next-tier pitch and no (광고)", () => {
  const content = referralNoticeBody(
    notice({
      locale: "ko",
      credited: 10,
      crossed: ["team", "leader"],
      nextTier: null,
      remainingToNext: null,
    }),
    KO_FOOTER,
  );
  assert.equal(content.subject, "내 링크로 버디가 참여했어요 (지금까지 10명)");
  assert.equal(content.subject.includes("(광고)"), false);
  assert.ok(content.text.includes("달성: 다이브 팀 · 5명"));
  assert.ok(content.text.includes("달성: 다이브 리더 · 10명"));
  assert.equal(content.text.includes("계속 도전"), false);
  assert.equal(content.text.includes("남았어요"), false);
  assert.equal(content.text.includes("$149"), false);
  assert.ok(content.text.includes(KR_SENDER_BLOCK));
  assert.ok(content.text.includes(KR_OPT_OUT_LINE));
});

test("notice: no tier crossed means no reached line and no next-tier pitch", () => {
  const content = referralNoticeBody(
    notice({ credited: 2, crossed: [], nextTier: "buddy", remainingToNext: 1, shareUrl: `${ORIGIN}/r/abc12345` }),
    EN_FOOTER,
  );
  assert.equal(content.text.includes("Reached:"), false);
  assert.equal(content.text.includes("1 more for"), false);
  assert.equal(content.text.includes(`${ORIGIN}/r/`), false);
  assert.ok(content.text.includes("So far, 2 buddies have joined through your link and confirmed their email."));
});

test("notice: never carries an address or any identity, only counts", async () => {
  const { calls, impl } = capture();
  await createResendReferralMailer(ON_ENV, impl, async () => {}).sendReferralNotice(notice());
  const { html, text, subject } = calls[0]!.body;
  for (const part of [html, text, subject]) {
    // The only address is the sender's own help inbox in the footer.
    assert.equal(
      part
        .replaceAll("help@diveroid.com", "")
        .replaceAll("watchdive-primary@1x.png", "watchdive-primary-1x.png")
        .replaceAll("@media", "")
        .includes("@"),
      false,
      "no recipient or friend address",
    );
    assert.equal(part.includes("referrer@example.com"), false);
  }
});

test("notice: the mailer refuses to send with the master switch off", async () => {
  const { calls, impl } = capture();
  await assert.rejects(
    createResendReferralMailer(BASE_ENV, impl, async () => {}).sendReferralNotice(notice()),
    /switched off/,
  );
  assert.equal(calls.length, 0);
});

test("notice: provider failures are logged under their own operation, with no payload", async (t) => {
  const log = t.mock.method(console, "error", () => {});
  const { impl } = capture(403);
  await assert.rejects(
    createResendReferralMailer(ON_ENV, impl, async () => {}).sendReferralNotice(notice()),
  );
  assert.deepEqual(log.mock.calls[0]!.arguments, [
    "[watchdive] email_delivery_failed",
    { provider: "resend", operation: "referral_notice", status: 403, reason: "provider_rejected" },
  ]);
});

// --- Advertising rules: opt-out on every mail, Korean law for ko / KR --------

const KR_SENDER_BLOCK = `보내는 곳: DIVEROID LTD · help@diveroid.com · ${PHONE} · Office 12146, 182-184 High Street North, East Ham, London E6 2JA, United Kingdom`;

function assertKoreanSenderAndOptOut(body: Captured["body"]) {
  for (const part of [body.html.replace(/<[^>]+>/g, ""), body.text]) {
    assert.ok(part.includes(KR_SENDER_BLOCK), "sender block");
    assert.ok(part.includes(KR_OPT_OUT_LINE), "bilingual opt-out line");
    assert.ok(
      KR_OPT_OUT_LINE ===
        "수신을 원하지 않으시면 수신거부를 눌러 주세요. If you do not wish to receive these emails, click Unsubscribe.",
    );
  }
  // The opt-out sits after the content: the sender block ends the mail.
  assert.ok(body.text.lastIndexOf(KR_SENDER_BLOCK) > body.text.indexOf("http"));
  const oneClick = body.headers["List-Unsubscribe"].split(", ")[0].slice(1, -1);
  assert.match(oneClick, /^https:\/\/[^=]*\/unsubscribe\/u1\./);
  assert.ok(body.html.includes(`href="${oneClick}"`), "working unsubscribe link in the body");
  assert.equal(body.headers["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click");
}

function assertKoreanAdMail(body: Captured["body"]) {
  assert.ok(body.subject.startsWith(KR_AD_SUBJECT_PREFIX), body.subject);
  assert.equal(KR_AD_SUBJECT_PREFIX, "(광고) ");
  assertKoreanSenderAndOptOut(body);
}

test("Korean rules: a ko guide has (광고), the sender block and the bilingual opt-out", async () => {
  const { calls, impl } = capture();
  await createResendMailer(ON_ENV, impl, async () => {}).sendWelcome(
    welcome("ko", guideLinks("ko")),
  );
  assertKoreanAdMail(calls[0]!.body);
});

test("Korean rules: a KR signup reading English gets them too; a non-KR English mail does not", async () => {
  const kr = capture();
  await createResendMailer(ON_ENV, kr.impl, async () => {}).sendWelcome(
    welcome("en", { ...guideLinks("en"), signupCountry: "kr" }),
  );
  assertKoreanAdMail(kr.calls[0]!.body);
  assert.ok(kr.calls[0]!.body.subject.startsWith("(광고) You’re on the WatchDive waitlist"));

  const us = capture();
  await createResendMailer(ON_ENV, us.impl, async () => {}).sendWelcome(
    welcome("en", { ...guideLinks("en"), signupCountry: "US" }),
  );
  const body = us.calls[0]!.body;
  assert.equal(body.subject.startsWith("(광고)"), false);
  assert.equal(body.html.includes("보내는 곳"), false);
  assert.ok(body.text.includes("DIVEROID LTD · Office 12146, 182-184 High Street North"));
  assert.ok(body.text.includes("Unsubscribe: https://watchdive.example/unsubscribe/u1."));
});

test("Korean rules: without WATCHDIVE_SENDER_PHONE the ko/KR guide and notice are refused, nothing sent", async () => {
  const { WATCHDIVE_SENDER_PHONE: _omit, ...noPhone } = ON_ENV;
  void _omit;
  const { calls, impl } = capture();
  const mailer = createResendMailer(noPhone, impl, async () => {});
  await assert.rejects(
    mailer.sendWelcome(welcome("ko", guideLinks("ko"))),
    /WATCHDIVE_SENDER_PHONE/,
  );
  await assert.rejects(
    mailer.sendWelcome(welcome("en", { ...guideLinks("en"), signupCountry: "KR" })),
    /WATCHDIVE_SENDER_PHONE/,
  );
  const notices = createResendReferralMailer(noPhone, impl, async () => {});
  await assert.rejects(
    notices.sendReferralNotice(notice({ locale: "ko" })),
    /WATCHDIVE_SENDER_PHONE/,
  );
  await assert.rejects(
    notices.sendReferralNotice(notice({ signupCountry: "KR" })),
    /WATCHDIVE_SENDER_PHONE/,
  );
  assert.equal(calls.length, 0);
  // A non-Korean reader is unaffected by the missing phone.
  await mailer.sendWelcome(welcome("en", guideLinks("en")));
  await notices.sendReferralNotice(notice());
  assert.equal(calls.length, 2);
});

test("Korean rules: a ko notice keeps the sender and opt-out, and the subject has no (광고)", async () => {
  const { calls, impl } = capture();
  await createResendReferralMailer(ON_ENV, impl, async () => {}).sendReferralNotice(
    notice({
      locale: "ko",
      credited: 1,
      crossed: ["first"],
      nextTier: "buddy",
      remainingToNext: 2,
      unsubscribeUrl: KO_FOOTER.unsubscribeUrl,
      shareUrl: `${ORIGIN}/r/abc12345`,
    }),
  );
  const body = calls[0]!.body;
  assertKoreanSenderAndOptOut(body);
  assert.equal(body.subject, "내 링크로 버디가 참여했어요 (지금까지 1명)");
  assert.equal(body.subject.startsWith("(광고)"), false);
  assert.equal(body.text.includes("내 초대 링크 공유하기"), false);
  assert.equal(body.text.includes(`${ORIGIN}/r/`), false);
  assert.ok(body.text.includes("달성: 첫 초대 · 1명"));
});

test("Korean rules: an English notice for a KR signup also drops only the subject prefix", async () => {
  const { calls, impl } = capture();
  await createResendReferralMailer(ON_ENV, impl, async () => {}).sendReferralNotice(
    notice({ signupCountry: "KR", credited: 1, crossed: ["first"], unsubscribeUrl: KO_FOOTER.unsubscribeUrl }),
  );
  const body = calls[0]!.body;
  assertKoreanSenderAndOptOut(body);
  assert.equal(body.subject, "A buddy joined through your link (1 so far)");
  assert.equal(body.subject.includes("(광고)"), false);
});

test("no https opt-out, no Buddy mail: guide without a signing secret and notice without a link are refused", async () => {
  const { WATCHDIVE_VERIFICATION_SECRET: _s, ...noSecret } = ON_ENV;
  void _s;
  const { calls, impl } = capture();
  await assert.rejects(
    createResendMailer(noSecret, impl, async () => {}).sendWelcome(welcome("en", guideLinks("en"))),
    /https unsubscribe/,
  );
  const notices = createResendReferralMailer(ON_ENV, impl, async () => {});
  await assert.rejects(
    notices.sendReferralNotice(notice({ unsubscribeUrl: undefined })),
    /https unsubscribe/,
  );
  await assert.rejects(
    notices.sendReferralNotice(
      notice({ unsubscribeUrl: "http://watchdive.example/unsubscribe/x" }),
    ),
    /https unsubscribe/,
  );
  assert.equal(calls.length, 0);
});

test("switch off: the legacy welcome keeps its mailto-only header and no Korean additions", async () => {
  const { calls, impl } = capture();
  const { WATCHDIVE_REFERRAL_PROGRAM_ENABLED: _p, ...off } = ON_ENV;
  void _p;
  await createResendMailer(off, impl, async () => {}).sendWelcome(
    welcome("ko", { ...guideLinks("ko"), signupCountry: "KR" }),
  );
  const { body } = calls[0]!;
  assert.deepEqual(body.headers, {
    "List-Unsubscribe": "<mailto:help@diveroid.com?subject=unsubscribe>",
  });
  assert.equal(body.subject, "WatchDive 출시 알림 신청이 완료되었습니다.");
});

test("every Buddy mail in every locale: email-safe HTML, absolute https links without =, no placeholders", async () => {
  const { calls, impl } = capture();
  const mailer = createResendMailer(ON_ENV, impl, async () => {});
  const notices = createResendReferralMailer(ON_ENV, impl, async () => {});
  for (const locale of SUPPORTED_LOCALES) {
    await mailer.sendWelcome(welcome(locale, guideLinks(locale)));
    await notices.sendReferralNotice(
      notice({
        locale,
        crossed: ["first", "buddy", "team"],
        credited: 5,
        nextTier: "leader",
        remainingToNext: 5,
      }),
    );
  }
  for (const { body } of calls) {
    const { html, text } = body;
    assert.equal(/display:\s*(flex|grid)/.test(html), false, "no flex/grid");
    // The only non-Outlook stylesheet is a progressive dark-mode override;
    // every layout and light colour remains inline when a client drops it.
    assert.match(html, /@media \(prefers-color-scheme:dark\)/);
    assert.equal(/<(script|link)\b/.test(html), false);
    const images = [...html.matchAll(/<img\b[^>]*>/g)].map((match) => match[0]);
    assert.equal(images.length, 1, "one official WatchDive logo");
    assert.match(images[0], /watchdive-primary@1x\.png\?v=2\.6\.1/);
    assert.match(images[0], /alt="WatchDive"/);
    assert.ok(html.includes('role="presentation"'));
    assert.ok(html.includes(`bgcolor="${BUTTON_BG}"`), "bulletproof button cell");
    assert.ok(html.includes(`color:${BUTTON_INK};`), "button label colour");
    for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
      assert.match(href, /^https:\/\//, href);
      assert.equal(new URL(href.replaceAll("&amp;", "&")).pathname.includes("="), false, href);
    }
    for (const part of [html, text, body.subject]) assert.equal(/\{\w+\}/.test(part), false);
    for (const line of text.split("\n")) assert.ok(line.length < 998, "RFC 5322 line length");
    assert.match(body.headers["List-Unsubscribe"], /^<https:\/\/[^>]+>, <mailto:/);
    assert.equal(body.headers["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click");
    // No emoji or shouting in the subject.
    assert.equal(/\p{Extended_Pictographic}/u.test(body.subject), false);
    assert.equal(/\b[A-Z]{4,}\b/.test(body.subject.replace("WATCHDIVE", "")), false);
  }
});

// --- Opt-outs: the guide is not sent to an opted-out row ---------------------

test("switch on: a row opted out by a Launch/Reservation mail marker gets no guide", async () => {
  for (const cell of [
    { launchMail: "unsubscribed 2026-10-01T00:00:00.000Z" },
    { reservationMail: "unsubscribed 2026-10-01T00:00:00.000Z" },
  ]) {
    const env = { ...TEST_ENV, WATCHDIVE_REFERRAL_PROGRAM_ENABLED: "1" };
    const { mailer, token, deps } = confirmable(env);
    const store = deps.store as FakeLeadStore;
    const [seeded] = [...store.rows.values()];
    store.rows.set(seeded!.pageId, { ...seeded!, ...cell });
    assert.equal((await confirmVerificationService(token, deps)).status, "verified");
    assert.equal(mailer.welcomes.length, 0, JSON.stringify(cell));
    assert.equal(store.markWelcomeCalls, 0, "Welcome email stays empty");
    assert.equal(parseDueWelcome([...store.rows.values()][0]?.welcomeSchedule).kind, "absent");
    const tick = await assertIdleTick(deps, mailer);
    assert.equal(tick.examined, 0, JSON.stringify(cell));
  }
});

test("the opt-out cells are parsed from Notion into the lead and the referral row", () => {
  const page = {
    id: "page-1",
    properties: {
      Email: { type: "email", email: "diver@example.com" },
      "Ref code": { rich_text: [{ plain_text: "abc12345" }] },
      "Lead ID": { rich_text: [{ plain_text: LEAD_ID }] },
      "Launch mail": { rich_text: [{ plain_text: "unsubscribed 2026-10-01T00:00:00.000Z" }] },
      "Reservation mail": { rich_text: [{ plain_text: "unsubscribed 2026-10-02T00:00:00.000Z" }] },
    },
  };
  const lead = toLeadRecord(page)!;
  assert.equal(lead.launchMail, "unsubscribed 2026-10-01T00:00:00.000Z");
  assert.equal(lead.reservationMail, "unsubscribed 2026-10-02T00:00:00.000Z");
  const row = toReferralRow(page)!;
  assert.equal(row.launchMail, lead.launchMail);
  assert.equal(row.reservationMail, lead.reservationMail);
  assert.equal(row.leadId, LEAD_ID);
  const empty = toLeadRecord({
    id: "page-2",
    properties: { Email: { type: "email", email: "a@b.example" } },
  })!;
  assert.equal("launchMail" in empty, false);
});

test("sender phone: the owner's number is accepted as written; junk or blank is not", () => {
  assert.equal(
    readSenderPhone({ WATCHDIVE_SENDER_PHONE: " +82 10-6517-6232 " }),
    "+82 10-6517-6232",
  );
  for (const bad of [undefined, "", "TBD", "<script>", "+82"]) {
    assert.equal(readSenderPhone({ WATCHDIVE_SENDER_PHONE: bad }), undefined, String(bad));
  }
});

// --- Opt-outs on ANY row of the address --------------------------------------

function confirmableWithSibling(
  sibling: Record<string, unknown>,
  siblingEmail = "diver@example.com",
) {
  const env = { ...TEST_ENV, WATCHDIVE_REFERRAL_PROGRAM_ENABLED: "1" };
  const setup = confirmable(env);
  const store = setup.deps.store as FakeLeadStore;
  const [own] = [...store.rows.values()];
  // An older row of the same inbox (a second signup), seeded without
  // replacing the canonical lookup that confirmation uses.
  store.rows.set("sibling-page", {
    ...own!,
    pageId: "sibling-page",
    email: siblingEmail,
    leadId: "",
    status: "verified",
    emailVerified: true,
    ...sibling,
  });
  return { ...setup, store };
}

test("switch on: an opt-out marker on ANOTHER row of the same address stops the guide", async () => {
  for (const sibling of [
    { launchMail: "unsubscribed 2026-10-01T00:00:00.000Z" },
    { reservationMail: "unsubscribed 2026-10-01T00:00:00.000Z" },
    { status: "unsubscribed" },
  ]) {
    const { mailer, token, deps, store } = confirmableWithSibling(sibling);
    assert.equal((await confirmVerificationService(token, deps)).status, "verified");
    assert.equal(mailer.welcomes.length, 0, JSON.stringify(sibling));
    assert.equal(store.markWelcomeCalls, 0, "Welcome email stays empty");
    assert.equal(parseDueWelcome([...store.rows.values()][0]?.welcomeSchedule).kind, "absent");
    const tick = await assertIdleTick(deps, mailer);
    assert.equal(tick.examined, 0, JSON.stringify(sibling));
  }
});

test("switch on: the address match is the notices' inbox key (Gmail dots/plus fold, other domains exact)", async () => {
  // Gmail: d.iver+x@googlemail.com is the same inbox as diver@gmail.com.
  {
    const env = { ...TEST_ENV, WATCHDIVE_REFERRAL_PROGRAM_ENABLED: "1" };
    const setup = confirmable(env);
    const store = setup.deps.store as FakeLeadStore;
    const [own] = [...store.rows.values()];
    store.rows.set(own!.pageId, { ...own!, email: "diver@gmail.com" });
    store.rows.set("sib", {
      ...own!,
      pageId: "sib",
      email: "d.iver+x@googlemail.com",
      leadId: "",
      launchMail: "unsubscribed 2026-10-01T00:00:00.000Z",
    });
    assert.equal((await confirmVerificationService(setup.token, setup.deps)).status, "verified");
    assert.equal(setup.mailer.welcomes.length, 0, "gmail alias opt-out holds");
    assert.equal(setup.deps.store.markWelcomeCalls, 0);
    assert.equal(parseDueWelcome(setup.deps.store.rows.get(own!.pageId)?.welcomeSchedule).kind, "absent");
    const tick = await assertIdleTick(setup.deps, setup.mailer);
    assert.equal(tick.examined, 0, "gmail alias opt-out holds at the tick");
  }
  // Elsewhere a +tag is a different address for opt-outs, as in notices.ts.
  {
    const { mailer, token, deps } = confirmableWithSibling(
      { launchMail: "unsubscribed 2026-10-01T00:00:00.000Z" },
      "diver+news@example.com",
    );
    assert.equal((await confirmVerificationService(token, deps)).status, "verified");
    assert.equal(mailer.welcomes.length, 0);
    const due = parseDueWelcome([...deps.store.rows.values()][0]?.welcomeSchedule);
    assert.equal(due.kind, "due");
    if (due.kind !== "due") return;
    assert.equal(due.mode, "guide");
    await releaseWelcome(deps, mailer);
    assert.ok(mailer.welcomes[0]!.statusUrl);
  }
});

test("switch on: a clean sibling row does not block, and a failed lookup fails closed", async () => {
  const clean = confirmableWithSibling({});
  assert.equal((await confirmVerificationService(clean.token, clean.deps)).status, "verified");
  assert.equal(clean.store.listByAddressCalls, 1);
  assert.equal(clean.mailer.welcomes.length, 0);
  const cleanDue = parseDueWelcome([...clean.store.rows.values()][0]?.welcomeSchedule);
  assert.equal(cleanDue.kind, "due");
  if (cleanDue.kind !== "due") return;
  assert.equal(cleanDue.mode, "guide");
  await releaseWelcome(clean.deps, clean.mailer);
  assert.ok(clean.mailer.welcomes[0]!.statusUrl);
  assert.equal(clean.store.listByAddressCalls, 2);

  const failing = confirmableWithSibling({});
  failing.store.failListByAddress = true;
  assert.equal((await confirmVerificationService(failing.token, failing.deps)).status, "verified");
  assert.equal(failing.mailer.welcomes.length, 0, "no guide without a complete opt-out check");
  assert.equal(failing.store.markWelcomeCalls, 0);
  assert.equal(parseDueWelcome([...failing.store.rows.values()][0]?.welcomeSchedule).kind, "absent");
  const failingTick = await assertIdleTick(failing.deps, failing.mailer);
  assert.equal(failingTick.examined, 0);

  // A store without the lookup at all: no guide either.
  const bare = confirmableWithSibling({});
  (bare.store as { listByAddress?: unknown }).listByAddress = undefined;
  assert.equal((await confirmVerificationService(bare.token, bare.deps)).status, "verified");
  assert.equal(bare.mailer.welcomes.length, 0);
  assert.equal(bare.store.markWelcomeCalls, 0);
  assert.equal(parseDueWelcome([...bare.store.rows.values()][0]?.welcomeSchedule).kind, "absent");
  const bareTick = await assertIdleTick(bare.deps, bare.mailer);
  assert.equal(bareTick.examined, 0);
});

test("switch off: the legacy welcome never consults other rows (byte-identical legacy path)", async () => {
  const { mailer, token, deps } = confirmable(TEST_ENV);
  const store = deps.store as FakeLeadStore;
  const [own] = [...store.rows.values()];
  store.rows.set("sib", {
    ...own!,
    pageId: "sib",
    leadId: "",
    launchMail: "unsubscribed 2026-10-01T00:00:00.000Z",
  });
  assert.equal((await confirmVerificationService(token, deps)).status, "verified");
  assert.equal(mailer.welcomes.length, 0);
  assert.equal(store.listByAddressCalls, 0);
  const due = parseDueWelcome([...store.rows.values()][0]?.welcomeSchedule);
  assert.equal(due.kind, "due");
  if (due.kind !== "due") return;
  assert.equal(due.mode, "legacy");
  await releaseWelcome(deps, mailer);
  assert.equal(store.listByAddressCalls, 0);
  assert.equal("statusUrl" in mailer.welcomes[0]!, false);
});

test("the Notion store lists an address by canonical email or exact title, fully paged", async () => {
  const { createNotionLeadStore } = await import("../src/lib/verification/notionLead.ts");
  const calls: { method: string; path: string; body: any }[] = [];
  const pages = [
    {
      results: [{ id: "p1", properties: { Email: { title: [{ plain_text: "a@x.example" }] } } }],
      has_more: true,
      next_cursor: "c1",
    },
    {
      results: [{ id: "p2", properties: { Email: { title: [{ plain_text: "a@x.example" }] } } }],
      has_more: false,
    },
  ];
  const store = createNotionLeadStore(async (method, path, body) => {
    calls.push({ method, path, body });
    return pages.shift() ?? {};
  }, "db1");
  const rows = await store.listByAddress!("a@x.example", "A@x.example");
  assert.deepEqual(
    rows.map((r) => r.pageId),
    ["p1", "p2"],
  );
  assert.equal(calls.length, 2);
  assert.equal(calls[0]!.path, "databases/db1/query");
  const or = calls[0]!.body.filter.or as Record<string, unknown>[];
  assert.ok(or.some((c) => (c as any).property === "Canonical email"));
  assert.ok(
    or.some(
      (c) =>
        JSON.stringify(c) ===
        JSON.stringify({ property: "Email", title: { equals: "A@x.example" } }),
    ),
  );
  assert.equal(calls[1]!.body.start_cursor, "c1");

  // Beyond the page bound it throws rather than return a partial list.
  const endless = createNotionLeadStore(
    async () => ({ results: [], has_more: true, next_cursor: "n" }),
    "db1",
  );
  await assert.rejects(endless.listByAddress!("a@x.example", "a@x.example"));
});

// --- Buttons in forced dark mode -----------------------------------------------

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
test("Buddy buttons use Surface Blue with dark ink and explicit dark-mode protection", () => {
  assert.equal(BUTTON_BG, "#36A9E1");
  assert.equal(BUTTON_INK, "#1a1238");
  assert.ok(contrast(BUTTON_INK, BUTTON_BG) >= 4.5);
  const html = referralNoticeBody({ locale: "en", credited: 3, crossed: ["buddy"], nextTier: "team", remainingToNext: 2, statusUrl: "https://watchdive.example/buddy#fake" }, { korean: false, unsubscribeUrl: "https://watchdive.example/unsubscribe/fake" }).html;
  assert.ok(html.includes(`.mail-accent{background-color:${BUTTON_BG}!important;color:${BUTTON_INK}!important;}`));
  assert.ok(html.includes(`-webkit-text-fill-color:${BUTTON_INK}!important`));
});

test("the legacy welcome uses the WatchDive brutal shell and one cyan action", async () => {
  const { calls, impl } = capture();
  await createResendMailer(BASE_ENV, impl, async () => {}).sendWelcome(welcome("en"));
  const html = calls[0]!.body.html as string;
  assert.equal(html.includes("background:#0ea5e9"), false);
  assert.equal(html.includes("border-radius"), false);
  assert.ok(html.includes(BUTTON_BG));
  assert.ok(html.includes('alt="WatchDive"'));
  assert.equal((html.match(/<a\b/g) ?? []).length, 1);
});

test("welcome code resolver is ON-only, verified-row scoped and best effort", async () => {
  for (const enabled of [false, true]) {
    for (const fails of [false, true]) {
      const setup = confirmable({ ...TEST_ENV, WATCHDIVE_REFERRAL_PROGRAM_ENABLED: enabled ? "1" : "0" });
      const calls: string[] = [];
      const deps = { ...setup.deps, resolveWelcomeShareCode: async (refCode: string) => {
        calls.push(refCode);
        assert.equal([...setup.deps.store.rows.values()][0].emailVerified, true);
        if (fails) throw new Error("fake unavailable");
        return "REEF42";
      }};
      assert.equal((await confirmVerificationService(setup.token, deps)).status, "verified");
      assert.deepEqual(calls, []);
      const due = parseDueWelcome([...setup.deps.store.rows.values()][0]?.welcomeSchedule);
      assert.equal(due.kind, "due");
      if (due.kind !== "due") return;
      assert.equal(due.mode, enabled ? "guide" : "legacy");
      await releaseWelcome(deps, setup.mailer, deps.resolveWelcomeShareCode);
      assert.deepEqual(calls, enabled ? ["abc12345"] : []);
      assert.equal(setup.mailer.welcomes[0].shareCode, enabled && !fails ? "REEF42" : undefined);
    }
  }
});

test("welcome sender renders the supplied public code only in the ON guide", async () => {
  for (const locale of SUPPORTED_LOCALES) {
    for (const enabled of [false, true]) {
      const { calls, impl } = capture();
      await createResendMailer(enabled ? ON_ENV : BASE_ENV, impl, async () => {}).sendWelcome(
        welcome(locale, { ...guideLinks(locale), shareCode: "REEF42" }),
      );
      assert.equal(calls[0].body.text.includes("REEF42"), enabled);
      assert.equal(calls[0].body.html.includes("REEF42"), enabled);
    }
  }
});

test("a signed confirmation without a marketing choice schedules a welcome only for absent or granted consent", async () => {
  const cases = [
    { cell: undefined, after: undefined, schedules: true },
    { cell: EMAIL_MARKETING_CONSENT_DECLINED, after: EMAIL_MARKETING_CONSENT_DECLINED, schedules: false },
    {
      cell: EMAIL_MARKETING_CONSENT_PENDING_GRANTED,
      after: EMAIL_MARKETING_CONSENT_PENDING_GRANTED,
      schedules: false,
    },
    {
      cell: EMAIL_MARKETING_CONSENT_PENDING_DECLINED,
      after: EMAIL_MARKETING_CONSENT_DECLINED,
      schedules: false,
    },
    { cell: "WD-EMAIL-MARKETING-CONSENT-V1:other", after: "WD-EMAIL-MARKETING-CONSENT-V1:other", schedules: false },
    { cell: EMAIL_MARKETING_CONSENT_GRANTED, after: EMAIL_MARKETING_CONSENT_GRANTED, schedules: true },
  ];
  for (const enabled of [false, true]) {
    for (const item of cases) {
      const env = {
        ...TEST_ENV,
        ...(enabled
          ? { WATCHDIVE_REFERRAL_PROGRAM_ENABLED: "1", WATCHDIVE_SENDER_PHONE: PHONE }
          : {}),
      };
      const setup = confirmable(env, "en");
      const [seeded] = [...setup.deps.store.rows.values()];
      setup.deps.store.rows.set(seeded!.pageId, { ...seeded!, emailMarketingConsent: item.cell });
      assert.equal((await confirmVerificationService(setup.token, setup.deps)).status, "verified", item.cell);
      const row = [...setup.deps.store.rows.values()][0]!;
      assert.equal(row.emailMarketingConsent, item.after, `${enabled}:${item.cell}`);
      assert.equal(setup.mailer.welcomes.length, 0);
      if (!item.schedules) {
        assert.equal(parseDueWelcome(row.welcomeSchedule).kind, "absent", item.cell);
        assert.equal(row.welcomeAt, undefined, item.cell);
        assert.equal(setup.deps.store.markWelcomeCalls, 0, item.cell);
        const tick = await assertIdleTick(setup.deps, setup.mailer);
        assert.equal(tick.examined, 0, item.cell);
      } else {
        assert.equal(parseDueWelcome(row.welcomeSchedule).kind, "due", item.cell);
        await releaseWelcome(setup.deps, setup.mailer);
        assert.equal(setup.mailer.welcomes[0]!.deliverAt, "now");
        assert.equal(setup.mailer.welcomes[0]!.welcomeBody, enabled ? "guide" : "legacy");
      }
    }
  }
});

test("a stored due welcome is skipped when the row opts out or declines before the tick", async () => {
  const changes = [
    { launchMail: "unsubscribed 2026-10-01T00:00:00.000Z" },
    { reservationMail: "unsubscribed 2026-10-01T00:00:00.000Z" },
    { emailMarketingConsent: EMAIL_MARKETING_CONSENT_DECLINED },
  ];
  for (const enabled of [false, true]) {
    for (const change of changes) {
      const env = {
        ...TEST_ENV,
        ...(enabled
          ? { WATCHDIVE_REFERRAL_PROGRAM_ENABLED: "1", WATCHDIVE_SENDER_PHONE: PHONE }
          : {}),
      };
      const setup = confirmable(env, "en");
      assert.equal((await confirmVerificationService(setup.token, setup.deps)).status, "verified");
      const pageId = [...setup.deps.store.rows.keys()][0]!;
      const queued = setup.deps.store.rows.get(pageId)!;
      const due = parseDueWelcome(queued.welcomeSchedule);
      assert.equal(due.kind, "due");
      if (due.kind !== "due") return;
      const welcomeAt = queued.welcomeAt;
      assert.ok(welcomeAt, "the due date stays for a later refusal");
      const early = await tickAt(setup.deps, setup.mailer, due.dueAtMs - 1);
      assert.equal(early.examined, 0);
      assert.equal(early.sent, 0);
      assert.equal(setup.mailer.welcomes.length, 0);
      const current = setup.deps.store.rows.get(pageId)!;
      setup.deps.store.rows.set(pageId, { ...current, ...change });
      const skipped = await tickAt(setup.deps, setup.mailer, due.dueAtMs);
      assert.equal(skipped.sent, 0, JSON.stringify(change));
      assert.equal(skipped.skipped, 1, JSON.stringify(change));
      assert.equal(setup.mailer.welcomes.length, 0, JSON.stringify(change));
      assert.equal(setup.mailer.cancels.length, 0, "a due cell has no provider id to cancel");
      const after = setup.deps.store.rows.get(pageId)!;
      assert.equal(after.welcomeSchedule, DUE_WELCOME_SKIPPED);
      assert.equal(after.welcomeAt, welcomeAt, "the welcome date is kept");
      const again = await tickAt(setup.deps, setup.mailer, due.dueAtMs);
      assert.equal(again.examined, 0, "a skipped cell is not selected again");
      assert.equal(again.sent, 0);
      assert.equal(setup.mailer.welcomes.length, 0);
    }
  }
});

test("due tick HTTP body matches the historical scheduled welcome except scheduled_at is absent", async () => {
  for (const guide of [false, true]) {
    const env = {
      ...TEST_ENV,
      ...BASE_ENV,
      ...(guide
        ? { WATCHDIVE_REFERRAL_PROGRAM_ENABLED: "1", WATCHDIVE_SENDER_PHONE: PHONE }
        : {}),
    };
    const setup = confirmable(env, guide ? "ko" : "en");
    assert.equal((await confirmVerificationService(setup.token, setup.deps)).status, "verified");
    const due = parseDueWelcome([...setup.store.rows.values()][0]?.welcomeSchedule);
    assert.equal(due.kind, "due");
    if (due.kind !== "due") return;
    assert.equal(due.mode, guide ? "guide" : "legacy");
    const seen: WelcomeMail[] = [];
    const { calls, impl } = capture();
    const resend = createResendMailer(env, impl, async () => {});
    const wire = {
      async send() {},
      async sendWelcome(input: WelcomeMail) {
        seen.push(input);
        return resend.sendWelcome(input);
      },
    };
    const early = await runDueWelcomes({
      store: setup.deps.store,
      mailer: wire,
      env,
      now: () => new Date(due.dueAtMs - 1),
      dryRun: false,
    });
    assert.equal(early.sent, 0);
    assert.equal(early.examined, 0);
    assert.equal(calls.length, 0, "before the due instant Resend is not called");
    const sent = await runDueWelcomes({
      store: setup.deps.store,
      mailer: wire,
      env,
      now: () => new Date(due.dueAtMs),
      dryRun: false,
    });
    assert.equal(sent.sent, 1);
    assert.equal(calls.length, 1);
    assert.equal(seen.length, 1);
    assert.equal(seen[0]!.deliverAt, "now");
    assert.equal(seen[0]!.scheduledAt, new Date(due.dueAtMs).toISOString());
    assert.equal(seen[0]!.welcomeBody, guide ? "guide" : "legacy");
    const raw = String(calls[0]!.init.body);
    assert.equal(calls[0]!.body.scheduled_at, undefined);
    assert.equal(
      (calls[0]!.init.headers as Record<string, string>)["Idempotency-Key"],
      `watchdive-welcome-${LEAD_ID}`,
    );
    const historical = capture();
    const { deliverAt: _omit, ...scheduled } = seen[0]!;
    await createResendMailer(env, historical.impl, async () => {}).sendWelcome(scheduled);
    assert.equal(historical.calls.length, 1);
    assert.equal(historical.calls[0]!.body.scheduled_at, seen[0]!.scheduledAt);
    assert.equal(withScheduledAt(raw, seen[0]!.scheduledAt), String(historical.calls[0]!.init.body));
    const again = await runDueWelcomes({
      store: setup.deps.store,
      mailer: wire,
      env,
      now: () => new Date(due.dueAtMs),
      dryRun: false,
    });
    assert.equal(again.sent, 0);
    assert.equal(again.examined, 0);
    assert.equal(calls.length, 1, "a repeat tick does not send another HTTP request");
    assert.equal(parseDueWelcome(setup.store.rows.values().next().value?.welcomeSchedule).kind, "sent");
  }
});
