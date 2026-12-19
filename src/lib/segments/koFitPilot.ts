import type { ExperimentContext } from "../conversionExperimentContract.ts";

// A single seven-day acquisition window, inclusive at start. The existing
// randomly assigned UUID also lets the aggregate query reproduce each arm.
// No extra identifiers, storage, marketing signals or server-side writes.
export const FIT_FROM = Date.parse("2026-12-19T20:00:00Z");
export const FIT_UNTIL = Date.parse("2026-12-26T20:00:00Z");

export function koFitArm(context: ExperimentContext | undefined, now: number) {
  if (
    !context ||
    context.experimentId !== "wd-landing-segments-20261025" ||
    context.qa ||
    context.locale !== "ko" ||
    context.device !== "phone" ||
    context.entrySegment !== "scuba" ||
    context.layoutRevision !== "segments-v1" ||
    context.attribution.campaignId ||
    context.attribution.adsetId ||
    context.attribution.adId ||
    !(context.assignedAt >= FIT_FROM && context.assignedAt <= now && now < FIT_UNTIL) ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      context.sessionId,
    )
  )
    return null;
  return /[02468ace]$/i.test(context.sessionId) ? "A" : "B";
}
