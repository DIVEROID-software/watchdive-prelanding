import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { SUPPORTED_LOCALES } from "../src/lib/i18n/locale.ts";
import { reminderLocale } from "../src/lib/verification/reminder.ts";
import { parseDueWelcome, runDueWelcomes } from "../src/lib/verification/dueWelcome.ts";
import { canonicalEmail } from "../src/lib/api/abuse.ts";
import { savePhoneOptInService } from "../src/lib/verification/phoneOptIn.ts";
import {
  FIELD_LEAD_ID,
  GENERIC_PENDING_MESSAGE,
  VERIFICATION_MAX_SENDS,
  WELCOME_DELAY_MS,
} from "../src/lib/verification/contracts.ts";
import {
  confirmVerificationService,
  pollVerificationService,
  requestVerificationService,
} from "../src/lib/verification/service.ts";
import {
  createVerificationToken,
  deterministicMetaEventId,
  parseVerificationToken,
} from "../src/lib/verification/token.ts";
import {
  FakeLeadStore,
  FakeMailer,
  leadIdFactory,
  TEST_ENV,
  TEST_ORIGIN,
  TEST_SECRET,
} from "./helpers/fakes.ts";

const EMAIL = "diver@example.com";
const CANONICAL = canonicalEmail(EMAIL);

let store: FakeLeadStore;
let mailer: FakeMailer;
let dispatched: { eventId: string; email: string; source: string }[];
let clock: Date;
let nextLeadId: () => string;

function deps(overrides: Record<string, unknown> = {}) {
  return {
    store,
    mailer,
    env: TEST_ENV,
    now: () => clock,
    leadId: nextLeadId,
    refCode: () => "abcd1234",
    // The response floor is real policy but would make the suite sleep; the
    // seam keeps it observable without the wall-clock cost.
    sleep: async () => {},
    dispatchVerifiedLead: async (input: { eventId: string; email: string; source: string }) => {
      dispatched.push(input);
    },
    ...overrides,
  };
}

function submit(overrides: Record<string, unknown> = {}) {
  return {
    email: EMAIL,
    canonical: CANONICAL,
    source: "hero",
    flags: [] as string[],
    suspect: false,
    measurementConsent: true,
    networkSendBlocked: false,
    ...overrides,
  };
}

beforeEach(() => {
  store = new FakeLeadStore();
  mailer = new FakeMailer();
  dispatched = [];
  clock = new Date("2026-07-30T09:00:00.000Z");
  nextLeadId = leadIdFactory();
});

// ---------------------------------------------------------------------------
// New send
// ---------------------------------------------------------------------------

test("a new claim arms an attempt and sends exactly one confirmation mail", async () => {
  const res = await requestVerificationService(submit(), deps());

  assert.equal(res.status, "pending");
  assert.equal(res.message, GENERIC_PENDING_MESSAGE);
  assert.ok(res.handle);
  assert.equal(mailer.sent.length, 1);
  assert.equal(mailer.sent[0].to, EMAIL);
  assert.equal(mailer.sent[0].publicOrigin, TEST_ORIGIN);

  const row = await store.findByEmail(CANONICAL, EMAIL);
  assert.equal(row?.status, "pending");
  assert.equal(row?.emailVerified, false);
  assert.equal(row?.sends, 1);
  assert.equal(row?.leadId, mailer.sent[0].leadId);
  assert.equal(row?.sentAt, clock.toISOString());
  // 24 hours from the submit.
  assert.equal(row?.expiresAt, new Date(clock.getTime() + 86_400_000).toISOString());
});

test("the mailed link carries the token in the fragment and nothing in the query", () => {
  return requestVerificationService(submit(), deps()).then(() => {
    const url = new URL(mailer.lastUrl!);
    assert.equal(url.origin, TEST_ORIGIN);
    assert.equal(url.pathname, "/verify");
    assert.equal(url.search, "");
    assert.match(url.hash, /^#v2\.[0-9a-f-]{36}\./i);
    assert.ok(!url.hash.includes("="));
  });
});

test("the selected locale is signed into the link and reaches both messages", async () => {
  await requestVerificationService(submit({ locale: "ko" }), deps());
  const sent = mailer.sent[0];
  const url = new URL(mailer.lastUrl!);

  assert.equal(sent.locale, "ko");
  assert.equal(url.pathname, "/ko/verify");
  assert.equal(parseVerificationToken(sent.token, TEST_SECRET, clock.getTime())?.locale, "ko");

  clock = new Date(clock.getTime() + 120_000);
  await confirmVerificationService(sent.token, deps());
  assert.equal(mailer.welcomes.length, 0);
  const due = await runDueWelcomes({
    store, mailer, env: TEST_ENV, now: () => new Date(clock.getTime() + WELCOME_DELAY_MS), dryRun: false,
  });
  assert.equal(due.sent, 1);
  assert.equal(mailer.welcomes[0]?.locale, "ko");
});

test("submitting is not yet a conversion", async () => {
  await requestVerificationService(submit(), deps());
  assert.deepEqual(dispatched, []);
});

test("neither the token nor the address is persisted", async () => {
  await requestVerificationService(submit(), deps());
  const row = await store.findByEmail(CANONICAL, EMAIL);
  const token = mailer.sent[0].token;
  const persisted = JSON.stringify(row);

  assert.ok(!persisted.includes(token), "token reached the CRM row");
  assert.ok(!persisted.includes(token.split(".").at(-1)!), "token signature reached the CRM row");
  assert.ok(!persisted.includes(EMAIL.split("@")[0]) || persisted.includes(EMAIL));
  // Only the opaque attempt id, which is a bare uuid.
  assert.match(row!.leadId, /^[0-9a-f-]{36}$/);
});

// ---------------------------------------------------------------------------
// Confirm
// ---------------------------------------------------------------------------

test("confirming the mailed token verifies the lead and converts once", async () => {
  await requestVerificationService(submit(), deps());
  const token = mailer.sent[0].token;
  clock = new Date(clock.getTime() + 120_000);

  const res = await confirmVerificationService(token, deps());

  assert.equal(res.status, "verified");
  assert.equal(res.refCode, "abcd1234");
  const row = await store.findByEmail(CANONICAL, EMAIL);
  assert.equal(row?.status, "verified");
  assert.equal(row?.emailVerified, true);
  assert.equal(row?.verifiedAt, clock.toISOString());
  assert.equal(dispatched.length, 1);
  assert.equal(dispatched[0].eventId, row?.metaEventId);
});

test("the Meta event id is derived from the attempt, not the moment", async () => {
  await requestVerificationService(submit(), deps());
  const { token, leadId } = mailer.sent[0];
  const expected = deterministicMetaEventId(leadId, TEST_SECRET);

  await confirmVerificationService(token, deps());
  const row = await store.findByEmail(CANONICAL, EMAIL);

  assert.equal(row?.metaEventId, expected);
  assert.match(expected, /^[a-f0-9]{64}$/);
});

test("confirmation exposes only phone presence and does not require measurement consent", async () => {
  const attempt = await requestVerificationService(submit({ measurementConsent: false }), deps());
  const saved = await savePhoneOptInService({
    credential: { kind: "attempt", value: attempt.handle },
    phone: "+447700900123", country: "GB", consent: true, locale: "en",
  }, { ...deps(), gate: () => true });
  assert.equal(saved.status, "accepted");
  const token = mailer.sent[0].token;
  for (const expected of ["verified", "already_verified"]) {
    const response = await confirmVerificationService(token, deps());
    assert.equal(response.status, expected);
    assert.equal(response.phoneAdded, true);
    assert.equal(JSON.stringify(response).includes("447700900123"), false);
  }
  assert.equal(dispatched.length, 0);
});

test("bare phone values in legacy signup payloads never persist or imply consent", async () => {
  for (const suppressed of [false, true]) {
    store = new FakeLeadStore();
    mailer = new FakeMailer();
    await requestVerificationService(submit({
      phone: "+447700900123",
      flags: suppressed ? ["headless"] : [],
      suspect: suppressed,
      measurementConsent: false,
    }), deps());
    const row = await store.findByEmail(CANONICAL, EMAIL);
    assert.ok(row);
    assert.equal(row.phone || "", "");
    assert.equal(row.smsConsent || "", "");
    assert.equal(mailer.sent.length, suppressed ? 0 : 1);
  }
});

test("legacy signup phone values cannot replace a previously consented number", async () => {
  const row = store.seed({ email: EMAIL, canonical: CANONICAL,
    status: "pending", emailVerified: false, phone: "+447700900123",
    smsConsent: "existing-consent", sends: 0, sentAt: "" });
  await requestVerificationService(submit({ phone: "+12025550123" }), deps());
  const unchanged = await store.reread(row.pageId);
  assert.equal(unchanged?.phone, "+447700900123");
  assert.equal(unchanged?.smsConsent, "existing-consent");
});

test("a second click on the same link re-states the same conversion, never a new one", async () => {
  await requestVerificationService(submit(), deps());
  const token = mailer.sent[0].token;
  const shared = deterministicMetaEventId(mailer.sent[0].leadId, TEST_SECRET);
  await confirmVerificationService(token, deps());

  clock = new Date(clock.getTime() + 5000);
  const second = await confirmVerificationService(token, deps());

  assert.equal(second.status, "already_verified");
  assert.equal(second.refCode, "abcd1234");
  // The row transitions once.
  assert.equal(store.markVerifiedCalls, 1);
  // The conversion is retried, because the first dispatch may have been the one
  // that failed. Every emission carries the attempt's id, so Meta sees one
  // conversion no matter how many times the link is opened.
  assert.ok(dispatched.length >= 1);
  for (const sent of dispatched) assert.equal(sent.eventId, shared);
  assert.equal(second.browserLead?.eventId, shared);
});

test("a repeated confirmation with consent denied still dispatches nothing", async () => {
  await requestVerificationService(submit({ measurementConsent: false }), deps());
  const token = mailer.sent[0].token;
  await confirmVerificationService(token, deps());
  clock = new Date(clock.getTime() + 5000);
  const second = await confirmVerificationService(token, deps());

  assert.equal(second.status, "already_verified");
  assert.deepEqual(dispatched, []);
  assert.equal(second.browserLead, undefined);
});

test("a repeated confirmation of a flagged lead dispatches nothing", async () => {
  // Reach the verified state without going through the suppressed submit path.
  store.seed({
    email: EMAIL,
    canonical: CANONICAL,
    status: "verified",
    emailVerified: true,
    flags: ["disposable"],
    leadId: "aaaaaaaa-bbbb-4ccc-8ddd-0000000000ab",
    verifiedAt: clock.toISOString(),
  });
  const token = createVerificationToken(
    "aaaaaaaa-bbbb-4ccc-8ddd-0000000000ab",
    clock.getTime() + 86_400_000,
    true,
    TEST_SECRET,
  );

  const res = await confirmVerificationService(token, deps());
  assert.equal(res.status, "already_verified");
  assert.deepEqual(dispatched, []);
});

test("concurrent confirmations emit one and the same event id, so Meta dedupes", async () => {
  await requestVerificationService(submit(), deps());
  const token = mailer.sent[0].token;
  const shared = deterministicMetaEventId(mailer.sent[0].leadId, TEST_SECRET);

  // Notion has no compare-and-set, so both racers really can reach dispatch.
  // What makes that safe is that neither can compute a different id.
  const [a, b] = await Promise.all([
    confirmVerificationService(token, deps()),
    confirmVerificationService(token, deps()),
  ]);

  assert.ok([a.status, b.status].every((s) => s === "verified" || s === "already_verified"));
  assert.equal(a.browserLead?.eventId, shared);
  assert.equal(b.browserLead?.eventId, shared);
  for (const sent of dispatched) assert.equal(sent.eventId, shared);
  const row = await store.findByEmail(CANONICAL, EMAIL);
  assert.equal(row?.metaEventId, shared);
});

// ---------------------------------------------------------------------------
// Resend and invalidation
// ---------------------------------------------------------------------------

test("a resend after the cooldown mints a new attempt and kills the old link", async () => {
  await requestVerificationService(submit(), deps());
  const first = mailer.sent[0];

  clock = new Date(clock.getTime() + 61_000);
  await requestVerificationService(submit(), deps());
  const second = mailer.sent[1];

  assert.notEqual(second.leadId, first.leadId);
  assert.notEqual(second.token, first.token);
  const row = await store.findByEmail(CANONICAL, EMAIL);
  assert.equal(row?.leadId, second.leadId);
  assert.equal(row?.sends, 2);

  // The superseded link names an attempt id no row carries any more.
  assert.deepEqual(await confirmVerificationService(first.token, deps()), {
    ok: true,
    status: "invalid",
  });
  // The current one still works.
  assert.equal((await confirmVerificationService(second.token, deps())).status, "verified");
});

test("a repeat claim inside the cooldown sends nothing and says the same thing", async () => {
  await requestVerificationService(submit(), deps());
  clock = new Date(clock.getTime() + 30_000);
  const res = await requestVerificationService(submit(), deps());

  assert.equal(res.message, GENERIC_PENDING_MESSAGE);
  assert.equal(mailer.sent.length, 1);
});

test("the send ceiling stops an address being used to mail-bomb somebody", async () => {
  for (let i = 0; i < VERIFICATION_MAX_SENDS + 3; i++) {
    await requestVerificationService(submit(), deps());
    clock = new Date(clock.getTime() + 61_000);
  }
  assert.equal(mailer.sent.length, VERIFICATION_MAX_SENDS);
});

test("the idempotency key follows the attempt, so a resend is a new key", async () => {
  await requestVerificationService(submit(), deps());
  clock = new Date(clock.getTime() + 61_000);
  await requestVerificationService(submit(), deps());

  assert.notEqual(mailer.sent[0].leadId, mailer.sent[1].leadId);
});

// ---------------------------------------------------------------------------
// Expiry and tampering
// ---------------------------------------------------------------------------

test("a link past its 24 hours is refused", async () => {
  await requestVerificationService(submit(), deps());
  const token = mailer.sent[0].token;

  clock = new Date(clock.getTime() + 86_400_000 + 1000);
  assert.deepEqual(await confirmVerificationService(token, deps()), {
    ok: true,
    status: "expired",
  });
  const row = await store.findByEmail(CANONICAL, EMAIL);
  assert.equal(row?.emailVerified, false);
  assert.equal(store.markVerifiedCalls, 0);
});

test("Notion remains the authority on the attempt window", async () => {
  await requestVerificationService(submit(), deps());
  const token = mailer.sent[0].token;

  // The signed expiry is still in the future, but the row says the attempt is
  // over — for instance because an operator shortened it.
  const row = await store.findByEmail(CANONICAL, EMAIL);
  store.rows.set(row!.pageId, { ...row!, expiresAt: "2026-07-30T09:00:30.000Z" });
  clock = new Date(clock.getTime() + 60_000);

  assert.deepEqual(await confirmVerificationService(token, deps()), {
    ok: true,
    status: "expired",
  });
  assert.equal(store.markVerifiedCalls, 0);
});

test("a tampered token is refused without touching the store", async () => {
  await requestVerificationService(submit(), deps());
  const parts = mailer.sent[0].token.split(".");
  const forged = (index: number, value: string) =>
    parts.map((part, partIndex) => (partIndex === index ? value : part)).join(".");

  const forgeries = [
    forged(5, "A".repeat(parts[5].length)), // forged signature
    forged(2, String(Number(parts[2]) + 86_400)), // extended expiry
    forged(1, "aaaaaaaa-bbbb-4ccc-8ddd-000000000099"), // swapped attempt
    forged(4, "ko"), // changed presentation/welcome locale
    "not-a-token",
    "",
  ];

  for (const forged of forgeries) {
    assert.deepEqual(
      await confirmVerificationService(forged, deps()),
      { ok: true, status: "invalid" },
      `accepted a forged token: ${forged}`,
    );
  }
  const row = await store.findByEmail(CANONICAL, EMAIL);
  assert.equal(row?.emailVerified, false);
  assert.equal(store.markVerifiedCalls, 0);
});

test("a token signed with another secret is refused", async () => {
  await requestVerificationService(submit(), deps());
  const token = mailer.sent[0].token;

  const otherEnv = { ...TEST_ENV, WATCHDIVE_VERIFICATION_SECRET: "another-secret-at-least-32-b!!" };
  await assert.rejects(() => confirmVerificationService(token, deps({ env: otherEnv })));
});

// ---------------------------------------------------------------------------
// Enumeration safety
// ---------------------------------------------------------------------------

test("a returning verified subscriber receives a fresh mail without resetting their row", async () => {
  store.seed({
    email: EMAIL,
    canonical: CANONICAL,
    status: "verified",
    emailVerified: true,
    verifiedAt: "2026-07-01T00:00:00.000Z",
  });

  const res = await requestVerificationService(submit(), deps());

  assert.equal(res.status, "pending");
  assert.ok(res.handle);
  assert.equal(mailer.sent.length, 1);
  const row = await store.findByEmail(CANONICAL, EMAIL);
  assert.equal(row?.verifiedAt, "2026-07-01T00:00:00.000Z");
  await confirmVerificationService(mailer.sent[0].token, deps());
  assert.equal(store.reconfirmations.length, 1);
  assert.deepEqual(dispatched, []);
});

test("a repeat signup cannot authenticate polling or disclose referral data", async () => {
  store.seed({ email: EMAIL, canonical: CANONICAL, status: "verified", emailVerified: true });
  const res = await requestVerificationService(submit(), deps());
  assert.equal(res.status, "pending");
  assert.equal((await pollVerificationService(res.handle, deps())).status, "pending");
  assert.equal("refCode" in res, false);
  assert.equal("browserLead" in res, false);
  assert.equal(mailer.sent.length, 1);
});

test("abuse suppression retains its generic response even for a verified address", async () => {
  store.seed({ email: EMAIL, canonical: CANONICAL, status: "verified", emailVerified: true });
  const res = await requestVerificationService(submit({ networkSendBlocked: true }), deps());
  assert.equal(res.status, "pending");
  assert.equal(mailer.sent.length, 0);
});

test("an unsubscribed address is not re-solicited and is not revealed", async () => {
  store.seed({ email: EMAIL, canonical: CANONICAL, status: "unsubscribed" });

  const res = await requestVerificationService(submit(), deps());
  assert.equal(res.message, GENERIC_PENDING_MESSAGE);
  assert.equal(mailer.sent.length, 0);
});

test("an interest-only legacy row receives verification and is updated in place", async () => {
  const original = store.seed({ email: EMAIL, canonical: CANONICAL, status: "legacy",
    emailVerified: false, authVerificationProvenance: "interest_declared_not_auth_verified" });
  const res = await requestVerificationService(submit(), deps());
  assert.equal(res.message, GENERIC_PENDING_MESSAGE);
  assert.equal(mailer.sent.length, 1);
  const row = await store.findByEmail(CANONICAL, EMAIL);
  assert.equal(row?.pageId, original.pageId);
  assert.equal(row?.status, "pending");
  const confirmed = await confirmVerificationService(mailer.sent[0].token, deps());
  assert.equal(confirmed.status, "verified");
  assert.equal((await store.reread(original.pageId))?.emailVerified, true);
});

test("every skipped path still returns a well-formed handle that reads pending", async () => {
  store.seed({
    email: EMAIL,
    canonical: CANONICAL,
    status: "verified",
    emailVerified: true,
    verifiedAt: "2026-07-01T00:00:00.000Z",
  });

  const res = await requestVerificationService(submit(), deps());
  assert.deepEqual(await pollVerificationService(res.handle, deps()), {
    ok: true,
    status: "pending",
  });
});

test("gmail dots and +tags resolve to one lead", async () => {
  await requestVerificationService(
    submit({ email: "a.b+ks@gmail.com", canonical: canonicalEmail("a.b+ks@gmail.com") }),
    deps(),
  );
  clock = new Date(clock.getTime() + 61_000);
  await requestVerificationService(
    submit({ email: "ab@gmail.com", canonical: canonicalEmail("ab@gmail.com") }),
    deps(),
  );

  assert.equal(store.rows.size, 1);
});

// ---------------------------------------------------------------------------
// Provider failure
// ---------------------------------------------------------------------------

test("a provider failure says nothing and leaves the attempt armed", async () => {
  mailer.fail = true;
  const res = await requestVerificationService(submit(), deps());

  assert.equal(res.status, "pending");
  assert.equal(res.message, GENERIC_PENDING_MESSAGE);

  const row = await store.findByEmail(CANONICAL, EMAIL);
  assert.equal(row?.status, "pending");
  assert.equal(row?.sends, 1);
  assert.equal(row?.sentAt, undefined);

  // The cooldown still applies. `Verification sent` is missing either because
  // nothing was sent or because a send succeeded and the write that records it
  // did not — and those are indistinguishable from here, so the fail-safe
  // reading wins. Cost is a delayed resend, never a duplicate message.
  mailer.fail = false;
  clock = new Date(clock.getTime() + 1000);
  await requestVerificationService(submit(), deps());
  assert.equal(mailer.sent.length, 0);

  clock = new Date(clock.getTime() + 61_000);
  await requestVerificationService(submit(), deps());
  assert.equal(mailer.sent.length, 1);
});

test("a send recorded nowhere still cools down, so no second message goes out", async () => {
  // The exact shape of a successful send whose markSent write then failed.
  const armed = store.seed({
    email: EMAIL,
    canonical: CANONICAL,
    status: "pending",
    leadId: "aaaaaaaa-bbbb-4ccc-8ddd-0000000000ff",
    expiresAt: new Date(clock.getTime() + 86_400_000).toISOString(),
    sends: 1,
  });
  assert.equal(armed.sentAt, undefined);

  clock = new Date(clock.getTime() + 30_000);
  await requestVerificationService(submit(), deps());
  assert.equal(mailer.sent.length, 0);
});

test("a failed send still counts against the ceiling", async () => {
  mailer.fail = true;
  for (let i = 0; i < VERIFICATION_MAX_SENDS + 2; i++) {
    await requestVerificationService(submit(), deps());
    clock = new Date(clock.getTime() + 61_000);
  }
  const row = await store.findByEmail(CANONICAL, EMAIL);
  assert.equal(row?.sends, VERIFICATION_MAX_SENDS);
});

// ---------------------------------------------------------------------------
// Poll
// ---------------------------------------------------------------------------

test("the original tab reads pending until the link is confirmed", async () => {
  const res = await requestVerificationService(submit(), deps());
  assert.deepEqual(await pollVerificationService(res.handle, deps()), {
    ok: true,
    status: "pending",
  });

  clock = new Date(clock.getTime() + 120_000);
  await confirmVerificationService(mailer.sent[0].token, deps());

  const polled = await pollVerificationService(res.handle, deps());
  assert.equal(polled.status, "verified");
  assert.equal(polled.refCode, "abcd1234");
  assert.equal(
    polled.browserLead?.eventId,
    deterministicMetaEventId(mailer.sent[0].leadId, TEST_SECRET),
  );
});

test("a poll handle carries no address", async () => {
  const res = await requestVerificationService(submit(), deps());
  assert.ok(!res.handle.includes("diver"));
  assert.ok(!res.handle.includes("example.com"));
  for (const part of res.handle.split(".")) {
    const decoded = Buffer.from(part, "base64url").toString("utf8").toLowerCase();
    assert.ok(!decoded.includes("diver@"), `handle segment leaked an address: ${part}`);
  }
});

test("a tampered or aged handle is refused", async () => {
  const res = await requestVerificationService(submit(), deps());
  const parts = res.handle.split(".");

  assert.deepEqual(
    await pollVerificationService(`${parts[0]}.${parts[1]}.${"A".repeat(parts[2].length)}`, deps()),
    { ok: true, status: "expired" },
  );

  clock = new Date(clock.getTime() + 86_400_000 + 1000);
  assert.deepEqual(await pollVerificationService(res.handle, deps()), {
    ok: true,
    status: "expired",
  });
});

// ---------------------------------------------------------------------------
// Conversion eligibility
// ---------------------------------------------------------------------------

test("an abusive claim is recorded for review but mails nobody", async () => {
  // A honeypot alone is mailed. That regression lives in honeypotAutofill.test.ts.
  for (const flag of ["disposable", "headless"]) {
    store = new FakeLeadStore();
    mailer = new FakeMailer();
    nextLeadId = leadIdFactory();

    const res = await requestVerificationService(submit({ flags: [flag], suspect: true }), deps());

    // Somebody else's address must never receive mail because a bot typed it.
    assert.equal(mailer.sent.length, 0, `${flag} still produced a message`);
    assert.equal(res.message, GENERIC_PENDING_MESSAGE);
    assert.ok(res.handle);

    // The row still exists for review, unconfirmable because no link was made.
    const row = await store.findByEmail(CANONICAL, EMAIL);
    assert.equal(row?.status, "pending");
    assert.equal(row?.suspect, true);
    assert.deepEqual(await pollVerificationService(res.handle, deps()), {
      ok: true,
      status: "pending",
    });
  }
});

test("a network far past the shared-office threshold stops producing mail", async () => {
  const res = await requestVerificationService(submit({ networkSendBlocked: true }), deps());

  assert.equal(mailer.sent.length, 0);
  assert.equal(res.message, GENERIC_PENDING_MESSAGE);
  const row = await store.findByEmail(CANONICAL, EMAIL);
  assert.equal(row?.status, "pending");
});

test("a shared-network flag alone still mails and still converts", async () => {
  await requestVerificationService(submit({ flags: ["ip-repeat"], suspect: true }), deps());
  assert.equal(mailer.sent.length, 1);
  clock = new Date(clock.getTime() + 120_000);

  await confirmVerificationService(mailer.sent[0].token, deps());
  assert.equal(dispatched.length, 1);
});

test("the exact live Lead ID column is the one that names an attempt", () => {
  assert.equal(FIELD_LEAD_ID, "Lead ID");
});

// ---------------------------------------------------------------------------
// Attribution
// ---------------------------------------------------------------------------

const META_TOUCH = { utmSource: "meta", utmCampaign: "202607_en_wd", landingPath: "/" };

test("the first accepted submit writes the campaign onto the row", async () => {
  await requestVerificationService(submit({ attribution: META_TOUCH }), deps());

  assert.equal(store.createPendingInputs.length, 1);
  assert.deepEqual(store.createPendingInputs[0].attribution, META_TOUCH);
});

test("a resend cannot rewrite the campaign of a lead already attributed", async () => {
  await requestVerificationService(submit({ attribution: META_TOUCH }), deps());
  // Past the cooldown, so this is a real resend rather than a skipped send.
  clock = new Date(clock.getTime() + 120_000);

  await requestVerificationService(
    submit({ attribution: { utmSource: "newsletter", landingPath: "/privacy" } }),
    deps(),
  );

  // The resend goes through `startAttempt`, which touches no attribution column.
  assert.equal(store.startAttemptCalls, 1);
  assert.equal(store.createPendingInputs.length, 1);
  assert.deepEqual(store.createPendingInputs[0].attribution, META_TOUCH);
});

test("a suppressed submit still records where it came from", async () => {
  await requestVerificationService(
    submit({ flags: ["disposable"], suspect: true, attribution: META_TOUCH }),
    deps(),
  );

  assert.equal(mailer.sent.length, 0);
  assert.deepEqual(store.createPendingInputs[0].attribution, META_TOUCH);
});

test("email signup preserves every selected language for reminders without measurement consent", async () => {
  for (const locale of SUPPORTED_LOCALES) {
    store = new FakeLeadStore();
    mailer = new FakeMailer();
    await requestVerificationService(submit({ locale, measurementConsent: false }), deps());
    const row = await store.findByEmail(CANONICAL, EMAIL);
    assert.ok(row);
    assert.equal(row.signupLocale, locale);
    assert.equal(reminderLocale(row), locale);
  }
});


test("confirmation returns after durable verification while conversion delivery is blocked", async () => {
  await requestVerificationService(submit(), deps());
  let release!: () => void;
  const blocked = new Promise<void>((resolve) => { release = resolve; });
  let held: Promise<unknown> | undefined;
  let completed = false;
  const result = await confirmVerificationService(mailer.sent[0].token, deps({
    scheduleAfterResponse: (task: Promise<unknown>) => { held = task; },
    dispatchVerifiedLead: async () => { await blocked; completed = true; },
  }));
  assert.equal(result.status, "verified");
  assert.equal((await store.findByEmail(CANONICAL, EMAIL))?.emailVerified, true);
  assert.ok(result.completionHandle);
  assert.equal(completed, false);
  const receipt = await pollVerificationService(result.completionHandle!, deps());
  assert.equal(receipt.status, "verified");
  release();
  await held;
  assert.equal(completed, true);
  assert.equal(parseDueWelcome((await store.findByEmail(CANONICAL, EMAIL))?.welcomeSchedule).kind, "due");
  assert.equal(mailer.welcomes.length, 0);
});

test("failed verification storage never schedules integrations or reports success", async () => {
  await requestVerificationService(submit(), deps());
  store.markVerified = async () => { throw new Error("storage_unavailable"); };
  let scheduled = false;
  await assert.rejects(confirmVerificationService(mailer.sent[0].token, deps({
    scheduleAfterResponse: () => { scheduled = true; },
  })), /storage_unavailable/);
  assert.equal(scheduled, false);
});

test("background confirmation honors a withdrawal recorded before Meta dispatch", async () => {
  await requestVerificationService(submit(), deps());
  let release!: () => void;
  const blocked = new Promise<void>((resolve) => { release = resolve; });
  let held: Promise<unknown> | undefined;
  const result = await confirmVerificationService(mailer.sent[0].token, deps({
    scheduleAfterResponse: (task: Promise<unknown>) => { held = task; },
    dispatchGoogleVerified: async () => { await blocked; },
  }));
  const row = await store.findByEmail(CANONICAL, EMAIL);
  await store.recordMeasurementWithdrawal(row!.pageId);
  release();
  await held;
  assert.equal(dispatched.length, 0);
  const receipt = await pollVerificationService(result.completionHandle!, deps());
  assert.equal(receipt.status, "verified");
  assert.equal(receipt.browserLead, undefined);
  assert.equal(receipt.registration, undefined);
});

test("owner QA inbox can request a fresh signed mail after verification without resetting identity", async () => {
  const email = "jay@diveroid.com";
  await requestVerificationService(submit({email,canonical:canonicalEmail(email)}), deps());
  await confirmVerificationService(mailer.sent[0].token, deps());
  const before = await store.findByEmail(canonicalEmail(email),email);
  clock = new Date(clock.getTime()+120000);
  const result = await requestVerificationService(submit({email,canonical:canonicalEmail(email),locale:"en"}), deps());
  assert.equal(result.status,"pending");
  assert.equal(mailer.sent.length,2);
  assert.equal((await pollVerificationService(result.handle,deps())).status,"pending");
  const after = await store.findByEmail(canonicalEmail(email),email);
  assert.equal(after?.leadId,before?.leadId);
  assert.equal(after?.verifiedAt,before?.verifiedAt);
  assert.equal(after?.emailVerified,true);
  assert.equal((await confirmVerificationService(mailer.sent[1].token,deps())).status,"already_verified");
  assert.equal(dispatched.length,0);
  await requestVerificationService(submit({email,canonical:canonicalEmail(email)}),deps());
  assert.equal(mailer.sent.length,2,"cooldown still prevents repeated rapid sends");
});


test("returning subscriber mail is cooled down, but historical send totals do not permanently block it", async () => {
  const before = store.seed({email:EMAIL,canonical:CANONICAL,status:"verified",emailVerified:true,
    sends:12,sentAt:new Date(clock.getTime()-2*86400000).toISOString(),verifiedAt:"2026-07-01T00:00:00.000Z"});
  await requestVerificationService(submit(),deps());
  assert.equal(mailer.sent.length,1);
  await requestVerificationService(submit(),deps());
  assert.equal(mailer.sent.length,1);
  const after = await store.reread(before.pageId);
  assert.equal(after?.verifiedAt,before.verifiedAt);
  assert.equal(after?.emailVerified,true);
  assert.equal((await confirmVerificationService(mailer.sent[0].token,deps())).status,"already_verified");
});
