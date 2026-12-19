import assert from "node:assert/strict";
import { test } from "node:test";
import { FIT_FROM, FIT_UNTIL, koFitArm } from "../src/lib/segments/koFitPilot.ts";
import type { SegmentMeasurementContext } from "../src/lib/segments/measurementContract.ts";

const eligible: SegmentMeasurementContext = {
  experimentId: "wd-landing-segments-20261025",
  variant: "segmented",
  team: "organic",
  sessionId: "e6fe7dde-e429-4709-93df-aae5a1811bc1",
  assignedAt: FIT_FROM,
  qa: false,
  entrySegment: "scuba",
  layoutRevision: "segments-v1",
  locale: "ko",
  device: "phone",
  attribution: {},
};

test("KO fit pilot partitions UUIDv4 last digits evenly and repeatably", () => {
  for (const [i, digit] of Array.from("0123456789abcdef").entries()) {
    const context = { ...eligible, sessionId: eligible.sessionId.slice(0, -1) + digit };
    const arm = i % 2 === 0 ? "A" : "B";
    assert.equal(koFitArm(context, FIT_FROM), arm);
    assert.equal(koFitArm(context, FIT_UNTIL - 1), arm);
  }
});

test("KO fit pilot runs for seven days, excludes prior and future assignments, and expires", () => {
  assert.equal(FIT_UNTIL - FIT_FROM, 7 * 86400000);
  assert.equal(koFitArm(eligible, FIT_FROM - 1), null);
  assert.equal(koFitArm({ ...eligible, assignedAt: FIT_FROM - 1 }, FIT_FROM), null);
  assert.equal(koFitArm({ ...eligible, assignedAt: FIT_FROM + 1 }, FIT_FROM), null);
  assert.equal(koFitArm(eligible, FIT_UNTIL), null);
  assert.equal(koFitArm({ ...eligible, assignedAt: FIT_UNTIL }, FIT_UNTIL + 1), null);
});

test("KO fit pilot needs a measured KO scuba phone session without a Meta ID", () => {
  assert.equal(koFitArm(undefined, FIT_FROM), null);
  const changes: Partial<SegmentMeasurementContext>[] = [
    { qa: true },
    { locale: "en" },
    { device: "desktop" },
    { device: "tablet" },
    { layoutRevision: "airy-v1" },
    { entrySegment: "freediving" },
    { sessionId: "" },
    { sessionId: eligible.sessionId.replace("-4709-", "-1709-") },
    { attribution: { campaignId: "1111" } },
    { attribution: { adsetId: "2222" } },
    { attribution: { adId: "3333" } },
  ];
  for (const change of changes) {
    assert.equal(koFitArm({ ...eligible, ...change }, FIT_FROM), null);
  }
});
