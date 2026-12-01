// Scheduled welcome cancellation. Fixtures only: no network and no customer row.
import assert from "node:assert/strict";
import { test } from "node:test";

import { canonicalEmail } from "../src/lib/api/abuse.ts";
import {
  EMAIL_MARKETING_CONSENT_DECLINED,
  EMAIL_MARKETING_CONSENT_GRANTED,
} from "../src/lib/verification/emailMarketingConsent.ts";
import { WELCOME_DELAY_MS, type LeadRecord } from "../src/lib/verification/contracts.ts";
import { createNotionLeadStore, NotionRequestError } from "../src/lib/verification/notionLead.ts";
import {
  confirmVerificationService,
  requestVerificationService,
} from "../src/lib/verification/service.ts";
import { DUE_WELCOME_SKIPPED, parseDueWelcome } from "../src/lib/verification/dueWelcome.ts";
import {
  parseWelcomeSchedule,
  welcomeScheduleCell,
  WelcomeScheduleUnstored,
  WELCOME_SCHEDULE_UNTRACKED,
} from "../src/lib/verification/welcomeSchedule.ts";
import {
  cancelScheduledResendEmail,
  createResendMailer,
} from "../src/lib/verification/resend.ts";
import { planWelcomeIdSchema } from "../scripts/welcome-schedule-schema.ts";
import {
  FakeLeadStore,
  FakeMailer,
  leadIdFactory,
  TEST_ENV,
  TEST_SECRET,
} from "./helpers/fakes.ts";

const NOW = Date.parse("2026-08-01T00:00:00.000Z");
const EMAIL = "diver@example.com";
const LEAD = "aaaaaaaa-bbbb-4ccc-8ddd-0000000000aa";

function harness() {
  const store = new FakeLeadStore();
  const mailer = new FakeMailer();
  let clock = new Date(NOW);
  const deps = () => ({
    store,
    mailer,
    env: TEST_ENV,
    now: () => clock,
    leadId: leadIdFactory(),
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

function submit(choice?: boolean, locale?: "fr" | "it") {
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
    refCode: "abcd1234",
    verifiedAt: "2026-07-01T01:00:00.000Z",
    emailMarketingConsent: EMAIL_MARKETING_CONSENT_GRANTED,
    ...extra,
  });
}

test("the schedule cell keeps an owned id and ignores anything else", () => {
  const id = "49a3999c-0ce1-4ea6-ab68-afcd6dc2e794";
  assert.deepEqual(parseWelcomeSchedule(undefined), { kind: "absent" });
  assert.deepEqual(parseWelcomeSchedule(welcomeScheduleCell("scheduled", id)), {
    kind: "scheduled",
    id,
  });
  assert.deepEqual(parseWelcomeSchedule(WELCOME_SCHEDULE_UNTRACKED), { kind: "untracked" });
  assert.equal(parseWelcomeSchedule(id).kind, "unrecognised");
  assert.equal(parseWelcomeSchedule("WD-WELCOME-SCHEDULE-V1:scheduled:../emails").kind, "unrecognised");
  assert.equal(parseWelcomeSchedule("copied-from-another-row").kind, "unrecognised");
});

test("a fresh grant records a due welcome at the same delay and does not send", async () => {
  const box = harness();
  await requestVerificationService(submit(true, "fr"), box.deps());
  const confirmed = await confirmVerificationService(box.mailer.sent[0]!.token, box.deps());
  assert.equal(confirmed.status, "verified");
  const row = [...box.store.rows.values()][0];
  const due = parseDueWelcome(row?.welcomeSchedule);
  assert.equal(due.kind, "due");
  if (due.kind !== "due") return;
  assert.equal(due.mode, "legacy");
  assert.equal(due.locale, "fr");
  assert.equal(due.dueAtMs, NOW + WELCOME_DELAY_MS);
  assert.equal(row?.welcomeAt, new Date(due.dueAtMs).toISOString());
  assert.equal(box.mailer.welcomes.length, 0);
  assert.equal(box.mailer.cancels.length, 0);
  assert.equal(row?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
});

test("a proven decline of a due welcome skips it and does not ask Resend to cancel", async () => {
  const box = harness();
  await requestVerificationService(submit(true, "fr"), box.deps());
  await confirmVerificationService(box.mailer.sent[0]!.token, box.deps());
  box.advance(61_000);
  await requestVerificationService(submit(false, "it"), box.deps());
  const declined = await confirmVerificationService(box.mailer.sent.at(-1)!.token, box.deps());
  assert.equal(declined.status, "already_verified");
  const row = [...box.store.rows.values()][0];
  assert.equal(row?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);
  assert.equal(row?.welcomeSchedule, DUE_WELCOME_SKIPPED);
  assert.deepEqual(box.mailer.cancels, []);
  assert.equal(box.mailer.welcomes.length, 0);
  assert.equal(box.mailer.sent.length, 2);
});

test("a proven decline still cancels a welcome already scheduled at Resend", async () => {
  const box = harness();
  const owned = "49a3999c-0ce1-4ea6-ab68-afcd6dc2e794";
  seedVerified(box.store, {
    welcomeAt: "2026-07-02T00:00:00.000Z",
    welcomeSchedule: welcomeScheduleCell("scheduled", owned),
  });
  await requestVerificationService(submit(false, "it"), box.deps());
  const declined = await confirmVerificationService(box.mailer.sent.at(-1)!.token, box.deps());
  assert.equal(declined.status, "already_verified");
  const row = [...box.store.rows.values()][0];
  assert.equal(row?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);
  assert.deepEqual(box.mailer.cancels, [owned]);
  assert.equal(parseWelcomeSchedule(row?.welcomeSchedule).kind, "cancelled");
  assert.equal(box.mailer.welcomes.length, 0);
});

test("an uncertain cancel of an already scheduled welcome keeps the decline and retries the same id", async () => {
  const box = harness();
  const owned = "49a3999c-0ce1-4ea6-ab68-afcd6dc2e794";
  seedVerified(box.store, {
    welcomeAt: "2026-07-02T00:00:00.000Z",
    welcomeSchedule: welcomeScheduleCell("scheduled", owned),
  });
  box.mailer.cancelResults.push("throw", "cancelled");
  await requestVerificationService(submit(false), box.deps());
  const decline = box.mailer.sent.at(-1)!.token;
  await confirmVerificationService(decline, box.deps());
  assert.equal([...box.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);
  assert.equal(parseWelcomeSchedule([...box.store.rows.values()][0]?.welcomeSchedule).kind, "uncertain");
  assert.deepEqual(box.mailer.cancels, [owned]);
  assert.equal(box.mailer.welcomes.length, 0);
  await confirmVerificationService(decline, box.deps());
  assert.equal([...box.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);
  assert.equal(parseWelcomeSchedule([...box.store.rows.values()][0]?.welcomeSchedule).kind, "cancelled");
  assert.deepEqual(box.mailer.cancels, [owned, owned]);
  assert.equal(box.mailer.welcomes.length, 0);
});

test("a provider that already sent the welcome is not given a replacement", async () => {
  const box = harness();
  const owned = "49a3999c-0ce1-4ea6-ab68-afcd6dc2e794";
  seedVerified(box.store, {
    welcomeAt: "2026-07-02T00:00:00.000Z",
    welcomeSchedule: welcomeScheduleCell("settled", owned),
  });
  await requestVerificationService(submit(false), box.deps());
  const decline = box.mailer.sent.at(-1)!.token;
  await confirmVerificationService(decline, box.deps());
  assert.equal(parseWelcomeSchedule([...box.store.rows.values()][0]?.welcomeSchedule).kind, "settled");
  assert.equal(box.mailer.cancels.length, 0);
  assert.equal(box.mailer.welcomes.length, 0);
  await confirmVerificationService(decline, box.deps());
  assert.equal(box.mailer.cancels.length, 0);
  assert.equal(box.mailer.welcomes.length, 0);
  assert.equal([...box.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);
});

test("a welcome date without an id is not listed or cancelled", async () => {
  const box = harness();
  seedVerified(box.store, { welcomeAt: "2026-07-02T00:00:00.000Z" });
  await requestVerificationService(submit(false), box.deps());
  await confirmVerificationService(box.mailer.sent.at(-1)!.token, box.deps());
  const row = [...box.store.rows.values()][0];
  assert.equal(row?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);
  assert.equal(row?.welcomeSchedule, WELCOME_SCHEDULE_UNTRACKED);
  assert.equal(box.mailer.cancels.length, 0);
  assert.equal(box.mailer.welcomes.length, 0);
});

test("a duplicate row does not cancel a copied welcome id", async () => {
  const box = harness();
  const copied = welcomeScheduleCell("scheduled", "49a3999c-0ce1-4ea6-ab68-afcd6dc2e794");
  seedVerified(box.store, {
    duplicate: true,
    welcomeAt: "2026-07-02T00:00:00.000Z",
    welcomeSchedule: copied,
  });
  await requestVerificationService(submit(false), box.deps());
  await confirmVerificationService(box.mailer.sent.at(-1)!.token, box.deps());
  const row = [...box.store.rows.values()][0];
  assert.equal(row?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);
  assert.equal(row?.welcomeSchedule, copied);
  assert.equal(box.mailer.cancels.length, 0);
});

test("a granted welcome whose due cell cannot be stored is not sent and a later decline cancels nothing", async () => {
  const box = harness();
  box.store.markWelcomeScheduled = async () => {
    throw new WelcomeScheduleUnstored();
  };
  await requestVerificationService(submit(true, "fr"), box.deps());
  const confirmed = await confirmVerificationService(box.mailer.sent[0]!.token, box.deps());
  assert.equal(confirmed.status, "verified");
  const row = [...box.store.rows.values()][0];
  assert.equal(row?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
  assert.equal(row?.welcomeAt, undefined);
  assert.equal(row?.welcomeSchedule, undefined);
  assert.deepEqual(box.mailer.cancels, []);
  assert.equal(box.mailer.welcomes.length, 0);
  box.advance(61_000);
  await requestVerificationService(submit(false, "it"), box.deps());
  const declined = await confirmVerificationService(box.mailer.sent.at(-1)!.token, box.deps());
  assert.equal(declined.status, "already_verified");
  assert.equal([...box.store.rows.values()][0]?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_DECLINED);
  assert.equal(box.mailer.welcomes.length, 0);
  assert.deepEqual(box.mailer.cancels, []);
});

test("a due cell whose confirming read fails is not dated and is not cancelled", async () => {
  const box = harness();
  const read = box.store.reread.bind(box.store);
  const logged: unknown[][] = [];
  const write = console.error;
  console.error = (...args: unknown[]) => {
    logged.push(args);
  };
  box.store.reread = async (pageId: string, options?: { requireMarketingConsent?: boolean }) => {
    if (options?.requireMarketingConsent) throw new Error("notion down");
    return read(pageId);
  };
  try {
    await requestVerificationService(submit(true), box.deps());
    await confirmVerificationService(box.mailer.sent[0]!.token, box.deps());
  } finally {
    console.error = write;
  }
  const row = [...box.store.rows.values()][0];
  assert.equal(row?.emailMarketingConsent, EMAIL_MARKETING_CONSENT_GRANTED);
  assert.equal(row?.welcomeSchedule, undefined);
  assert.equal(row?.welcomeAt, undefined);
  assert.deepEqual(box.mailer.cancels, []);
  assert.equal(box.mailer.welcomes.length, 0);
  const detail = JSON.stringify(logged);
  assert.equal(detail.includes("welcome_queue_unavailable"), true);
  assert.equal(detail.includes(EMAIL), false);
  await confirmVerificationService(box.mailer.sent[0]!.token, box.deps());
  assert.equal(box.mailer.welcomes.length, 0);
  assert.equal(box.mailer.cancels.length, 0);
  assert.equal([...box.store.rows.values()][0]?.welcomeAt, undefined);
});

test("a new grant and a seeded uncertain cancel log neither the address nor the id", async () => {
  const box = harness();
  const logged: unknown[][] = [];
  const write = console.error;
  console.error = (...args: unknown[]) => {
    logged.push(args);
  };
  try {
    await requestVerificationService(submit(true), box.deps());
    await confirmVerificationService(box.mailer.sent[0]!.token, box.deps());
  } finally {
    console.error = write;
  }
  const granted = [...box.store.rows.values()][0];
  assert.equal(parseDueWelcome(granted?.welcomeSchedule).kind, "due");
  assert.deepEqual(box.mailer.cancels, []);
  assert.equal(JSON.stringify(logged).includes(EMAIL), false);
  assert.equal(JSON.stringify(logged).includes("[watchdive] welcome_cancel_uncertain"), false);

  const owned = "49a3999c-0ce1-4ea6-ab68-afcd6dc2e794";
  const seeded = harness();
  seedVerified(seeded.store, {
    welcomeAt: "2026-07-02T00:00:00.000Z",
    welcomeSchedule: welcomeScheduleCell("scheduled", owned),
  });
  seeded.mailer.cancelResults.push("uncertain");
  const seededLog: unknown[][] = [];
  console.error = (...args: unknown[]) => {
    seededLog.push(args);
  };
  try {
    await requestVerificationService(submit(false), seeded.deps());
    await confirmVerificationService(seeded.mailer.sent.at(-1)!.token, seeded.deps());
  } finally {
    console.error = write;
  }
  assert.deepEqual(seeded.mailer.cancels, [owned]);
  assert.equal(parseWelcomeSchedule([...seeded.store.rows.values()][0]?.welcomeSchedule).kind, "uncertain");
  const detail = JSON.stringify(seededLog);
  assert.equal(detail.includes(EMAIL), false);
  assert.equal(detail.includes(owned), false);
});

test("a missing welcome id column still stores the date and does not drop the send", async () => {
  const bodies: unknown[] = [];
  let calls = 0;
  const request = async (_method: string, _path: string, body?: unknown) => {
    calls += 1;
    bodies.push(body);
    if (calls === 1) {
      throw new NotionRequestError(
        400,
        JSON.stringify({
          code: "validation_error",
          message: "Welcome email id is not a property that exists.",
        }),
      );
    }
    return { id: "page-1" };
  };
  const store = createNotionLeadStore(request, "db");
  await assert.rejects(
    () =>
      store.markWelcomeScheduled("page-1", {
        scheduledAt: "2026-08-02T00:00:00.000Z",
        providerId: "msg_owned",
      }),
    (error: Error) => error.name === "WelcomeScheduleUnstored",
  );
  assert.equal(calls, 2);
  const second = bodies[1] as { properties: Record<string, unknown> };
  assert.equal(second.properties["Welcome email id"], undefined);
  assert.ok(second.properties["Welcome email"]);
});

test("the welcome id column plan is additive and refuses a different type", () => {
  const missing = planWelcomeIdSchema({ properties: { "Welcome email": { type: "date" } } });
  assert.equal(missing.ok, true);
  assert.equal(missing.actions[0]?.op, "add");
  assert.equal(missing.patch?.properties["Welcome email id"] !== undefined, true);
  const present = planWelcomeIdSchema({
    properties: { "Welcome email id": { type: "rich_text" } },
  });
  assert.equal(present.ok, true);
  assert.equal(present.patch, null);
  assert.equal(present.actions[0]?.op, "skip");
  const conflict = planWelcomeIdSchema({
    properties: { "Welcome email id": { type: "date" } },
  });
  assert.equal(conflict.ok, false);
  assert.equal(conflict.patch, null);
});

test("cancel posts only to the owned email and a sent message is not replaced", async () => {
  const id = "49a3999c-0ce1-4ea6-ab68-afcd6dc2e794";
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchImpl = (async (url: string | URL, init: RequestInit = {}) => {
    calls.push({ url: String(url), init });
    const status = calls.length === 1 ? 503 : 200;
    return new Response(JSON.stringify({ object: "email", id }), {
      status,
      headers: { "content-type": "application/json" },
    });
  }) as typeof fetch;
  const config = {
    apiKey: "re_test_key",
    from: "WatchDive <help@diveroid.com>",
    replyTo: "help@diveroid.com",
  };
  const result = await cancelScheduledResendEmail(config, fetchImpl, async () => {}, id);
  assert.equal(result.outcome, "cancelled");
  assert.equal(calls.length, 2);
  assert.equal(calls[0]?.url, `https://api.resend.com/emails/${id}/cancel`);
  assert.equal(calls[0]?.init.method, "POST");
  assert.equal(calls[0]?.init.redirect, "error");
  assert.equal(calls[0]?.init.body, undefined);
  assert.equal(calls.every((call) => !call.url.endsWith("/emails")), true);
  const headerDump = JSON.stringify(calls[0]?.init.headers);
  assert.equal(headerDump.includes("re_test_key"), true);
  assert.equal(headerDump.includes("Idempotency-Key"), false);

  const settled = await cancelScheduledResendEmail(
    config,
    (async () =>
      new Response(JSON.stringify({ name: "validation_error", message: "Email has already been sent" }), {
        status: 422,
      })) as typeof fetch,
    async () => {},
    id,
  );
  assert.equal(settled.outcome, "settled");

  const mailer = createResendMailer(
    { RESEND_API_KEY: "re_test_key" },
    (async () => new Response(JSON.stringify({ id: "msg_welcome" }), { status: 200 })) as typeof fetch,
    async () => {},
  );
  const accepted = await mailer.sendWelcome({
    to: "diver@example.com",
    refCode: "abcd1234",
    leadId: LEAD,
    publicOrigin: "https://watchdive.example",
    scheduledAt: "2026-08-02T00:00:00.000Z",
    locale: "fr",
  });
  assert.equal(accepted.id, "msg_welcome");
});
