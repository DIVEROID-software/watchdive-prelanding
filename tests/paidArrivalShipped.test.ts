import assert from "node:assert/strict";
import test from "node:test";
import { JUMP_END } from "../src/components/referral/inviteJump.ts";
import { encodeLeadExperiment } from "../src/lib/conversionExperimentContract.ts";
import { segmentContextSchema } from "../src/lib/segments/measurementContract.ts";
import { FIT_UNTIL } from "../src/lib/segments/koFitPilot.ts";
import {
  PAID_ARRIVAL,
  paidArrivalArm,
  paidArrivalBootstrap,
  paidArrivalFor,
  usablePaidArrivals,
} from "../src/lib/segments/paidArrival.ts";
import { shownVerifiedOffer } from "../src/lib/segments/paidArrivalPromise.ts";

const CAMPAIGN = "120252647072990215";
const ADSET = "120252647073400215";
const AD = "120252647073680215";
const STARTS = Date.parse("2026-12-29T05:05:00+09:00");
const ENDS = Date.parse("2027-01-02T11:00:00+09:00");
const ids = { campaignId: CAMPAIGN, adsetId: ADSET, adId: AD };

const context = (attribution = ids, assignedAt = STARTS) =>
  segmentContextSchema.parse({
    experimentId: "wd-landing-segments-20261025",
    variant: "segmented",
    team: "organic",
    sessionId: "00000000-0000-4000-8000-000000000000",
    assignedAt,
    qa: false,
    entrySegment: "scuba",
    layoutRevision: "segments-v1",
    locale: "ko",
    device: "phone",
    attribution,
  });
const visit = (attribution = ids, now = STARTS + 1000) => ({
  now,
  pathname: "/ko/scuba",
  search: `?utm_medium=paid&utm_campaign=${attribution.campaignId}&utm_term=${attribution.adsetId}&utm_content=${attribution.adId}`,
  hash: "",
  country: "KR",
  measurement: true,
  mobile: true,
});
const row = (attribution = ids, signedUpAt = STARTS) => ({
  experimentCell: encodeLeadExperiment({ ...context(attribution), paidArrival: "B" })!,
  signedUpAt: new Date(signedUpAt).toISOString(),
});

test("the shipped list is the one approved KR entry, usable and clear of both experiments", () => {
  assert.equal(PAID_ARRIVAL.length, 1);
  assert.deepEqual(usablePaidArrivals(PAID_ARRIVAL), PAID_ARRIVAL);
  assert.equal(PAID_ARRIVAL[0].starts, STARTS);
  assert.equal(PAID_ARRIVAL[0].ends, ENDS);
  assert.ok(STARTS > FIT_UNTIL && STARTS > JUMP_END);
  assert.equal(paidArrivalFor(PAID_ARRIVAL, "ko").length, 1);
  assert.deepEqual(paidArrivalFor(PAID_ARRIVAL, "zh-TW"), []);
  assert.deepEqual(paidArrivalFor(PAID_ARRIVAL, "ko", "freediving"), []);
  assert.ok(paidArrivalBootstrap(PAID_ARRIVAL).includes(AD));
});

test("the approved ad gets the new screen and the verified offer", () => {
  for (const now of [STARTS, ENDS - 1])
    assert.equal(paidArrivalArm(PAID_ARRIVAL, context(), visit(ids, now))?.arm, "B");
  assert.equal(shownVerifiedOffer(row()), true);
  assert.equal(shownVerifiedOffer(row(ids, ENDS - 1)), true);
});

test("one different ID or a time outside the window keeps the current page", () => {
  for (const key of ["campaignId", "adsetId", "adId"] as const) {
    const other = { ...ids, [key]: ids[key].slice(0, -1) + "6" };
    assert.equal(paidArrivalArm(PAID_ARRIVAL, context(other), visit(other)), null);
    assert.equal(shownVerifiedOffer(row(other)), false);
  }
  for (const now of [STARTS - 1, ENDS])
    assert.equal(paidArrivalArm(PAID_ARRIVAL, context(ids, now), visit(ids, now)), null);
  assert.equal(shownVerifiedOffer(row(ids, STARTS - 1)), false);
  assert.equal(shownVerifiedOffer(row(ids, ENDS)), false);
});
