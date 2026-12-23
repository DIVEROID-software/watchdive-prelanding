// Browser autofill of a hidden name=company field was stored as a honeypot and
// the verification message was dropped (2026-10-31). Since 2026-12-23 a filled
// honeypot mails nobody again; the form itself discounts autofill, and asking
// again goes out clean. They use fakes only: no network, no customer row, no live mail.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { canonicalEmail } from "../src/lib/api/abuse.ts";
import {
  MEASUREMENT_CONSENT_WITHHELD,
  VERIFICATION_TTL_MS,
  conversionBlocked,
  verificationSendBlocked,
} from "../src/lib/verification/contracts.ts";
import {
  confirmVerificationService,
  pollVerificationService,
  requestVerificationService,
} from "../src/lib/verification/service.ts";
import { honeypotValue } from "../src/lib/honeypotField.ts";
import { FakeLeadStore, FakeMailer, TEST_ENV, leadIdFactory } from "./helpers/fakes.ts";

const EMAIL = "diver@example.com";
const CANONICAL = canonicalEmail(EMAIL);

function read(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
}

test("signup and return traps are not organization autofill fields", () => {
  const signup = read("src/routes/index.tsx");
  const reservation = read("src/components/reservation/ReturnLinkForm.tsx");
  const brutal = read("src/styles-brutal.css");
  for (const source of [signup, reservation]) {
    assert.equal(source.includes('name="company"'), false);
    assert.ok(source.includes('name="wd_hp"'));
    assert.ok(source.includes('autoComplete="off"'));
    assert.ok(source.includes('data-1p-ignore="true"'));
    assert.ok(source.includes('data-lpignore="true"'));
    assert.ok(source.includes('data-bwignore="true"'));
  }
  assert.ok(brutal.includes(':not([name="wd_hp"])'));
  assert.equal(brutal.includes('name="company"'), false);
  // The reservation POST keeps the old JSON key so a cached client still parses.
  const client = read("src/components/reservation/returnClient.ts");
  assert.ok(client.includes("company: input.honeypot"));
});

test("a stored honeypot flag alone does not block a later clean attempt and still blocks a conversion", () => {
  assert.equal(verificationSendBlocked(["honeypot"]), false);
  assert.equal(verificationSendBlocked(["honeypot", "ip-repeat"]), false);
  assert.equal(verificationSendBlocked(["disposable"]), true);
  assert.equal(verificationSendBlocked(["headless"]), true);
  assert.equal(verificationSendBlocked(["honeypot", "disposable"]), true);
  assert.equal(conversionBlocked(["honeypot"]), true);
});

function harness() {
  const store = new FakeLeadStore();
  const mailer = new FakeMailer();
  const dispatched: { eventId: string }[] = [];
  const clock = new Date("2026-10-31T05:29:00.000Z");
  const deps = {
    store,
    mailer,
    env: TEST_ENV,
    now: () => clock,
    leadId: leadIdFactory(),
    refCode: () => "abcd1234",
    sleep: async () => {},
    dispatchVerifiedLead: async (input: { eventId: string }) => {
      dispatched.push(input);
    },
  };
  return { store, mailer, dispatched, clock, deps };
}

function submit(overrides: Record<string, unknown> = {}) {
  return {
    email: EMAIL,
    canonical: CANONICAL,
    source: "hero" as const,
    flags: [] as string[],
    suspect: false,
    measurementConsent: true,
    networkSendBlocked: false,
    ...overrides,
  };
}

test("a new honeypot-only signup is kept for review and mails nobody", async () => {
  const { store, mailer, dispatched, deps } = harness();
  await requestVerificationService(submit({ flags: ["honeypot"], suspect: true }), deps);
  assert.equal(mailer.sent.length, 0);
  assert.equal(mailer.welcomes.length, 0);
  assert.equal(dispatched.length, 0);
  const row = await store.findByEmail(CANONICAL, EMAIL);
  assert.equal(row?.status, "pending");
  assert.equal(row?.emailVerified, false);
  assert.equal(row?.suspect, true);
  assert.deepEqual(row?.flags, ["honeypot"]);
  assert.equal(row?.sentAt, undefined);
  assert.equal(store.createPendingInputs[0].measurementState, MEASUREMENT_CONSENT_WITHHELD);
});

test("the after-response path schedules no mail for a honeypot submit", async () => {
  const { store, mailer, deps } = harness();
  const tasks: Promise<unknown>[] = [];
  const scheduleAfterResponse = (task: Promise<unknown>) => void tasks.push(task);
  await requestVerificationService(
    submit({ flags: ["honeypot"], suspect: true }),
    { ...deps, scheduleAfterResponse },
  );
  assert.equal(tasks.length, 0);
  assert.equal(mailer.sent.length, 0);
  assert.equal(store.createPendingInputs.length, 1);
  await requestVerificationService(
    submit({ email: "clean@example.com", canonical: canonicalEmail("clean@example.com") }),
    { ...deps, scheduleAfterResponse },
  );
  await Promise.all(tasks);
  assert.equal(tasks.length, 1);
  assert.equal(mailer.sent.length, 1);
});

test("the answer to a honeypot submit has the shape of a normal one", async () => {
  for (const measurementConsent of [true, false]) {
    const trapped = harness();
    const clean = harness();
    const a = await requestVerificationService(
      submit({ flags: ["honeypot"], suspect: true, measurementConsent }), trapped.deps);
    const b = await requestVerificationService(submit({ measurementConsent }), clean.deps);
    assert.deepEqual(Object.keys(a), Object.keys(b));
    assert.deepEqual({ ...a, handle: "" }, { ...b, handle: "" });
    // The consent bit and the issue time are readable in the handle.
    const readable = (handle: string) => handle.split(".").slice(1, 3);
    assert.deepEqual(readable(a.handle), readable(b.handle));
    assert.deepEqual(a.handle.split(".").map((part) => part.length), b.handle.split(".").map((part) => part.length));
    assert.deepEqual(await pollVerificationService(a.handle, trapped.deps), await pollVerificationService(b.handle, clean.deps));
  }
});

test("a person the honeypot caught gets one mail by asking again, and can confirm", async () => {
  const box = harness();
  const { store, mailer, dispatched } = box;
  await requestVerificationService(
    submit({ flags: ["honeypot"], suspect: true, emailMarketingConsent: false }), box.deps);
  assert.equal(mailer.sent.length, 0);
  assert.match(store.createPendingInputs[0].emailMarketingConsent ?? "", /declined/);
  // The inbox card opens "resend" after 60 seconds; the server allows it then.
  const later = { ...box.deps, now: () => new Date(box.clock.getTime() + 60_000) };
  await requestVerificationService(submit(), later);
  assert.equal(mailer.sent.length, 1);
  assert.equal(mailer.sent[0].to, EMAIL);
  assert.equal(store.createPendingInputs.length, 1);
  assert.equal((await confirmVerificationService(mailer.sent[0].token, later)).status, "verified");
  const row = await store.findByEmail(CANONICAL, EMAIL);
  assert.equal(row?.emailVerified, true);
  assert.match(row?.emailMarketingConsent ?? "", /declined/, "the first refusal survives the resend");
  // The review mark stays, so nothing is counted or welcomed for it.
  assert.deepEqual(row?.flags, ["honeypot"]);
  assert.equal(mailer.welcomes.length, 0);
  assert.equal(dispatched.length, 0);
});

test("a honeypot submit for a confirmed address mails nobody; a clean one still gets a link", async () => {
  const box = harness();
  box.store.seed({ email: EMAIL, canonical: CANONICAL, status: "verified", emailVerified: true,
    leadId: "aaaaaaaa-bbbb-4ccc-8ddd-0000000000aa" });
  await requestVerificationService(submit({ flags: ["honeypot"], suspect: true }), box.deps);
  assert.equal(box.mailer.sent.length, 0);
  await requestVerificationService(submit(), box.deps);
  assert.equal(box.mailer.sent.length, 1);
});

const field = (selector?: string, unsupported: string[] = []) => ({
  matches(candidate: string) {
    if (unsupported.includes(candidate)) throw new SyntaxError("unknown pseudo-class");
    return candidate === selector;
  },
});
const formWith = (input: unknown) => ({ querySelector: () => input });

test("only a value the browser's autofill put there is sent as empty", async () => {
  assert.equal(honeypotValue(formWith(field()), ""), "");
  assert.equal(honeypotValue(formWith(field()), "  "), "");
  assert.equal(honeypotValue(formWith(field()), "bot"), "bot");
  assert.equal(honeypotValue(null, "bot"), "bot");
  assert.equal(honeypotValue(formWith(null), "bot"), "bot");
  assert.equal(honeypotValue(formWith(field(":autofill")), "Acme"), "");
  assert.equal(honeypotValue(formWith(field(":-webkit-autofill", [":autofill"])), "Acme"), "");
  assert.equal(honeypotValue(formWith(field(undefined, [":autofill", ":-webkit-autofill"])), "bot"), "bot");
  // The server turns a non-empty value into the flag; an autofilled one is clean.
  for (const [input, mails] of [[field(":autofill"), 1], [field(), 0]] as const) {
    const { mailer, deps } = harness();
    const sent = honeypotValue(formWith(input), "Acme");
    await requestVerificationService(submit(sent.trim() ? { flags: ["honeypot"], suspect: true } : {}), deps);
    assert.equal(mailer.sent.length, mails);
  }
});

test("every signup page uses the rule and leaves a clean way to ask again", () => {
  const main = read("src/routes/index.tsx");
  assert.ok(main.includes("honeypotValue(e.currentTarget, hp)"));
  assert.ok(main.includes("submit(submitEventId, trapped)"));
  assert.ok(main.includes("const res = await submit();"), "resend carries no honeypot");
  const italian = read("src/routes/it.scuba.tsx");
  assert.equal(italian.includes("website"), false);
  assert.ok(italian.includes("name={HONEYPOT_FIELD_NAME}"));
  assert.ok(italian.includes("honeypotValue(form, "));
  assert.ok(italian.includes("trap.value = ''"));
  // The standalone preview script carries its own copy of the same rule.
  const preview = read("public/prelaunch-preview/behavior.js");
  const start = preview.indexOf("  function honeypotValue(");
  const rule = preview.slice(start, preview.indexOf("  function ensureHoneypot("));
  const value = new Function(`${rule}; return honeypotValue;`)() as (form: unknown) => string;
  assert.equal(value(formWith({ ...field(), value: "bot" })), "bot");
  assert.equal(value(formWith({ ...field(":autofill"), value: "Acme" })), "");
  assert.equal(value(formWith({ ...field(":-webkit-autofill", [":autofill"]), value: "Acme" })), "");
  assert.equal(value(formWith(null)), "");
  assert.ok(preview.includes('if (trap) trap.value = "";'));
});

test("disposable, headless, and a honeypot plus either of them still mail nobody", async () => {
  for (const flags of [["disposable"], ["headless"], ["honeypot", "disposable"], ["honeypot", "headless"]]) {
    const { store, mailer, deps } = harness();
    await requestVerificationService(submit({ flags, suspect: true }), deps);
    assert.equal(mailer.sent.length, 0, flags.join("+"));
    const row = await store.findByEmail(CANONICAL, EMAIL);
    assert.equal(row?.status, "pending");
    assert.equal(row?.emailVerified, false);
    assert.equal(row?.suspect, true);
  }
});

test("a honeypot replay does not replace a live confirmation link", async () => {
  const { store, mailer, deps } = harness();
  await requestVerificationService(submit(), deps);
  const live = await store.findByEmail(CANONICAL, EMAIL);
  assert.equal(mailer.sent.length, 1);
  const attempts = store.startAttemptCalls;
  await requestVerificationService(submit({ flags: ["honeypot"], suspect: true }), deps);
  const after = await store.findByEmail(CANONICAL, EMAIL);
  assert.equal(after?.leadId, live?.leadId);
  assert.equal(after?.sentAt, live?.sentAt);
  assert.equal(after?.sends, live?.sends);
  assert.equal(store.startAttemptCalls, attempts);
  assert.equal(mailer.sent.length, 1);
});

test("a later clean submit can mail an existing honeypot row without clearing the flag", async () => {
  const box = harness();
  const started = box.clock.getTime() - 120_000;
  box.store.seed({
    email: EMAIL,
    canonical: CANONICAL,
    flags: ["honeypot"],
    suspect: true,
    leadId: "aaaaaaaa-bbbb-4ccc-8ddd-0000000000aa",
    sends: 1,
    expiresAt: new Date(started + VERIFICATION_TTL_MS).toISOString(),
    signedUpAt: new Date(started).toISOString(),
  });
  await requestVerificationService(submit(), box.deps);
  assert.equal(box.mailer.sent.length, 1);
  assert.equal(box.mailer.welcomes.length, 0);
  const row = await box.store.findByEmail(CANONICAL, EMAIL);
  assert.equal(row?.suspect, true);
  assert.deepEqual(row?.flags, ["honeypot"]);
  assert.equal(row?.emailVerified, false);
  assert.equal(box.store.startAttemptCalls, 1);
});

test("a network block still sends no verification mail", async () => {
  const { mailer, deps } = harness();
  await requestVerificationService(submit({ networkSendBlocked: true }), deps);
  assert.equal(mailer.sent.length, 0);
});
