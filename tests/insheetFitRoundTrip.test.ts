// Email and social signups for the in-sheet arms, end to end against wire-level
// doubles: production Notion queries, mail payloads and report code all run.
// Nothing here touches a network, a real address or a real provider.
import assert from "node:assert/strict";
import { test } from "node:test";
import { exportJWK, exportPKCS8, generateKeyPair, SignJWT } from "jose";

import { canonicalEmail } from "../src/lib/api/abuse.ts";
import { behaviorProperties } from "../src/lib/api/behaviorNotion.ts";
import { segmentContextSchema } from "../src/lib/segments/measurementContract.ts";
import { buildSegmentMeasurementReport } from "../src/lib/segments/measurementReport.ts";
import {
  handleAppleCallback,
  handleGoogleCallback,
  handleSocialStart,
  type SocialHttpDependencies,
} from "../src/lib/socialAuth/http.ts";
import { resetSocialContinuationForTests } from "../src/lib/socialAuth/continuation.ts";
import { readSocialState, resetSocialStateForTests } from "../src/lib/socialAuth/state.ts";
import { createNetworkGate } from "../src/lib/verification/networkGate.ts";
import { createNotionLeadStore, createNotionRequest } from "../src/lib/verification/notionLead.ts";
import { createResendMailer } from "../src/lib/verification/resend.ts";
import {
  confirmVerificationService,
  requestVerificationService,
  type ServiceDependencies,
} from "../src/lib/verification/service.ts";
import { TEST_ENV } from "./helpers/fakes.ts";
import { createFakeNetwork } from "./helpers/fakeNetwork.ts";

const DB = "0123456789abcdef0123456789abcdef";
const NOW = Date.parse("2027-01-02T03:00:00.000Z");
const HOUR = 3_600_000;
const SECRET = "social-auth-secret-must-be-32-bytes";
const UA =
  "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Mobile Safari/537.36";

const keys = await generateKeyPair("RS256", { extractable: true });
const jwk = { ...(await exportJWK(keys.publicKey)), kid: "test-key", alg: "RS256", use: "sig" };
const appleKey = await exportPKCS8(
  (await generateKeyPair("ES256", { extractable: true })).privateKey,
);

const env = {
  ...TEST_ENV,
  NOTION_API_KEY: "fake-notion-token",
  NOTION_DB_ID: DB,
  RESEND_API_KEY: "fake-resend-key",
  RESEND_FROM: "WatchDive <hello@example.test>",
  WATCHDIVE_SOCIAL_AUTH_SECRET: SECRET,
  WATCHDIVE_GOOGLE_AUTH_ENABLED: "true",
  GOOGLE_CLIENT_ID: "google-client",
  GOOGLE_CLIENT_SECRET: "google-client-secret-test",
  WATCHDIVE_APPLE_AUTH_ENABLED: "true",
  APPLE_CLIENT_ID: "com.diveroid.watchdive.web",
  APPLE_TEAM_ID: "TEAMID1234",
  APPLE_KEY_ID: "KEYID12345",
  APPLE_PRIVATE_KEY: appleKey,
};

// A hex first digit that is even is arm A, odd is arm B.
const session = (first: string, tail: number) =>
  `${first}0000000-0000-4000-8000-${String(tail).padStart(12, "0")}`;

function context(sessionId: string, locale: "ko" | "zh-TW", arm?: "A" | "B") {
  return segmentContextSchema.parse({
    experimentId: "wd-landing-segments-20261025",
    variant: "segmented",
    team: "organic",
    sessionId,
    assignedAt: NOW - 60_000,
    qa: false,
    entrySegment: "scuba",
    layoutRevision: "segments-v1",
    locale,
    device: "phone",
    attribution: {},
    ...(arm ? { insheetFit: arm } : {}),
  });
}

function world() {
  resetSocialStateForTests();
  resetSocialContinuationForTests();
  const net = createFakeNetwork(DB);
  const request = createNotionRequest(net.fetch, env);
  const noSleep = async () => {};
  let leads = 0;
  const service = (at = NOW): ServiceDependencies => ({
    store: createNotionLeadStore(request, DB),
    mailer: createResendMailer(env, net.fetch, noSleep),
    env,
    now: () => new Date(at),
    sleep: noSleep,
    leadId: () =>
      `aaaaaaaa-bbbb-4ccc-8ddd-${String(++leads + at)
        .padStart(12, "0")
        .slice(-12)}`,
    dispatchVerifiedLead: async () => true,
    dispatchSubmitLead: async () => true,
  });
  const http = (): SocialHttpDependencies => ({
    env,
    now: () => new Date(NOW),
    serviceDependencies: service(),
    isClosed: async () => false,
    log: () => {},
    networkGate: createNetworkGate(),
  });

  async function social(
    provider: "google" | "apple",
    experiment: ReturnType<typeof context>,
    claims: Record<string, unknown>,
  ) {
    const started = await handleSocialStart(
      new Request("https://watchdive.diveroid.com/api/auth/start", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "user-agent": UA,
          origin: "https://watchdive.diveroid.com",
          "sec-fetch-site": "same-origin",
        },
        body: JSON.stringify({
          provider,
          source: "hero",
          segment: "scuba",
          locale: experiment.locale,
          measurementConsent: true,
          attribution: { landingPath: experiment.locale === "ko" ? "/ko/scuba" : "/zh-tw/scuba" },
          experiment,
        }),
      }),
      http(),
    );
    assert.equal(started.status, 200);
    const cookie = (started.headers.get("set-cookie") ?? "").split(";")[0];
    const bound = readSocialState(cookie.slice(cookie.indexOf("=") + 1), SECRET, env, NOW);
    assert.ok(bound);
    assert.deepEqual(bound.experiment, experiment, "session and arm survive the provider trip");
    const idToken = await new SignJWT({
      iss: provider === "google" ? "https://accounts.google.com" : "https://appleid.apple.com",
      aud: provider === "google" ? "google-client" : "com.diveroid.watchdive.web",
      email_verified: true,
      nonce: bound.nonce,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 600,
      ...claims,
    })
      .setProtectedHeader({ alg: "RS256", kid: "test-key", typ: "JWT" })
      .sign(keys.privateKey);
    const fetchImpl = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/token"))
        return Response.json({
          access_token: "access-token-test",
          token_type: "Bearer",
          expires_in: 3600,
          id_token: idToken,
        });
      return Response.json({ keys: [jwk] });
    }) as typeof fetch;
    const response =
      provider === "google"
        ? await handleGoogleCallback(
            new Request(
              `https://watchdive.diveroid.com/api/auth/google/callback?code=fake-code&state=${bound.state}`,
              { headers: { cookie, "user-agent": UA } },
            ),
            { ...http(), fetchImpl },
          )
        : await handleAppleCallback(
            new Request("https://watchdive.diveroid.com/api/auth/apple/callback", {
              method: "POST",
              headers: {
                cookie,
                "user-agent": UA,
                "content-type": "application/x-www-form-urlencoded",
              },
              body: new URLSearchParams({ code: "fake-code", state: bound.state }).toString(),
            }),
            { ...http(), fetchImpl },
          );
    const location = new URL(response.headers.get("location") ?? "");
    return { location, auth: location.searchParams.get("auth") };
  }

  async function emailSubmit(email: string, experiment: ReturnType<typeof context>) {
    return requestVerificationService(
      {
        email,
        canonical: canonicalEmail(email),
        source: "hero",
        attribution: { landingPath: "/ko/scuba" },
        flags: [],
        suspect: false,
        measurementConsent: true,
        locale: experiment.locale,
        networkSendBlocked: false,
        experiment,
      },
      service(),
    );
  }

  async function confirm(email: string, at = NOW + HOUR) {
    const mail = net.resend
      .to(email)
      .filter((m) => m.idempotencyKey.startsWith("watchdive-verification-"))
      .at(-1);
    assert.ok(mail, "a confirmation mail was captured by the fake");
    const token = /https:\/\/\S+#(\S+)/.exec(mail.body.text as string)?.[1] ?? "";
    return confirmVerificationService(token, service(at));
  }

  async function rows() {
    const result = await request("POST", `databases/${DB}/query`, {});
    return result.results as { properties: Record<string, unknown> }[];
  }

  return { net, social, emailSubmit, confirm, rows };
}

function behaviour(c: ReturnType<typeof context>, clicks: { id: string; x: number; y: number }[]) {
  return {
    properties: behaviorProperties(
      {
        sessionId: c.sessionId,
        locale: c.locale,
        device: "phone",
        viewportW: 390,
        viewportH: 844,
        timezone: "Asia/Seoul",
        durationSec: 20,
        maxScroll: 30,
        referrerHost: "",
        utmSource: "",
        utmMedium: "",
        utmCampaign: "",
        sections: [],
        clicks,
        experiment: c,
        funnel: { exposed: true, formVisible: true, formFocused: false, submitAttempted: false },
      } as Parameters<typeof behaviorProperties>[0],
      "KR",
    ),
  };
}

test("email, Google and Apple count once per session in one primary metric", async () => {
  const w = world();
  const email = context(session("2", 1), "ko", "A");
  const gmail = context(session("3", 2), "ko", "B");
  const external = context(session("5", 3), "zh-TW", "B");
  const apple = context(session("4", 4), "zh-TW", "A");
  const relay = context(session("7", 5), "ko", "B");
  const returning = context(session("9", 6), "ko", "B");
  const silent = context(session("6", 7), "ko", "A");

  // Email: request, fake mail, confirm. A repeated submit and a repeated link add nothing.
  await w.emailSubmit("fixture-mail@example.test", email);
  await w.emailSubmit("fixture-mail@example.test", email);
  assert.equal((await w.confirm("fixture-mail@example.test")).status, "verified");
  await w.confirm("fixture-mail@example.test", NOW + 2 * HOUR);

  // Google, authoritative address: verified on return.
  const first = await w.social("google", gmail, { sub: "g-1", email: "fixture.one@gmail.com" });
  assert.equal(first.auth, "confirmed");
  assert.equal(first.location.pathname, "/ko/scuba");
  assert.equal(first.location.hash, "#signup-middle");
  for (const secretPart of ["@", gmail.sessionId, "insheetFit"])
    assert.equal(first.location.href.includes(secretPart), false);

  // The same account in a later session is not a new signup for that session.
  const again = await w.social("google", returning, { sub: "g-1", email: "fixture.one@gmail.com" });
  assert.equal(again.auth, "confirmed");

  // Google with an outside address: one mail, then the link verifies it.
  const mailed = await w.social("google", external, {
    sub: "g-2",
    email: "fixture-external@example.test",
  });
  assert.equal(mailed.auth, "check-email");
  assert.equal((await w.confirm("fixture-external@example.test")).status, "verified");

  // Apple, and an Apple relay address that cannot be mailed yet.
  assert.equal(
    (await w.social("apple", apple, { sub: "a-1", email: "fixture@icloud.com" })).auth,
    "confirmed",
  );
  assert.equal(
    (
      await w.social("apple", relay, {
        sub: "a-2",
        email: "fixture@privaterelay.appleid.com",
        is_private_email: true,
      })
    ).auth,
    "pending",
  );

  const rows = await w.rows();
  assert.equal(rows.length, 5, "one row per person, however they came back");
  const text = (p: unknown) =>
    ((p as { rich_text?: { plain_text: string }[] })?.rich_text ?? [])
      .map((part) => part.plain_text)
      .join("");
  for (const row of rows) {
    assert.equal(text(row.properties["Email marketing consent"]), "", "never collected, never set");
    assert.match(text(row.properties["Landing path"]), /^\/(ko|zh-tw)\/scuba$/);
    assert.equal(text(row.properties["UTM Campaign"]), "");
    assert.equal(text(row.properties["UTM Content"]), "");
    const stored = JSON.parse(text(row.properties["Conversion experiment"]));
    assert.match(stored.insheetFit, /^[AB]$/);
    assert.equal(JSON.stringify(stored).includes("@"), false);
  }
  assert.deepEqual(w.net.unexpected, []);

  const all = [email, gmail, external, apple, relay, returning, silent];
  const report = buildSegmentMeasurementReport({
    now: NOW + 49 * HOUR,
    exposureFrom: NOW - HOUR,
    exposureTo: NOW,
    behavior: {
      availability: "ok",
      truncated: false,
      pages: all.flatMap((c) => {
        // A second server instance writes a second row; only the later one has the arm.
        const { insheetFit, ...before } = c;
        return [
          behaviour(before as typeof c, []),
          behaviour(
            c,
            insheetFit === "B" && c === gmail ? [{ id: "wd-fit-select", x: 1, y: 1 }] : [],
          ),
        ];
      }),
    },
    leads: { availability: "ok", column: "present", truncated: false, pages: rows },
  });
  assert.equal(report.quality.inconsistentSessions, 0);
  assert.equal(report.quality.mismatchedLeads, 0);
  const arms = report.byInsheetFit!;
  assert.equal(arms.A.matureSessions, 3);
  assert.equal(arms.A.matureVerifiedSessions, 2);
  assert.deepEqual(arms.A.matureVerifiedByMethod, { email: 1, google: 0, apple: 1 });
  assert.equal(arms.B.matureSessions, 4);
  assert.equal(arms.B.matureVerifiedSessions, 2, "relay pending and the returning account are out");
  assert.deepEqual(arms.B.matureVerifiedByMethod, { email: 0, google: 2, apple: 0 });
  // Selection is reported beside the primary metric and does not change it.
  assert.equal(arms.B.matureModelSelectorSessions, 1);
  assert.equal(arms.A.matureModelSelectorSessions, 0);
});

test("a verification later than 48 hours and a two-arm session are not counted", async () => {
  const w = world();
  const late = context(session("2", 8), "ko", "A");
  await w.emailSubmit("fixture-late@example.test", late);
  await w.confirm("fixture-late@example.test", NOW + HOUR);
  const rows = await w.rows();
  (rows[0].properties["Verified at"] as { date: { start: string } }).date.start = new Date(
    late.assignedAt + 48 * HOUR + 1,
  ).toISOString();
  const torn = context(session("3", 9), "ko", "B");
  const report = buildSegmentMeasurementReport({
    now: NOW + 60 * HOUR,
    exposureFrom: NOW - HOUR,
    exposureTo: NOW,
    behavior: {
      availability: "ok",
      truncated: false,
      pages: [
        behaviour(late, []),
        behaviour(torn, []),
        behaviour({ ...torn, insheetFit: "A" }, []),
      ],
    },
    leads: { availability: "ok", column: "present", truncated: false, pages: rows },
  });
  assert.equal(report.byInsheetFit!.A.matureSessions, 1);
  assert.equal(report.byInsheetFit!.A.matureVerifiedSessions, 0);
  assert.equal(report.byInsheetFit!.B.matureSessions, 0);
  assert.equal(report.quality.inconsistentSessions, 1);
});
