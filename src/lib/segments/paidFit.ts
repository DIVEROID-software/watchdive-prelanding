import type { ExperimentContext } from "../conversionExperimentContract.ts";

export type PaidFitFlight = {
  campaignId: string;
  adsetId: string;
  adId: string;
  starts: number;
  ends: number;
};

// One closed window. Set to null to disable early. No URL switch.
export const PAID_FIT: PaidFitFlight | null = {
  campaignId: "120252604752100215",
  adsetId: "120252604752110215",
  adId: "120252604752120215",
  starts: Date.parse("2026-12-22T09:00:00Z"),
  ends: Date.parse("2026-12-22T12:00:00Z"),
};

type Visit = {
  pathname: string;
  search: string;
  hash: string;
  country?: string;
  measurement: boolean;
  mobile: boolean;
  now: number;
};

// Use only the existing consented experiment and its UUID. A stale tab,
// referrer link, duplicate field, partial ad tuple or conflicting route stays on baseline.
export function paidFitArm(
  flight: PaidFitFlight | null,
  context: ExperimentContext | undefined,
  visit: Visit,
): "A" | "B" | null {
  if (
    !flight ||
    !visit.measurement ||
    visit.country !== "KR" ||
    !visit.mobile ||
    visit.pathname !== "/ko/scuba" ||
    visit.hash ||
    !Number.isSafeInteger(visit.now) ||
    !Number.isSafeInteger(flight.starts) ||
    !Number.isSafeInteger(flight.ends) ||
    flight.starts <= 0 ||
    flight.ends <= flight.starts ||
    flight.ends - flight.starts > 86400000 ||
    visit.now < flight.starts ||
    visit.now >= flight.ends ||
    !context ||
    context.experimentId !== "wd-landing-segments-20261025" ||
    context.variant !== "segmented" ||
    context.device !== "phone" ||
    context.qa !== false ||
    context.entrySegment !== "scuba" ||
    context.layoutRevision !== "segments-v1" ||
    context.locale !== "ko" ||
    !Number.isSafeInteger(context.assignedAt) ||
    context.assignedAt < flight.starts ||
    context.assignedAt > visit.now ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      context.sessionId,
    )
  )
    return null;

  const { campaignId, adsetId, adId } = flight;
  const ids = [campaignId, adsetId, adId];
  if (
    ids.some((id) => typeof id !== "string" || !/^[0-9]{18}$/.test(id)) ||
    new Set(ids).size !== 3 ||
    context.attribution?.campaignId !== campaignId ||
    context.attribution.adsetId !== adsetId ||
    context.attribution.adId !== adId
  )
    return null;

  const params = new URLSearchParams(visit.search);
  const expected = new Map([
    ["utm_source", "ig"],
    ["utm_medium", "paid"],
    ["utm_campaign", campaignId],
    ["utm_term", adsetId],
    ["utm_content", adId],
    ["utm_language", "ko"],
    ["utm_segment", "scuba"],
  ]);
  for (const [key, value] of expected) {
    if (params.getAll(key).length !== 1 || params.get(key) !== value) return null;
  }
  if (
    params.getAll("fbclid").length > 1 ||
    params.getAll("utm_id").length > 1 ||
    (params.has("utm_id") && params.get("utm_id") !== campaignId)
  )
    return null;
  for (const key of params.keys()) {
    if (!expected.has(key) && key !== "fbclid" && key !== "utm_id") return null;
  }
  return /[02468ace]$/i.test(context.sessionId) ? "A" : "B";
}
