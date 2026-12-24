// Who was shown the USD 179 line, decided from the signup row. Fakes only: no
// network, no customer row and no mail provider. Every identifier is made up.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { VERIFIED_OFFER_COPY } from "../src/components/segments/paid-arrival-copy.ts";
import { canonicalEmail } from "../src/lib/api/abuse.ts";
import { encodeLeadExperiment } from "../src/lib/conversionExperimentContract.ts";
import { segmentContextSchema } from "../src/lib/segments/measurementContract.ts";
import { usablePaidArrivals, type PaidArrivalApproval } from "../src/lib/segments/paidArrival.ts";
import { shownVerifiedOffer } from "../src/lib/segments/paidArrivalPromise.ts";
import { createNotionLeadStore } from "../src/lib/verification/notionLead.ts";
import {
  confirmVerificationService,
  pollVerificationService,
  requestVerificationService,
} from "../src/lib/verification/service.ts";
import { FakeLeadStore, FakeMailer, leadIdFactory, TEST_ENV } from "./helpers/fakes.ts";

const START = Date.parse("2027-02-01T00:00:00Z");
const DAY = 86_400_000;
const first: PaidArrivalApproval = {
  accountId: "900000000000001",
  country: "KR",
  campaignId: "900000000000000011",
  adsetId: "900000000000000012",
  adIds: ["900000000000000013"],
  starts: START,
  ends: START + DAY,
  allocation: "all",
  opening: "page",
  offer: "earlyBirdVerified",
};
const context = (over: Record<string, unknown> = {}, approval = first) =>
  segmentContextSchema.parse({
    experimentId: "wd-landing-segments-20261025",
    variant: "segmented",
    team: "organic",
    sessionId: "10000000-0000-4000-8000-000000000001",
    assignedAt: approval.starts + 1000,
    qa: false,
    entrySegment: "scuba",
    layoutRevision: "segments-v1",
    locale: "ko",
    device: "phone",
    attribution: {
      campaignId: approval.campaignId,
      adsetId: approval.adsetId,
      adId: approval.adIds[0],
    },
    paidArrival: "B",
    ...over,
  });
const row = (over: Record<string, unknown> = {}, signedUp = START + 2000, approval = first) => ({
  experimentCell: encodeLeadExperiment(context(over, approval))!,
  signedUpAt: new Date(signedUp).toISOString(),
});

test("only a row that shows the new Korean screen with the offer counts", () => {
  assert.equal(shownVerifiedOffer(row(), [first]), true);
  for (const [name, value, approvals] of [
    ["current screen", row({ paidArrival: "A" }), [first]],
    ["no mark", row({ paidArrival: undefined }), [first]],
    ["another language", row({ locale: "zh-TW" }), [first]],
    ["another ad", row({ attribution: { ...context().attribution, adId: "900000000000000099" } }), [first]],
    ["before the window", row({}, START - 1), [first]],
    ["after the window", row({}, first.ends), [first]],
    ["price line without 179", row(), [{ ...first, offer: "earlyBird" as const }]],
    ["no price line", row(), [{ ...first, offer: undefined }]],
    ["nothing approved", row(), []],
    ["unmeasured signup", { signedUpAt: row().signedUpAt }, [first]],
    ["broken cell", { experimentCell: "{", signedUpAt: row().signedUpAt }, [first]],
    ["no signup time", { experimentCell: row().experimentCell }, [first]],
  ] as const)
    assert.equal(shownVerifiedOffer(value, approvals), false, name);
  assert.equal(shownVerifiedOffer(row()), false, "the shipped list is empty");
});

test("a later stage adds a line and the first stage's signups stay covered", () => {
  const second: PaidArrivalApproval = {
    ...first,
    campaignId: "900000000000000041",
    adsetId: "900000000000000042",
    adIds: ["900000000000000043"],
    starts: first.ends,
    ends: first.ends + DAY,
  };
  const both = [first, second];
  assert.equal(usablePaidArrivals(both).length, 2);
  assert.equal(shownVerifiedOffer(row(), both), true);
  assert.equal(shownVerifiedOffer(row({}, second.starts + 2000, second), both), true);
  // Even a later line that clashes with the first does not take the mark away.
  assert.equal(shownVerifiedOffer(row(), [first, { ...second, starts: first.starts }]), true);
});

function box(approvals?: readonly PaidArrivalApproval[]) {
  const store = new FakeLeadStore();
  const mailer = new FakeMailer();
  const leadId = leadIdFactory();
  let clock = new Date(START + 2000);
  const deps = () => ({
    store,
    mailer,
    env: TEST_ENV,
    now: () => clock,
    leadId,
    refCode: () => "abcd1234",
    sleep: async () => {},
    dispatchVerifiedLead: async () => {},
    ...(approvals ? { paidApprovals: approvals } : {}),
  });
  return {
    mailer,
    deps,
    at: (ms: number) => void (clock = new Date(ms)),
    submit: (experiment = context()) =>
      requestVerificationService(
        {
          email: "diver@example.com",
          canonical: canonicalEmail("diver@example.com"),
          source: "hero",
          flags: [],
          suspect: false,
          measurementConsent: true,
          networkSendBlocked: false,
          locale: "ko",
          experiment,
        },
        deps(),
      ),
  };
}

test("the confirmation and the waiting tab carry the mark, also after the window", async () => {
  const b = box([first]);
  // Signed up just before the approval closes.
  b.at(first.ends - 1000);
  const pending = await b.submit();
  assert.equal(pending.status, "pending");
  const handle = "handle" in pending ? pending.handle : "";
  // Confirmed in another browser, after the approval closed.
  b.at(first.ends + 3_600_000);
  const confirmed = await confirmVerificationService(b.mailer.sent.at(-1)!.token, b.deps());
  assert.equal(confirmed.status, "verified");
  assert.equal(confirmed.earlyBirdVerified, true);
  assert.equal((await pollVerificationService(handle, b.deps())).earlyBirdVerified, true);
  const again = await confirmVerificationService(b.mailer.sent.at(-1)!.token, b.deps());
  assert.equal(again.earlyBirdVerified, true);
});

test("everyone else gets the same answers as before", async () => {
  for (const [approvals, experiment] of [
    [undefined, context()],
    [[first], context({ paidArrival: "A" })],
  ] as const) {
    const b = box(approvals);
    const pending = await b.submit(experiment);
    const confirmed = await confirmVerificationService(b.mailer.sent.at(-1)!.token, b.deps());
    assert.equal(confirmed.status, "verified");
    assert.equal("earlyBirdVerified" in confirmed, false);
    const polled = await pollVerificationService("handle" in pending ? pending.handle : "", b.deps());
    assert.equal("earlyBirdVerified" in polled, false);
  }
});

test("the Notion row is read back with the cell it was written with", async () => {
  const written = row();
  const store = createNotionLeadStore(
    async () => ({
      results: [
        {
          id: "page",
          properties: {
            "Conversion experiment": { rich_text: [{ plain_text: written.experimentCell }] },
            "Signed up": { date: { start: written.signedUpAt } },
          },
        },
      ],
    }),
    "database",
  );
  const record = await store.findByLeadId("aaaaaaaa-bbbb-4ccc-8ddd-0000000000aa");
  assert.equal(record?.experimentCell, written.experimentCell);
  assert.equal(shownVerifiedOffer(record!, [first]), true);
});

test("the screens use the mark only to swap the Korean next-price line", () => {
  assert.equal(
    VERIFIED_OFFER_COPY.nextPrice,
    "선착순 100명 이후에는 출시 후 48시간 동안 $179, 그다음 가격은 $200부터.",
  );
  const view = readFileSync("src/components/reservation/ReservationOfferView.tsx", "utf8");
  assert.match(view, /shown179 && locale === "ko" \? VERIFIED_OFFER_COPY\.nextPrice : copy\.nextPrice/);
  const verify = readFileSync("src/routes/verify.tsx", "utf8");
  assert.match(verify, /setShown179\(result\.earlyBirdVerified === true\)/);
  const home = readFileSync("src/routes/index.tsx", "utf8");
  assert.equal(home.match(/shown179=\{/g)?.length, 3);
});
