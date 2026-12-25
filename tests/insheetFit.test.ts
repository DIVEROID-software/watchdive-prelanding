import assert from "node:assert/strict";
import { test } from "node:test";
import { INSHEET_FIT, insheetFitArm, untaggedDirectVisit } from "../src/lib/segments/insheetFit.ts";
import { FIT_UNTIL, koFitArm } from "../src/lib/segments/koFitPilot.ts";
import type { SegmentMeasurementContext } from "../src/lib/segments/measurementContract.ts";
import {
  encodeBehaviorSections,
  encodeLeadExperiment,
  parseBehaviorSections,
  parseLeadExperiment,
  persistableExperimentContext,
} from "../src/lib/conversionExperimentContract.ts";
import { parseEmailMarketingConsent } from "../src/lib/verification/emailMarketingConsent.ts";

const starts = FIT_UNTIL + 3600000;
const flight = { starts, ends: starts + 14 * 86400000 };
const ctx: SegmentMeasurementContext = {
  experimentId: "wd-landing-segments-20261025",
  variant: "segmented",
  team: "organic",
  sessionId: "00112233-4455-4677-8899-aabbccddeeff",
  assignedAt: starts,
  qa: false,
  entrySegment: "scuba",
  layoutRevision: "segments-v1",
  locale: "ko",
  device: "phone",
  attribution: {},
};
const visit = {
  now: starts + 1000,
  pathname: "/ko/scuba",
  search: "",
  hash: "",
  referrer: "",
  userAgent: "Mozilla/5.0 (iPhone) Mobile Safari",
  country: "KR",
  measurement: true,
  mobile: true,
  campaignRemembered: false,
};

test("the in-sheet check ships switched off", () => {
  assert.equal(INSHEET_FIT, null);
  assert.equal(insheetFitArm(INSHEET_FIT, ctx, visit), null);
});

test("Korean and Taiwanese untagged phone visits split on the first hex digit", () => {
  assert.equal(insheetFitArm(flight, ctx, visit), "A");
  assert.equal(
    insheetFitArm(flight, { ...ctx, sessionId: "10112233-4455-4677-8899-aabbccddeeff" }, visit),
    "B",
  );
  assert.equal(
    insheetFitArm(
      flight,
      { ...ctx, locale: "zh-TW" },
      { ...visit, pathname: "/zh-tw/scuba", country: "TW" },
    ),
    "A",
  );
});

test("no overlap with the Korean first-screen shortcut, even if the flight starts early", () => {
  const early = { starts: FIT_UNTIL - 86400000, ends: flight.ends };
  const during = FIT_UNTIL - 1000;
  const old = { ...ctx, assignedAt: during };
  assert.notEqual(koFitArm(old, during), null);
  assert.equal(insheetFitArm(early, old, { ...visit, now: during }), null);
  // A session assigned during the shortcut stays out after it ends.
  assert.equal(insheetFitArm(early, old, { ...visit, now: starts }), null);
  assert.equal(koFitArm(ctx, visit.now), null);
});

test("tagged visits and ad visits that lost their tags stay on the normal sheet", () => {
  for (const patch of [
    { search: "?utm_source=ig" },
    { search: "?fbclid=abc" },
    { search: "?gclid=abc" },
    { search: "?ref=friend" },
    { referrer: "https://l.instagram.com/" },
    { referrer: "https://m.facebook.com/" },
    { referrer: "android-app://com.instagram.android" },
    { userAgent: "Mozilla/5.0 (iPhone) Instagram 300.0" },
    { userAgent: "Mozilla/5.0 [FBAN/FBIOS;FBAV/450]" },
    { campaignRemembered: true },
  ])
    assert.equal(insheetFitArm(flight, ctx, { ...visit, ...patch }), null, JSON.stringify(patch));
  assert.equal(untaggedDirectVisit({ ...visit, referrer: "https://www.google.com/" }), true);
  assert.equal(
    insheetFitArm(flight, { ...ctx, attribution: { adId: "990000000000000001" } }, visit),
    null,
  );
});

test("consent, device, country, route, window and QA gates", () => {
  for (const patch of [
    { measurement: false },
    { mobile: false },
    { country: "TW" },
    { country: undefined },
    { pathname: "/ko/freediving" },
    { pathname: "/ko/launch/scuba" },
    { hash: "#verify" },
    { now: flight.ends },
  ])
    assert.equal(insheetFitArm(flight, ctx, { ...visit, ...patch }), null, JSON.stringify(patch));
  for (const patch of [
    { qa: true },
    { locale: "ja" as const },
    { device: "desktop" as const },
    { entrySegment: "freediving" as const },
    { assignedAt: starts - 1 },
  ])
    assert.equal(insheetFitArm(flight, { ...ctx, ...patch }, visit), null, JSON.stringify(patch));
});

test("the arm keeps the same session id from behaviour row to signup row, with no personal data", () => {
  const stamped = { ...ctx, insheetFit: "B" as const };
  const row = parseBehaviorSections(
    encodeBehaviorSections("hero 4s", stamped, {
      exposed: true,
      formVisible: false,
      formFocused: false,
      submitAttempted: false,
    }),
  );
  const submit = { ...stamped, acquisitionPlacement: "entry-popup" as const };
  const lead = persistableExperimentContext(submit, {
    measurementConsent: true,
    suspect: false,
    blocked: false,
  });
  assert.ok(lead);
  const stored = parseLeadExperiment(encodeLeadExperiment(lead)!).context;
  assert.equal(stored?.sessionId, ctx.sessionId);
  assert.equal(row.context?.sessionId, ctx.sessionId);
  assert.equal(stored?.experimentId === ctx.experimentId && stored.insheetFit, "B");
  assert.doesNotMatch(JSON.stringify([row, stored]), /@|email|phoneNumber|modelId|galaxy|apple/i);
  // Unknown fields, including an address or a model, reject the whole context.
  for (const extra of [{ email: "a@b.co" }, { modelId: "galaxy-watch8" }, { insheetFit: "C" }])
    assert.equal(
      persistableExperimentContext(
        { ...submit, ...extra },
        { measurementConsent: true, suspect: false, blocked: false },
      ),
      undefined,
    );
  assert.equal(
    persistableExperimentContext(submit, {
      measurementConsent: false,
      suspect: false,
      blocked: false,
    }),
    undefined,
  );
});

test("a consent cell that was never collected is not a refusal", () => {
  assert.equal(parseEmailMarketingConsent(""), "absent");
  assert.equal(parseEmailMarketingConsent(undefined), "absent");
  assert.equal(parseEmailMarketingConsent("WD-EMAIL-MARKETING-CONSENT-V1:declined"), "declined");
});

test("the general signup form sends marketing consent only as the Korean yes to both boxes", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = (path: string) => readFile(new URL("../" + path, import.meta.url), "utf8");
  const page = await source("src/routes/index.tsx");
  const call = page.slice(page.indexOf("const res = await joinWaitlist("));
  const body = call.slice(0, call.indexOf("responded = true"));
  assert.match(body, /asksAdConsent && adConsent\.receive && adConsent\.privacy\s*\? \{ emailMarketingConsent: true \}/);
  assert.equal(body.match(/emailMarketingConsent/g)?.length, 1);
  assert.doesNotMatch(
    await source("src/components/retargeting/InsheetFitPrompt.tsx"),
    /checkbox|defaultChecked|emailMarketingConsent|joinWaitlist/,
  );
});
