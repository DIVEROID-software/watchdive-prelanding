import assert from "node:assert/strict";
import { test } from "node:test";
import type { LeadRecord } from "../src/lib/verification/contracts.ts";
import { dueWelcomeCell, DUE_WELCOME_HELD, DUE_WELCOME_RETRY_WINDOW_MS, runDueWelcomes } from "../src/lib/verification/dueWelcome.ts";
import { EMAIL_MARKETING_CONSENT_DECLINED, EMAIL_MARKETING_CONSENT_GRANTED, EMAIL_MARKETING_CONSENT_PENDING_GRANTED } from "../src/lib/verification/emailMarketingConsent.ts";
import { createNotionLeadStore } from "../src/lib/verification/notionLead.ts";
import { createResendMailer } from "../src/lib/verification/resend.ts";
import { FakeLeadStore, FakeMailer, leadIdFactory, TEST_ENV } from "./helpers/fakes.ts";

const now = Date.parse("2026-12-01T12:00:00Z");
const nextLead = leadIdFactory();
function seed(store: FakeLeadStore, overrides: Partial<LeadRecord> = {}, mode: "legacy" | "guide" = "legacy") {
  const leadId = nextLead();
  return store.seed({
    email: `${leadId}@example.test`, leadId, refCode: "abcd1234", status: "verified", emailVerified: true,
    welcomeAt: new Date(now).toISOString(), emailMarketingConsent: EMAIL_MARKETING_CONSENT_GRANTED,
    welcomeSchedule: dueWelcomeCell({ kind: "due", dueAtMs: now, mode, locale: "it" }), ...overrides,
  });
}
function tick(store: FakeLeadStore, mailer: FakeMailer, at = now) {
  return runDueWelcomes({ store, mailer, env: TEST_ENV, now: () => new Date(at), dryRun: false });
}

test("an accepted welcome with a lost receipt cannot be sent again after the provider dedup window", async () => {
  const store = new FakeLeadStore();
  const mailer = new FakeMailer();
  const row = seed(store);
  const write = store.recordWelcomeSchedule.bind(store);
  store.recordWelcomeSchedule = async (id, value) => {
    if (value.startsWith("WD-WELCOME-DUE-V1:sent:")) throw new Error("receipt write failed");
    await write(id, value);
  };
  assert.equal((await tick(store, mailer)).uncertain, 1);
  assert.equal(mailer.welcomes.length, 1);
  assert.equal((await tick(store, mailer, now + DUE_WELCOME_RETRY_WINDOW_MS + 1)).uncertain, 1);
  assert.equal(store.rows.get(row.pageId)?.welcomeSchedule, DUE_WELCOME_HELD);
  assert.equal((await tick(store, mailer, now + 3 * 86400000)).examined, 0);
  assert.equal(mailer.welcomes.length, 1);
});

test("a withdrawal while preparing a Buddy share link prevents the immediate provider request", async () => {
  const store = new FakeLeadStore();
  const mailer = new FakeMailer();
  const row = seed(store, {}, "guide");
  let reads = 0;
  const result = await runDueWelcomes({
    store, mailer, env: TEST_ENV, now: () => new Date(now), dryRun: false,
    resolveShareCode: async () => {
      reads += 1;
      await store.recordEmailMarketingConsent(row.pageId, EMAIL_MARKETING_CONSENT_DECLINED);
      return "REEF42";
    },
  });
  assert.equal(reads, 1);
  assert.equal(result.sent, 0);
  assert.equal(mailer.welcomes.length, 0);
});

test("the last required-column read failing after the claim leaves the provider untouched", async () => {
  const store = new FakeLeadStore();
  const mailer = new FakeMailer();
  seed(store);
  const read = store.reread.bind(store);
  store.reread = async (id: string, options?: { requireMarketingConsent: boolean }) => {
    const row = await read(id);
    if (row?.welcomeSchedule?.startsWith("WD-WELCOME-DUE-V1:claimed:") && options?.requireMarketingConsent) {
      throw new Error("email_marketing_consent_unavailable");
    }
    return row;
  };
  assert.equal((await tick(store, mailer)).sent, 0);
  assert.equal(mailer.welcomes.length, 0);
});

test("pending grants and future dates leave room for the first eligible due row", async () => {
  const store = new FakeLeadStore();
  const mailer = new FakeMailer();
  const pending = seed(store, { emailMarketingConsent: EMAIL_MARKETING_CONSENT_PENDING_GRANTED });
  seed(store, { welcomeAt: new Date(now + 86400000).toISOString(), welcomeSchedule:
    dueWelcomeCell({ kind: "due", dueAtMs: now + 86400000, mode: "legacy", locale: "it" }) });
  const eligible = seed(store);
  assert.equal((await runDueWelcomes({ store, mailer, env: TEST_ENV, now: () => new Date(now), dryRun: false, maxRows: 1 })).sent, 1);
  assert.deepEqual(mailer.welcomes.map((m) => m.leadId), [eligible.leadId]);
  await store.recordEmailMarketingConsent(pending.pageId, EMAIL_MARKETING_CONSENT_GRANTED);
  assert.equal((await tick(store, mailer)).sent, 1);
  assert.deepEqual(mailer.welcomes.map((m) => m.leadId), [eligible.leadId, pending.leadId]);
});

test("the production store writes the welcome date and due marker together, including on failure", async () => {
  const writes: Array<{ method: string; path: string; body: unknown }> = [];
  const store = createNotionLeadStore(async (method, path, body) => {
    writes.push({ method, path, body }); throw new Error("Notion unavailable");
  }, "test-db");
  const dueCell = dueWelcomeCell({ kind: "due", dueAtMs: now, locale: "it", mode: "legacy" });
  const scheduledAt = new Date(now).toISOString();
  await assert.rejects(store.markWelcomeScheduled("test-page", { dueCell, scheduledAt }));
  assert.deepEqual(writes, [{ method: "PATCH", path: "pages/test-page", body: { properties: {
    "Welcome email": { date: { start: scheduledAt } }, "Welcome email id": { rich_text: [{ text: { content: dueCell } }] },
  } } }]);
});

test("after a provider refusal the next welcome attempt has to pass a fresh consent check", async () => {
  const store = new FakeLeadStore();
  const row = seed(store);
  let providerCalls = 0;
  const mailer = createResendMailer({ ...TEST_ENV, RESEND_API_KEY: "test-key" }, async () => {
    providerCalls += 1;
    return new Response(null, { status: 429 });
  }, async () => {});
  const run = () => runDueWelcomes({ store, mailer, env: TEST_ENV, now: () => new Date(now), dryRun: false });
  assert.equal((await run()).uncertain, 1);
  assert.equal(providerCalls, 1);
  await store.recordEmailMarketingConsent(row.pageId, EMAIL_MARKETING_CONSENT_DECLINED);
  assert.equal((await run()).sent, 0);
  assert.equal(providerCalls, 1);
});

test("a Buddy opt-out on a sibling row between selection and claim blocks delivery", async () => {
  const store = new FakeLeadStore();
  const mailer = new FakeMailer();
  const first = seed(store, { email: "owner+one@gmail.com" }, "guide");
  const write = store.recordWelcomeSchedule.bind(store);
  store.recordWelcomeSchedule = async (id, cell) => {
    await write(id, cell);
    if (cell.startsWith("WD-WELCOME-DUE-V1:claimed:")) {
      store.seed({ email: "owner+two@gmail.com", canonical: "owner@gmail.com", status: "unsubscribed" });
    }
  };
  assert.equal((await tick(store, mailer)).skipped, 1);
  assert.equal(mailer.welcomes.length, 0);
  assert.ok(store.rows.get(first.pageId)?.welcomeSchedule?.endsWith(":skipped"));
});
