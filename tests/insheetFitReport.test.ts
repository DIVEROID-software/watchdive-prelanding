// One fixed cohort, with every way a session can fail to convert or be logged
// badly. All identifiers and addresses are made up.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  encodeBehaviorSections,
  encodeLeadExperiment,
  EXPERIMENT_MATURITY_MS,
} from "../src/lib/conversionExperimentContract.ts";
import { segmentContextSchema } from "../src/lib/segments/measurementContract.ts";
import { buildSegmentMeasurementReport } from "../src/lib/segments/measurementReport.ts";
import { MEASUREMENT_CONSENT_GRANTED } from "../src/lib/verification/contracts.ts";

const NOW = Date.parse("2027-01-05T00:00:00Z");
const AT = NOW - EXPERIMENT_MATURITY_MS - 3_600_000;
const HOUR = 3_600_000;

function ctx(n: number, arm?: "A" | "B", assignedAt = AT) {
  return segmentContextSchema.parse({
    experimentId: "wd-landing-segments-20261025",
    variant: "segmented",
    team: "organic",
    sessionId: `20000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    assignedAt,
    qa: false,
    entrySegment: "scuba",
    layoutRevision: "segments-v1",
    locale: "ko",
    device: "phone",
    attribution: {},
    ...(arm ? { insheetFit: arm } : {}),
  });
}
const rich = (v: string) => ({ rich_text: [{ plain_text: v }] });
const visit = (c: ReturnType<typeof ctx>, exposed = true) => ({
  properties: {
    Name: { title: [{ plain_text: c.sessionId }] },
    Sections: rich(
      encodeBehaviorSections("signup-middle 3s", c, {
        exposed,
        formVisible: false,
        formFocused: false,
        submitAttempted: false,
      }),
    ),
  },
});
function lead(
  c: ReturnType<typeof ctx>,
  name: string,
  { signedAt = c.assignedAt + 1000, verifiedAt }: { signedAt?: number; verifiedAt?: number } = {},
) {
  return {
    properties: {
      "Canonical email": { email: `${name}@example.test` },
      "Conversion experiment": rich(encodeLeadExperiment(c)!),
      "Measurement consent": rich(MEASUREMENT_CONSENT_GRANTED),
      "Signed up": { date: { start: new Date(signedAt).toISOString() } },
      "Email verified": { checkbox: verifiedAt !== undefined },
      ...(verifiedAt === undefined
        ? {}
        : { "Verified at": { date: { start: new Date(verifiedAt).toISOString() } } }),
    },
  };
}

test("every mature eligible session stays in its arm; only new verifications are numerators", () => {
  const ok = ctx(1, "A");
  const quiet = ctx(2, "A");
  const pending = ctx(3, "A");
  const late = ctx(4, "A");
  const existing = ctx(5, "A");
  const unflagged = ctx(6, "A");
  const okB = ctx(7, "B");
  const quietB = ctx(8, "B");
  const young = ctx(9, "B", NOW - HOUR);
  const torn = ctx(10, "A"); // two arms in the visit log
  const crossed = ctx(11, "A"); // log says A, signup row says B
  const lost = ctx(12, "B"); // signup row only, no visit log
  const unstamped = ctx(13, "B"); // visit log never recorded the arm

  const report = buildSegmentMeasurementReport({
    now: NOW,
    exposureFrom: AT - 1000,
    exposureTo: NOW,
    behavior: {
      availability: "ok",
      truncated: false,
      pages: [
        ...[ok, quiet, pending, late, existing].map((c) => visit(c)),
        visit(unflagged, false),
        ...[okB, quietB, young, torn].map((c) => visit(c)),
        visit({ ...torn, insheetFit: "B" }),
        visit(crossed),
        visit({ ...unstamped, insheetFit: undefined }),
      ],
    },
    leads: {
      availability: "ok",
      column: "present",
      truncated: false,
      pages: [
        lead(ok, "ok", { verifiedAt: AT + HOUR }),
        lead(pending, "pending"),
        lead(late, "late", { verifiedAt: AT + EXPERIMENT_MATURITY_MS + 1 }),
        lead(existing, "existing", { signedAt: AT - 86_400_000, verifiedAt: AT - 80_000_000 }),
        lead(okB, "okb", { verifiedAt: AT + HOUR }),
        lead({ ...crossed, insheetFit: "B" }, "crossed", { verifiedAt: AT + HOUR }),
        lead(lost, "lost", { verifiedAt: AT + HOUR }),
        lead(unstamped, "unstamped", { verifiedAt: AT + HOUR }),
      ],
    },
  });

  const { A, B } = report.byInsheetFit!;
  // ok, quiet, pending, late, existing, unflagged
  assert.equal(A.matureSessions, 6);
  assert.equal(A.matureVerifiedSessions, 1);
  assert.equal(A.matureVerifiedRate, 1 / 6);
  // okB, quietB; `young` is assigned but not yet 48h old
  assert.equal(B.sessions, 3);
  assert.equal(B.matureSessions, 2);
  assert.equal(B.matureVerifiedSessions, 1);
  assert.equal(B.matureVerifiedRate, 1 / 2);
  assert.deepEqual(report.insheetFitDataIssues, {
    armConflictSessions: 2,
    otherInconsistentArmSessions: 0,
    signupsWithoutVisitLog: { A: 0, B: 1 },
    signupsWithoutArmLog: { A: 0, B: 1 },
    exposureFlagMissingSessions: 1,
  });
});

test("an unreadable or truncated log reports no rate instead of a smaller denominator", () => {
  const report = buildSegmentMeasurementReport({
    now: NOW,
    exposureFrom: AT - 1000,
    exposureTo: NOW,
    behavior: { availability: "ok", truncated: true, pages: [visit(ctx(1, "A"))] },
    leads: { availability: "ok", column: "present", truncated: false, pages: [] },
  });
  assert.equal(report.byInsheetFit, null);
  assert.equal(report.insheetFitDataIssues, null);
});
