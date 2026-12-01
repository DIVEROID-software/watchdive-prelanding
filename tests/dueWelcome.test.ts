// First-party due welcome. Fixtures only: no network and no customer row.
import assert from "node:assert/strict";
import { test } from "node:test";

import { canonicalEmail } from "../src/lib/api/abuse.ts";
import { BUDDY_GUIDE_DELAY_MS, WELCOME_DELAY_MS } from "../src/lib/verification/contracts.ts";
import {
  DUE_WELCOME_CLAIM_HOLD_MS,
  DUE_WELCOME_FAILED,
  DUE_WELCOME_SKIPPED,
  dueWelcomeCell,
  parseDueWelcome,
  runDueWelcomes,
} from "../src/lib/verification/dueWelcome.ts";
import {
  EMAIL_MARKETING_CONSENT_DECLINED,
  EMAIL_MARKETING_CONSENT_GRANTED,
  EMAIL_MARKETING_CONSENT_PENDING_GRANTED,
} from "../src/lib/verification/emailMarketingConsent.ts";
import { createResendMailer } from "../src/lib/verification/resend.ts";
import {
  confirmVerificationService,
  requestVerificationService,
} from "../src/lib/verification/service.ts";
import { welcomeScheduleCell } from "../src/lib/verification/welcomeSchedule.ts";
import {
  FakeLeadStore,
  FakeMailer,
  leadIdFactory,
  TEST_ENV,
  TEST_ORIGIN,
  TEST_SECRET,
} from "./helpers/fakes.ts";

const NOW = Date.parse("2026-08-01T00:00:00.000Z");
const EMAIL = "diver@example.com";
const LEAD = "aaaaaaaa-bbbb-4ccc-8ddd-0000000000aa";

function harness(env: Record<string, string> = TEST_ENV) {
  const store = new FakeLeadStore();
  const mailer = new FakeMailer();
  let clock = new Date(NOW);
  const deps = () => ({
    store,
    mailer,
    env,
    now: () => clock,
    leadId: leadIdFactory(),
    refCode: () => "abcd1234",
    sleep: async () => {},
    dispatchVerifiedLead: async () => {},
  });
  return {
    store,
    mailer,
    env,
    deps,
    at: () => clock,
    advance(ms: number) {
      clock = new Date(clock.getTime() + ms);
    },
  };
}

function submit(choice?: boolean, locale?: "en" | "ko" | "fr") {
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

async function grant(box: ReturnType<typeof harness>, locale?: "en" | "ko" | "fr") {
  await requestVerificationService(submit(true, locale), box.deps());
  const confirmed = await confirmVerificationService(box.mailer.sent[0]!.token, box.deps());
  assert.equal(confirmed.status, "verified");
  return [...box.store.rows.values()][0]!;
}

function dueRun(
  box: ReturnType<typeof harness>,
  extra: { dryRun?: boolean; resolveShareCode?: (refCode: string) => Promise<string | null> } = {},
) {
  return runDueWelcomes({
    store: box.store,
    mailer: box.mailer,
    env: box.env,
    now: () => box.at(),
    dryRun: extra.dryRun ?? false,
    resolveShareCode: extra.resolveShareCode,
  });
}

test("the due cell round-trips locales that contain a hyphen", () => {
  for (const locale of ["zh-CN", "pt-BR", "en"] as const) {
    const due = dueWelcomeCell({ kind: "due", dueAtMs: NOW, mode: "guide", locale });
    assert.deepEqual(parseDueWelcome(due), { kind: "due", dueAtMs: NOW, mode: "guide", locale });
    const claimed = dueWelcomeCell({
      kind: "claimed",
      dueAtMs: NOW,
      mode: "legacy",
      locale,
      claimedAtMs: NOW + 5,
    });
    assert.equal(parseDueWelcome(claimed).kind, "claimed");
  }
  assert.equal(parseDueWelcome(undefined).kind, "absent");
  assert.equal(parseDueWelcome(welcomeScheduleCell("scheduled", "msg_old")).kind, "other");
  assert.equal(parseDueWelcome(DUE_WELCOME_SKIPPED).kind, "skipped");
  assert.equal(parseDueWelcome(`${DUE_WELCOME_FAILED}`).kind, "failed");
  assert.equal(parseDueWelcome("WD-WELCOME-DUE-V1:due:nope:legacy:en").kind, "unrecognised");
});

test("a grant records the 24 hour due cell and does not send until that instant", async () => {
  const box = harness();
  const row = await grant(box);
  assert.equal(box.mailer.welcomes.length, 0);
  assert.equal(box.mailer.cancels.length, 0);
  const due = parseDueWelcome(row.welcomeSchedule);
  assert.equal(due.kind, "due");
  if (due.kind !== "due") return;
  assert.equal(due.mode, "legacy");
  assert.equal(due.locale, "en");
  assert.equal(due.dueAtMs, NOW + WELCOME_DELAY_MS);
  assert.equal(row.welcomeAt, new Date(due.dueAtMs).toISOString());

  box.advance(WELCOME_DELAY_MS - 1);
  const early = await dueRun(box);
  assert.equal(early.sent, 0);
  assert.equal(box.mailer.welcomes.length, 0);
  assert.equal(parseDueWelcome([...box.store.rows.values()][0]?.welcomeSchedule).kind, "due");

  box.advance(1);
  const sent = await dueRun(box);
  assert.equal(sent.sent, 1);
  assert.equal(box.mailer.welcomes.length, 1);
  const welcome = box.mailer.welcomes[0]!;
  assert.equal(welcome.to, EMAIL);
  assert.equal(welcome.leadId, row.leadId);
  assert.equal(welcome.deliverAt, "now");
  assert.equal(welcome.welcomeBody, "legacy");
  assert.equal(welcome.scheduledAt, new Date(NOW + WELCOME_DELAY_MS).toISOString());
  assert.equal("statusUrl" in welcome, false);
  assert.equal(parseDueWelcome([...box.store.rows.values()][0]?.welcomeSchedule).kind, "sent");

  const again = await dueRun(box);
  assert.equal(again.sent, 0);
  assert.equal(box.mailer.welcomes.length, 1);
});

test("a confirmed decline skips the due welcome and never asks Resend to cancel", async () => {
  const box = harness();
  await grant(box, "fr");
  assert.equal(parseDueWelcome([...box.store.rows.values()][0]?.welcomeSchedule).kind, "due");
  box.advance(61_000);
  await requestVerificationService(submit(false, "fr"), box.deps());
  const declined = await confirmVerificationService(box.mailer.sent.at(-1)!.token, box.deps());
  assert.equal(declined.status, "already_verified");
  const row = [...box.store.rows.values()][0];
  assert.equal(row?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);
  assert.equal(row?.welcomeSchedule, DUE_WELCOME_SKIPPED);
  assert.equal(box.mailer.cancels.length, 0);
  box.advance(WELCOME_DELAY_MS);
  const run = await dueRun(box);
  assert.equal(run.sent, 0);
  assert.equal(box.mailer.welcomes.length, 0);
});

test("pending consent does not record or send a welcome", async () => {
  const box = harness();
  await requestVerificationService(submit(undefined), box.deps());
  const row = [...box.store.rows.values()][0]!;
  box.store.rows.set(row.pageId, {
    ...row,
    emailMarketingConsent: EMAIL_MARKETING_CONSENT_PENDING_GRANTED,
  });
  const confirmed = await confirmVerificationService(box.mailer.sent[0]!.token, box.deps());
  assert.equal(confirmed.status, "verified");
  assert.equal(box.mailer.welcomes.length, 0);
  assert.equal([...box.store.rows.values()][0]?.welcomeSchedule, undefined);
  assert.equal([...box.store.rows.values()][0]?.welcomeAt, undefined);
});

test("an unknown provider ack stays claimed as uncertain and retries the same lead key", async () => {
  const box = harness();
  const row = await grant(box);
  box.advance(WELCOME_DELAY_MS);
  let calls = 0;
  box.mailer.sendWelcome = async (input) => {
    calls += 1;
    box.mailer.welcomes.push(input);
    if (calls === 1) throw new Error(`Resend down ${input.to} ${input.leadId}`);
    return { id: "msg_retry_ok" };
  };
  const logged: string[] = [];
  const write = console.error;
  console.error = (...args: unknown[]) => {
    logged.push(args.map((part) => (typeof part === "string" ? part : JSON.stringify(part))).join(" "));
  };
  try {
    const first = await dueRun(box);
    assert.equal(first.uncertain, 1);
    assert.equal(first.sent, 0);
    const uncertain = parseDueWelcome([...box.store.rows.values()][0]?.welcomeSchedule);
    assert.equal(uncertain.kind, "uncertain");
    if (uncertain.kind === "uncertain") {
      assert.equal(uncertain.mode, "legacy");
      assert.equal(uncertain.dueAtMs, NOW + WELCOME_DELAY_MS);
    }
    const second = await dueRun(box);
    assert.equal(second.sent, 1);
    assert.equal(parseDueWelcome([...box.store.rows.values()][0]?.welcomeSchedule).kind, "sent");
    const third = await dueRun(box);
    assert.equal(third.sent, 0);
  } finally {
    console.error = write;
  }
  assert.equal(calls, 2);
  assert.equal(box.mailer.welcomes[0]?.leadId, row.leadId);
  assert.equal(box.mailer.welcomes[1]?.leadId, row.leadId);
  assert.equal(box.mailer.welcomes[0]?.welcomeBody, box.mailer.welcomes[1]?.welcomeBody);
  const dump = logged.join("\n");
  assert.equal(dump.includes(EMAIL), false);
  assert.equal(dump.includes(row.leadId), false);
  assert.equal(dump.includes("msg_retry_ok"), false);
});

test("a missing provider id stays uncertain and a 422 reject is not retried", async () => {
  const box = harness();
  await grant(box);
  box.advance(WELCOME_DELAY_MS);
  box.mailer.sendWelcome = async (input) => {
    box.mailer.welcomes.push(input);
    return { id: "" };
  };
  const missing = await dueRun(box);
  assert.equal(missing.uncertain, 1);
  assert.equal(box.mailer.welcomes.length, 1);

  const rejected = harness();
  await grant(rejected);
  rejected.advance(WELCOME_DELAY_MS);
  let fetches = 0;
  const mailer = createResendMailer(
    { ...TEST_ENV, RESEND_API_KEY: "re_test_key" },
    (async () => {
      fetches += 1;
      return new Response(JSON.stringify({ name: "validation_error", message: rejected.mailer.welcomes[0]?.to ?? "" }), {
        status: 422,
      });
    }) as typeof fetch,
    async () => {},
  );
  const first = await runDueWelcomes({
    store: rejected.store,
    mailer,
    env: { ...TEST_ENV, RESEND_API_KEY: "re_test_key" },
    now: () => rejected.at(),
    dryRun: false,
  });
  assert.equal(first.failed, 1);
  assert.equal([...rejected.store.rows.values()][0]?.welcomeSchedule, DUE_WELCOME_FAILED);
  const second = await runDueWelcomes({
    store: rejected.store,
    mailer,
    env: { ...TEST_ENV, RESEND_API_KEY: "re_test_key" },
    now: () => rejected.at(),
    dryRun: false,
  });
  assert.equal(second.examined, 0);
  assert.equal(fetches, 1);
});

test("a provider 401 stays uncertain and the retry uses the same idempotency key", async () => {
  const box = harness();
  const row = await grant(box);
  box.advance(WELCOME_DELAY_MS);
  const keys: string[] = [];
  let status = 401;
  const mailer = createResendMailer(
    { ...TEST_ENV, RESEND_API_KEY: "re_test_key" },
    (async (_url: string | URL, init?: RequestInit) => {
      keys.push(String(new Headers(init?.headers).get("Idempotency-Key")));
      const body = String(init?.body ?? "");
      assert.equal(body.includes("scheduled_at"), false);
      assert.equal(body.includes(EMAIL), true);
      const current = status;
      status = 200;
      if (current === 401) {
        return new Response(JSON.stringify({ name: "restricted_api_key", message: "send only" }), {
          status: 401,
        });
      }
      return new Response(JSON.stringify({ id: "msg_after_401" }), { status: 200 });
    }) as typeof fetch,
    async () => {},
  );
  const logged: string[] = [];
  const write = console.error;
  console.error = (...args: unknown[]) => {
    logged.push(args.map((part) => (typeof part === "string" ? part : JSON.stringify(part))).join(" "));
  };
  try {
    const first = await runDueWelcomes({
      store: box.store,
      mailer,
      env: box.env,
      now: () => box.at(),
      dryRun: false,
    });
    assert.equal(first.uncertain, 1);
    const second = await runDueWelcomes({
      store: box.store,
      mailer,
      env: box.env,
      now: () => box.at(),
      dryRun: false,
    });
    assert.equal(second.sent, 1);
  } finally {
    console.error = write;
  }
  assert.deepEqual(keys, [`watchdive-welcome-${row.leadId}`, `watchdive-welcome-${row.leadId}`]);
  const dump = logged.join("\n");
  assert.equal(dump.includes(EMAIL), false);
  assert.equal(dump.includes("re_test_key"), false);
  assert.equal(dump.includes(row.leadId), false);
});

test("historic schedule ids and date-only rows are not selected", async () => {
  const store = new FakeLeadStore();
  store.seed({
    email: "old@example.com",
    canonical: "old@example.com",
    pageId: "old",
    leadId: "aaaaaaaa-bbbb-4ccc-8ddd-0000000000bb",
    status: "verified",
    emailVerified: true,
    welcomeAt: "2026-07-01T00:00:00.000Z",
    welcomeSchedule: welcomeScheduleCell("scheduled", "msg_historic"),
    emailMarketingConsent: EMAIL_MARKETING_CONSENT_GRANTED,
  });
  store.seed({
    email: "date@example.com",
    canonical: "date@example.com",
    pageId: "date-only",
    leadId: "aaaaaaaa-bbbb-4ccc-8ddd-0000000000cc",
    status: "verified",
    emailVerified: true,
    welcomeAt: "2026-07-02T00:00:00.000Z",
  });
  store.seed({
    email: "due@example.com",
    canonical: "due@example.com",
    pageId: "due",
    leadId: LEAD,
    refCode: "abcd1234",
    status: "verified",
    emailVerified: true,
    welcomeAt: new Date(NOW).toISOString(),
    welcomeSchedule: dueWelcomeCell({ kind: "due", dueAtMs: NOW, mode: "legacy", locale: "en" }),
    emailMarketingConsent: EMAIL_MARKETING_CONSENT_GRANTED,
  });
  const found = await store.findDueWelcomes({
    limit: 20,
    dueOnOrBefore: new Date(NOW).toISOString(),
  });
  assert.deepEqual(found.map((row) => row.pageId), ["due"]);
  const mailer = new FakeMailer();
  const summary = await runDueWelcomes({
    store,
    mailer,
    env: TEST_ENV,
    now: () => new Date(NOW),
    dryRun: false,
  });
  assert.equal(summary.sent, 1);
  assert.equal(mailer.welcomes.length, 1);
  assert.equal(mailer.welcomes[0]?.to, "due@example.com");
  assert.equal(store.rows.get("old")?.welcomeSchedule, welcomeScheduleCell("scheduled", "msg_historic"));
});

test("an immediate send omits scheduled_at and keeps the scheduled body", async () => {
  const bodies: Array<Record<string, unknown>> = [];
  const keys: string[] = [];
  const fetchImpl = (async (_url: string | URL, init?: RequestInit) => {
    keys.push(String(new Headers(init?.headers).get("Idempotency-Key")));
    bodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
    return new Response(JSON.stringify({ id: `msg_${bodies.length}` }), { status: 200 });
  }) as typeof fetch;
  const scheduledAt = "2026-08-02T00:00:00.000Z";
  const mail = {
    to: EMAIL,
    refCode: "abcd1234",
    leadId: LEAD,
    publicOrigin: TEST_ORIGIN,
    scheduledAt,
    locale: "en" as const,
  };
  const env = { ...TEST_ENV, RESEND_API_KEY: "re_test_key" };
  await createResendMailer(env, fetchImpl, async () => {}).sendWelcome(mail);
  await createResendMailer(env, fetchImpl, async () => {}).sendWelcome({ ...mail, deliverAt: "now" });
  assert.equal(bodies[0]?.scheduled_at, scheduledAt);
  assert.equal(bodies[1]?.scheduled_at, undefined);
  assert.equal(bodies[0]?.subject, bodies[1]?.subject);
  assert.equal(bodies[0]?.text, bodies[1]?.text);
  assert.equal(bodies[0]?.html, bodies[1]?.html);
  assert.deepEqual(keys, [`watchdive-welcome-${LEAD}`, `watchdive-welcome-${LEAD}`]);
  assert.equal(JSON.stringify(bodies[1]).includes(EMAIL) , true);
});

test("the guide is due in 30 minutes and stays the guide if the switch is later off", async () => {
  const env = { ...TEST_ENV, WATCHDIVE_REFERRAL_PROGRAM_ENABLED: "1" };
  const box = harness(env);
  const row = await grant(box, "en");
  const due = parseDueWelcome(row.welcomeSchedule);
  assert.equal(due.kind, "due");
  if (due.kind !== "due") return;
  assert.equal(due.mode, "guide");
  assert.equal(due.dueAtMs, NOW + BUDDY_GUIDE_DELAY_MS);
  box.advance(BUDDY_GUIDE_DELAY_MS - 1);
  assert.equal((await dueRun(box)).sent, 0);
  box.advance(1);
  box.env = { ...TEST_ENV };
  const sent = await dueRun(box);
  assert.equal(sent.sent, 1);
  assert.equal(box.mailer.welcomes[0]?.welcomeBody, "guide");
  assert.match(box.mailer.welcomes[0]?.statusUrl ?? "", /\/buddy#/);
  assert.equal(box.mailer.welcomes[0]?.deliverAt, "now");
});

test("a Korean guide waits for the sender phone and then sends once", async () => {
  const env = { ...TEST_ENV, WATCHDIVE_REFERRAL_PROGRAM_ENABLED: "1" };
  const box = harness(env);
  await grant(box, "ko");
  box.advance(BUDDY_GUIDE_DELAY_MS);
  const waiting = await dueRun(box);
  assert.equal(waiting.sent, 0);
  assert.equal(waiting.deferred, 1);
  assert.equal(box.mailer.welcomes.length, 0);
  assert.equal(parseDueWelcome([...box.store.rows.values()][0]?.welcomeSchedule).kind, "due");
  box.env = { ...env, WATCHDIVE_SENDER_PHONE: "+82 10-6517-6232" };
  const sent = await dueRun(box);
  assert.equal(sent.sent, 1);
  assert.equal(box.mailer.welcomes.length, 1);
  assert.equal(box.mailer.welcomes[0]?.locale, "ko");
  assert.equal((await dueRun(box)).sent, 0);
});

test("a dry run counts nothing sent and writes nothing", async () => {
  const box = harness();
  const before = (await grant(box)).welcomeSchedule;
  box.advance(WELCOME_DELAY_MS);
  const summary = await dueRun(box, { dryRun: true });
  assert.equal(summary.dryRun, true);
  assert.equal(summary.sent, 0);
  assert.equal(box.mailer.welcomes.length, 0);
  assert.equal([...box.store.rows.values()][0]?.welcomeSchedule, before);
});

test("a fresh claim is left alone and a stale claim sends once", async () => {
  const box = harness();
  const row = await grant(box);
  const dueAtMs = NOW + WELCOME_DELAY_MS;
  box.store.rows.set(row.pageId, {
    ...[...box.store.rows.values()][0]!,
    welcomeSchedule: dueWelcomeCell({
      kind: "claimed",
      dueAtMs,
      mode: "legacy",
      locale: "en",
      claimedAtMs: dueAtMs,
    }),
  });
  box.advance(WELCOME_DELAY_MS);
  assert.equal((await dueRun(box)).sent, 0);
  assert.equal(box.mailer.welcomes.length, 0);
  box.store.rows.set(row.pageId, {
    ...box.store.rows.get(row.pageId)!,
    welcomeSchedule: dueWelcomeCell({
      kind: "claimed",
      dueAtMs,
      mode: "legacy",
      locale: "en",
      claimedAtMs: box.at().getTime() - DUE_WELCOME_CLAIM_HOLD_MS,
    }),
  });
  assert.equal((await dueRun(box)).sent, 1);
  assert.equal(box.mailer.welcomes.length, 1);
  assert.equal((await dueRun(box)).sent, 0);
});

test("the share code is resolved at send time and a resolver failure still sends", async () => {
  const env = { ...TEST_ENV, WATCHDIVE_REFERRAL_PROGRAM_ENABLED: "1" };
  const box = harness(env);
  await grant(box);
  box.advance(BUDDY_GUIDE_DELAY_MS);
  const calls: string[] = [];
  const sent = await dueRun(box, {
    resolveShareCode: async (refCode) => {
      calls.push(refCode);
      return "REEF42";
    },
  });
  assert.equal(sent.sent, 1);
  assert.deepEqual(calls, ["abcd1234"]);
  assert.equal(box.mailer.welcomes[0]?.shareCode, "REEF42");

  const failing = harness(env);
  await grant(failing);
  failing.advance(BUDDY_GUIDE_DELAY_MS);
  const result = await dueRun(failing, {
    resolveShareCode: async () => {
      throw new Error("share down");
    },
  });
  assert.equal(result.sent, 1);
  assert.equal(failing.mailer.welcomes[0]?.shareCode, undefined);
});
