import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

import { segmentContextSchema } from "../src/lib/segments/measurementContract.ts";
import { PAID_FIT } from "../src/lib/segments/paidFit.ts";
import {
  PAID_INSHEET_FIT,
  paidInsheetApprovalUsable,
  paidInsheetArm,
  type PaidInsheetApproval,
} from "../src/lib/segments/insheetFitPaid.ts";

// Every identifier below is made up.
const START = Date.parse("2027-02-01T00:00:00Z");
const approval: PaidInsheetApproval = {
  accountId: "900000000000001",
  country: "TW",
  campaignId: "900000000000000001",
  adsetId: "900000000000000002",
  adIds: ["900000000000000003"],
  starts: START,
  ends: START + 86_400_000,
};
const context = segmentContextSchema.parse({
  experimentId: "wd-landing-segments-20261025",
  variant: "segmented",
  team: "organic",
  sessionId: "10000000-0000-4000-8000-000000000001",
  assignedAt: START + 1000,
  qa: false,
  entrySegment: "scuba",
  layoutRevision: "segments-v1",
  locale: "zh-TW",
  device: "phone",
  attribution: {
    campaignId: approval.campaignId,
    adsetId: approval.adsetId,
    adId: approval.adIds[0],
  },
});
const visit = {
  now: START + 2000,
  pathname: "/zh-tw/scuba",
  search: `?utm_medium=paid&utm_campaign=${approval.campaignId}&utm_term=${approval.adsetId}&utm_content=${approval.adIds[0]}`,
  hash: "",
  country: "TW",
  measurement: true,
  mobile: true,
};

test("ships off; only the paid first screen reuses its conditions", () => {
  assert.equal(PAID_INSHEET_FIT, null);
  assert.equal(paidInsheetArm(PAID_INSHEET_FIT, context, visit), null);
  for (const file of readdirSync("src", { recursive: true }) as string[]) {
    if (!/\.tsx?$/.test(file) || /insheetFitPaid\.ts$|segments\/paidArrival\.ts$/.test(file))
      continue;
    assert.equal(readFileSync(`src/${file}`, "utf8").includes("insheetFitPaid"), false, file);
  }
});

test("a complete approval with a matching visit is the only way to an arm", () => {
  assert.equal(paidInsheetArm(approval, context, visit), "B");
});

test("any missing or malformed approval field hides it", () => {
  for (const key of Object.keys(approval) as (keyof PaidInsheetApproval)[]) {
    const partial = { ...approval, [key]: undefined } as unknown as PaidInsheetApproval;
    assert.equal(paidInsheetApprovalUsable(partial), false, key);
    assert.equal(paidInsheetArm(partial, context, visit), null, key);
  }
  for (const bad of [
    { adIds: [] },
    { adIds: [approval.campaignId] },
    { accountId: "act_1" },
    { country: "NL" as "TW" },
    { ends: START },
  ])
    assert.equal(paidInsheetApprovalUsable({ ...approval, ...bad }), false, JSON.stringify(bad));
});

test("overlap with another experiment's window or ads hides it", () => {
  for (const window of [
    ["2026-12-22T10:00:00Z", "2026-12-22T11:00:00Z"],
    ["2026-12-26T00:00:00Z", "2026-12-27T00:00:00Z"],
    ["2026-12-28T00:00:00Z", "2026-12-30T00:00:00Z"],
  ])
    assert.equal(
      paidInsheetApprovalUsable({
        ...approval,
        starts: Date.parse(window[0]),
        ends: Date.parse(window[1]),
      }),
      false,
      window.join(),
    );
  assert.equal(paidInsheetApprovalUsable({ ...approval, adIds: [PAID_FIT!.adId] }), false);
});

test("a different account of the visit, country, ad, route or tag hides it", () => {
  for (const change of [
    { country: "KR" },
    { pathname: "/ko/scuba" },
    { search: "" },
    { search: visit.search.replace("paid", "social") },
    { search: `${visit.search}&utm_content=${approval.adIds[0]}` },
    { measurement: false },
    { mobile: false },
    { now: approval.ends },
    { hash: "#signup-middle" },
  ])
    assert.equal(paidInsheetArm(approval, context, { ...visit, ...change }), null);
  assert.equal(
    paidInsheetArm(
      approval,
      { ...context, attribution: { ...context.attribution, adId: "900000000000000009" } },
      visit,
    ),
    null,
  );
});
