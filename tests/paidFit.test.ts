import assert from "node:assert/strict";
import { test } from "node:test";
import { PAID_FIT, paidFitArm } from "../src/lib/segments/paidFit.ts";
import { koFitArm } from "../src/lib/segments/koFitPilot.ts";
import type { SegmentMeasurementContext } from "../src/lib/segments/measurementContract.ts";

const ids = {
  campaignId: "990000000000000601",
  adsetId: "990000000000000602",
  adId: "990000000000000603",
};
const starts = Date.parse("2026-12-22T00:00:00Z");
const flight = { ...ids, starts, ends: starts + 6 * 3600000 };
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
  attribution: ids,
};
const tags = {
  utm_source: "ig",
  utm_medium: "paid",
  utm_campaign: ids.campaignId,
  utm_content: ids.adId,
  utm_term: ids.adsetId,
  utm_language: "ko",
  utm_segment: "scuba",
};
const visit = {
  pathname: "/ko/scuba",
  hash: "",
  search: "?" + new URLSearchParams(tags),
  country: "KR",
  measurement: true,
  mobile: true,
  now: starts,
};
test("paid prompt matches only the intended three-hour visit and never the preceding flight", () => {
  const planned = {
    campaignId: "120252604752100215",
    adsetId: "120252604752110215",
    adId: "120252604752120215",
    starts: Date.parse("2026-12-22T09:00:00Z"),
    ends: Date.parse("2026-12-22T12:00:00Z"),
  };
  assert.deepEqual(PAID_FIT, planned);
  const at = planned.starts;
  const url = (v: typeof ids) =>
    "?" +
    new URLSearchParams({
      ...tags,
      utm_campaign: v.campaignId,
      utm_term: v.adsetId,
      utm_content: v.adId,
    });
  const session = {
    ...ctx,
    assignedAt: at,
    attribution: {
      campaignId: planned.campaignId,
      adsetId: planned.adsetId,
      adId: planned.adId,
    },
  };
  const hit = { ...visit, now: at, search: url(planned) };
  assert.equal(paidFitArm(PAID_FIT, session, hit), "B");
  assert.equal(
    paidFitArm(PAID_FIT, { ...session, sessionId: session.sessionId.slice(0, -1) + "0" }, hit),
    "A",
  );
  assert.equal(paidFitArm(PAID_FIT, session, { ...hit, now: planned.ends - 1 }), "B");
  assert.equal(paidFitArm(PAID_FIT, session, { ...hit, now: planned.ends }), null);
  assert.equal(
    paidFitArm(PAID_FIT, { ...session, assignedAt: at - 1 }, { ...hit, now: at - 1 }),
    null,
  );
  assert.equal(paidFitArm(PAID_FIT, { ...session, assignedAt: at - 1 }, hit), null);
  assert.equal(paidFitArm(PAID_FIT, session, { ...hit, measurement: false }), null);
  assert.equal(paidFitArm(PAID_FIT, session, { ...hit, search: hit.search + "&test=1" }), null);
  assert.equal(paidFitArm(null, session, hit), null);
  assert.equal(koFitArm(session, at), null);
  const prior = {
    campaignId: "120252594821260215",
    adsetId: "120252594821270215",
    adId: "120252594821280215",
  };
  assert.equal(
    paidFitArm(PAID_FIT, { ...session, attribution: prior }, { ...hit, search: url(prior) }),
    null,
  );
  for (const key of Object.keys(prior) as Array<keyof typeof prior>) {
    const mixed = { ...session.attribution, [key]: prior[key] };
    assert.equal(paidFitArm(PAID_FIT, { ...session, attribution: mixed }, hit), null);
    assert.equal(paidFitArm(PAID_FIT, session, { ...hit, search: url(mixed) }), null);
  }
});
test("paid prompt cannot be enabled by URL or a prior organic session", () => {
  assert.equal(paidFitArm(PAID_FIT, ctx, visit), null);
  assert.equal(paidFitArm(flight, undefined, visit), null);
  assert.equal(koFitArm(ctx, starts), null);
  const organic = { ...ctx, attribution: {} };
  assert.equal(koFitArm(organic, starts), "B");
  assert.equal(paidFitArm(flight, organic, visit), null);
  assert.equal(paidFitArm(flight, organic, { ...visit, search: "?paidFit=B" }), null);
});
test("paid prompt uses the existing UUID only and repeats identically", () => {
  for (const [i, n] of Array.from("0123456789abcdef").entries()) {
    const s = { ...ctx, sessionId: ctx.sessionId.slice(0, -1) + n };
    const arm = i % 2 === 0 ? "A" : "B";
    assert.equal(paidFitArm(flight, s, visit), arm);
    assert.equal(
      paidFitArm(flight, s, {
        ...visit,
        now: flight.ends - 1,
        search: visit.search + "&fbclid=offline&utm_id=" + ids.campaignId,
      }),
      arm,
    );
  }
});
test("paid prompt rejects invalid flights, stale and future sessions, expiry and malformed contexts", () => {
  for (const patch of [
    { starts: -1 },
    { starts: 0 },
    { ends: starts },
    { ends: starts + 86400001 },
    { starts: Number.NaN },
    { ends: Infinity },
    { campaignId: "" },
    { campaignId: ids.adId },
    { adId: ids.adsetId },
    { adId: "no" },
    { adsetId: "1234" },
    { adsetId: "999999999999999999" },
  ])
    assert.equal(paidFitArm({ ...flight, ...patch }, ctx, visit), null);
  for (const now of [flight.ends, flight.ends + 1, starts - 1, starts + 0.1, Number.NaN, Infinity])
    assert.equal(paidFitArm(flight, ctx, { ...visit, now }), null);
  const patches: Partial<SegmentMeasurementContext>[] = [
    { assignedAt: starts - 1 },
    { assignedAt: starts + 1 },
    { assignedAt: Number.NaN },
    { sessionId: "00112233-4455-1677-8899-aabbccddeeff" },
    { sessionId: "00112233-4455-4677-0899-aabbccddeeff" },
    { qa: true },
    { locale: "zh-TW" },
    { device: "tablet" },
    { device: "desktop" },
    { entrySegment: "freediving" },
    { layoutRevision: "airy-v1" },
    ...Object.keys(ids).flatMap((k) => [
      { attribution: { ...ids, [k]: undefined } },
      { attribution: { ...ids, [k]: "990000000000000504" } },
    ]),
  ];
  for (const patch of patches) assert.equal(paidFitArm(flight, { ...ctx, ...patch }, visit), null);
});
test("paid prompt needs a measured phone visit with a Korean route and country, no return flows or overrides", () => {
  for (const patch of [
    { measurement: false },
    { mobile: false },
    { country: undefined },
    { country: "TW" },
    { country: "XX" },
    { pathname: "/ko/launch/scuba" },
    { pathname: "/ko/freediving" },
    { pathname: "/scuba" },
    { hash: "#verify" },
    { hash: "#segment-compatibility" },
  ])
    assert.equal(paidFitArm(flight, ctx, { ...visit, ...patch }), null);
  for (const suffix of [
    "token=qa",
    "ref=offline",
    "auth=1",
    "session_id=0",
    "wd_qa=1",
    "unsubscribe=1",
    "utm_id=9999",
    "utm_id=" + ids.campaignId + "&utm_id=" + ids.campaignId,
    "utm_Source=ig",
    "fbclid=1&fbclid=2",
    "experiment=b",
  ]) {
    assert.equal(paidFitArm(flight, ctx, { ...visit, search: visit.search + "&" + suffix }), null);
  }
});
test("paid prompt needs all seven tag values, without duplicates", () => {
  for (const [key, value] of Object.entries(tags)) {
    const missing = new URLSearchParams(tags);
    missing.delete(key);
    for (const search of [
      "?" + missing,
      visit.search + "&" + key + "=" + value,
      "?" + new URLSearchParams({ ...tags, [key]: "wrong" }),
    ])
      assert.equal(paidFitArm(flight, ctx, { ...visit, search }), null);
  }
});
