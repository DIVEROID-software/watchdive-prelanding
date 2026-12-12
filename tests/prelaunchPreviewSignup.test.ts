import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  PREVIEW_SIGNUP_ALREADY_VERIFIED,
  PREVIEW_SIGNUP_ERROR,
  PREVIEW_SIGNUP_EXPIRED,
  PREVIEW_SIGNUP_INVALID_EMAIL,
  PREVIEW_SIGNUP_VERIFIED,
  previewPollResponse,
  previewSignupResponse,
  publicPoll,
} from "../src/lib/prelaunchPreview/signupRequest.ts";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const PENDING = "If this address can receive email, a confirmation link is on its way. Open it to confirm.";
const CLOSED = "The pre-launch list is full. WatchDive launches on Kickstarter on January 12, 2027.";

function request(body: unknown, origin = "https://watchdive.diveroid.com") {
  return new Request("https://watchdive.diveroid.com/api/prelaunch-preview/signup", {
    method: "POST",
    headers: {
      origin,
      "content-type": "application/json",
      referer: "https://watchdive.diveroid.com/prelaunch-preview?utm_source=qa",
      "sec-fetch-site": "same-origin",
    },
    body: JSON.stringify(body),
  });
}

test("preview signup reuses the waitlist result and does not call the join twice", async () => {
  let calls = 0;
  const response = await previewSignupResponse(
    request({
      email: "Person@Example.com",
      placement: "hero",
      measurementConsent: true,
      fbp: "fb.1.should-not-pass",
      attribution: { utmSource: "qa", landingPath: "/scuba", fbclid: "click" },
    }),
    async (input) => {
      calls += 1;
      assert.equal(input.email, "person@example.com");
      assert.equal(input.source, "hero");
      assert.equal(input.locale, "en");
      assert.equal(input.measurementConsent, true);
      assert.equal(input.emailMarketingConsent, false);
      assert.equal(input.attribution?.utmSource, "qa");
      assert.equal(input.attribution?.fbclid, "click");
      assert.equal(input.attribution?.landingPath, "/prelaunch-preview");
      assert.equal("fbp" in input, false);

      return { status: "pending", message: PENDING, handle: "a".repeat(20) };
    },
  );
  assert.equal(calls, 1);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body, { ok: true, status: "pending", message: PENDING, handle: "a".repeat(20) });
});

test("reservation placement is the offer source and a honeypot is forwarded", async () => {
  const response = await previewSignupResponse(
    new Request("https://watchdive.diveroid.com/api/prelaunch-preview/signup", {
      method: "POST",
      headers: {
        origin: "https://watchdive.diveroid.com",
        "content-type": "application/json",
        referer: "https://watchdive.diveroid.com/prelaunch-preview/reservation",
      },
      body: JSON.stringify({ email: "person@example.com", placement: "offer", honeypot: "bot" }),
    }),
    async (input) => {
      assert.equal(input.source, "offer");
      assert.equal(input.honeypot, "bot");
      assert.equal(input.attribution?.landingPath, "/prelaunch-preview/reservation");
      return { status: "pending", message: PENDING, handle: "b".repeat(20) };
    },
  );
  assert.equal(response.status, 200);
});

test("invalid email, closed list, already verified, and a thrown join stay off the CRM", async () => {
  let calls = 0;
  const join = async () => {
    calls += 1;
    return { status: "closed", message: CLOSED };
  };
  const invalid = await previewSignupResponse(request({ email: "not-an-email", placement: "hero" }), join);
  assert.equal(calls, 0);
  assert.equal(invalid.status, 400);
  assert.deepEqual(await invalid.json(), {
    ok: false,
    status: "invalid",
    message: PREVIEW_SIGNUP_INVALID_EMAIL,
  });

  const closed = await previewSignupResponse(request({ email: "person@example.com", placement: "hero" }), join);
  assert.equal(calls, 1);
  assert.deepEqual(await closed.json(), { ok: true, status: "closed", message: CLOSED });

  const already = await previewSignupResponse(
    request({ email: "person@example.com", placement: "hero" }),
    async () => ({ status: "already_verified", message: "", handle: "c".repeat(20) }),
  );
  const alreadyBody = await already.json();
  assert.equal(alreadyBody.status, "already_verified");
  assert.equal(alreadyBody.message, PREVIEW_SIGNUP_ALREADY_VERIFIED);
  assert.equal("handle" in alreadyBody, false);

  const failed = await previewSignupResponse(
    request({ email: "person@example.com", placement: "hero" }),
    async () => {
      throw new Error("NOTION_WAITLIST_DB_ID is not set");
    },
  );
  assert.equal(failed.status, 500);
  const failedBody = await failed.json();
  assert.equal(failedBody.message, PREVIEW_SIGNUP_ERROR);
  assert.equal(JSON.stringify(failedBody).includes("NOTION"), false);
});

test("a cross-origin post never reaches the join", async () => {
  let calls = 0;
  const response = await previewSignupResponse(
    request({ email: "person@example.com", placement: "hero" }, "https://evil.example"),
    async () => {
      calls += 1;
      return { status: "pending", message: PENDING, handle: "d".repeat(20) };
    },
  );
  assert.equal(calls, 0);
  assert.equal(response.status, 403);
});

test("poll results expose confirmation state without referral or pixel fields", async () => {
  assert.deepEqual(publicPoll({ status: "verified", refCode: "secret", browserLead: { eventId: "lead" } } as { status: string }), {
    ok: true,
    status: "verified",
    message: PREVIEW_SIGNUP_VERIFIED,
  });
  assert.deepEqual(publicPoll({ status: "pending" }), { ok: true, status: "pending" });
  assert.deepEqual(publicPoll({ status: "expired" }), {
    ok: true,
    status: "expired",
    message: PREVIEW_SIGNUP_EXPIRED,
  });
  let seen = "";
  const response = await previewPollResponse(
    new Request("https://watchdive.diveroid.com/api/prelaunch-preview/poll", {
      method: "POST",
      headers: { origin: "https://watchdive.diveroid.com", "content-type": "application/json" },
      body: JSON.stringify({ handle: "e".repeat(24), refCode: "nope" }),
    }),
    async (handle) => {
      seen = handle;
      return { status: "verified", refCode: "secret" };
    },
  );
  assert.equal(seen, "e".repeat(24));
  assert.deepEqual(await response.json(), {
    ok: true,
    status: "verified",
    message: PREVIEW_SIGNUP_VERIFIED,
  });
});

test("production routes call the waitlist service and the copy matches the marketing site", () => {
  const signup = read("src/routes/api.prelaunch-preview.signup.ts");
  const poll = read("src/routes/api.prelaunch-preview.poll.ts");
  const respond = read("src/lib/prelaunchPreview/respond.ts");
  const behavior = read("public/prelaunch-preview/behavior.js");
  const contracts = read("src/lib/verification/contracts.ts");
  const social = read("src/lib/socialAuthResultCopy.ts");
  const toasts = read("src/lib/i18n/frozen-landing-en.ts");
  assert.match(signup, /joinWaitlist\(\{ data: input \}\)/);
  assert.match(poll, /pollVerification\(\{ data: \{ handle \} \}\)/);
  assert.doesNotMatch(signup + poll + behavior, /stripe|createPending\(|notion\.so|\/api\/reservation/);
  assert.match(contracts, /If this address can receive email, a confirmation link is on its way\. Open it to confirm\./);
  assert.equal(PREVIEW_SIGNUP_ALREADY_VERIFIED, "Your email address is already confirmed.");
  assert.match(social, /You're signed up for WatchDive launch updates\./);
  assert.match(toasts, /Something went wrong\. Please try again\./);
  assert.ok(respond.includes('location: "/prelaunch-preview/discussions#ask"'));
  assert.match(respond, /status: 302/);
  assert.match(behavior, /Your email is confirmed\./);
});


test("refusal and Global Privacy Control omit browser and click identifiers", async () => {
  for (const gpc of [true, false]) {
    const req = request({ email: "person@example.com", placement: "hero", measurementConsent: gpc,
      fbp: "fb.1.123456.123", googleClientId: "123.456", attribution: { fbclid: "click", utmSource: "campaign" } });
    if (gpc) req.headers.set("sec-gpc", "1");
    const response = await previewSignupResponse(req, async input => {
      assert.equal(input.measurementConsent, false);
      assert.equal(input.fbp, undefined);
      assert.equal(input.googleClientId, undefined);
      assert.equal(input.attribution?.fbclid, undefined);
      assert.equal(input.attribution?.utmSource, "campaign");
      return { status: "closed" };
    });
    assert.equal(response.status, 200);
  }
});
