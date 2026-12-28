// Who was shown the USD 179 line. Read from the signup row only, so it holds in
// whichever browser opens the mail link, and after the approval window has
// closed. Anything missing or unreadable means "not shown": the person keeps the
// public wording.
//
// Past approval entries must stay in PAID_ARRIVAL: a later stage adds lines.
import { parseLeadExperiment } from "../conversionExperimentContract.ts";
import { PAID_ARRIVAL, paidArrivalWellFormed, type PaidArrivalApproval } from "./paidArrival.ts";

export function shownVerifiedOffer(
  row: { experimentCell?: string; signedUpAt?: string },
  approvals: readonly PaidArrivalApproval[] = PAID_ARRIVAL,
): boolean {
  if (approvals.length === 0 || !row.experimentCell) return false;
  const context = parseLeadExperiment(row.experimentCell).context;
  if (!context || context.experimentId !== "wd-landing-segments-20261025") return false;
  // "B" is stamped only once the new first screen was on this phone.
  if (context.paidArrival !== "B" || context.locale !== "ko") return false;
  const signedUp = Date.parse(row.signedUpAt ?? "");
  if (!Number.isFinite(signedUp)) return false;
  const { campaignId, adsetId, adId } = context.attribution;
  return approvals.some(
    (approval) =>
      approval.offer === "earlyBirdVerified" &&
      paidArrivalWellFormed(approval) &&
      approval.campaignId === campaignId &&
      approval.adsetId === adsetId &&
      Boolean(adId && approval.adIds.includes(adId)) &&
      signedUp >= approval.starts &&
      signedUp < approval.ends,
  );
}
