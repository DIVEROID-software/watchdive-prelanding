// Sketch of a paid-traffic version of the in-sheet model check. OFF, and not
// imported by any component: nothing on the site can show it. It only states
// which conditions a later, separately approved release would have to meet.
import type { ExperimentContext } from "../conversionExperimentContract.ts";
import { JUMP_END, JUMP_START } from "../../components/referral/inviteJump.ts";
import { competitionRegistry } from "../competitionRegistry.ts";
import { landingComparisonRegistry } from "../landingComparisonRegistry.ts";
import { FIT_FROM, FIT_UNTIL } from "./koFitPilot.ts";
import { PAID_FIT } from "./paidFit.ts";

export type PaidInsheetApproval = {
  /** Recorded for the approval. A browser cannot see which account bought a click. */
  accountId: string;
  country: "KR" | "TW";
  campaignId: string;
  adsetId: string;
  adIds: readonly string[];
  starts: number;
  ends: number;
};

export const PAID_INSHEET_FIT: PaidInsheetApproval | null = null;

const MARKETS = {
  KR: { locale: "ko", pathname: "/ko/scuba" },
  TW: { locale: "zh-TW", pathname: "/zh-tw/scuba" },
} as const;

/** Windows of other experiments on the same pages. */
const OCCUPIED_WINDOWS: readonly { starts: number; ends: number }[] = [
  { starts: FIT_FROM, ends: FIT_UNTIL },
  { starts: JUMP_START, ends: JUMP_END },
  ...(PAID_FIT ? [PAID_FIT] : []),
];

/** Ad objects that already belong to another comparison. */
const OCCUPIED_IDS: ReadonlySet<string> = new Set([
  ...(PAID_FIT ? [PAID_FIT.campaignId, PAID_FIT.adsetId, PAID_FIT.adId] : []),
  ...competitionRegistry.flatMap((round) => [
    round.campaignId,
    ...round.ads.flatMap((ad) => [ad.adsetId, ad.adId]),
  ]),
  ...landingComparisonRegistry.flatMap((run) => [
    run.campaignId,
    ...run.arms.flatMap((arm) => [arm.adsetId, ...arm.adIds]),
  ]),
]);

const isAdId = (value: unknown) => typeof value === "string" && /^[0-9]{18}$/.test(value);

/** All of account, country, ad IDs and period, or nothing. */
export function paidInsheetApprovalUsable(approval: PaidInsheetApproval | null): boolean {
  if (!approval) return false;
  const { accountId, country, campaignId, adsetId, adIds, starts, ends } = approval;
  if (typeof accountId !== "string" || !/^[0-9]{10,20}$/.test(accountId)) return false;
  if (!Object.hasOwn(MARKETS, country)) return false;
  if (!Array.isArray(adIds) || adIds.length === 0) return false;
  const ids = [campaignId, adsetId, ...adIds];
  if (!ids.every(isAdId) || new Set(ids).size !== ids.length) return false;
  if (ids.some((id) => OCCUPIED_IDS.has(id))) return false;
  if (!Number.isSafeInteger(starts) || !Number.isSafeInteger(ends)) return false;
  if (starts <= 0 || ends <= starts) return false;
  return !OCCUPIED_WINDOWS.some((used) => starts < used.ends && used.starts < ends);
}

export function paidInsheetArm(
  approval: PaidInsheetApproval | null,
  context: ExperimentContext | undefined,
  visit: {
    now: number;
    pathname: string;
    search: string;
    hash: string;
    country?: string;
    measurement: boolean;
    mobile: boolean;
  },
  segment: "scuba" | "freediving" = "scuba",
): "A" | "B" | null {
  if (!approval || !paidInsheetApprovalUsable(approval)) return null;
  const market = MARKETS[approval.country];
  if (
    !context ||
    context.experimentId !== "wd-landing-segments-20261025" ||
    context.qa ||
    context.locale !== market.locale ||
    context.device !== "phone" ||
    context.entrySegment !== segment ||
    context.layoutRevision !== "segments-v1" ||
    !visit.measurement ||
    !visit.mobile ||
    visit.country !== approval.country ||
    visit.pathname !== market.pathname.replace(/scuba$/, segment) ||
    visit.hash ||
    visit.now < approval.starts ||
    visit.now >= approval.ends ||
    context.assignedAt < approval.starts ||
    context.assignedAt > visit.now ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      context.sessionId,
    )
  )
    return null;
  // The session's own tags and the address bar must name the same approved ad.
  const { campaignId, adsetId, adId } = context.attribution;
  if (
    campaignId !== approval.campaignId ||
    adsetId !== approval.adsetId ||
    !adId ||
    !approval.adIds.includes(adId)
  )
    return null;
  const params = new URLSearchParams(visit.search);
  const one = (key: string) => (params.getAll(key).length === 1 ? params.get(key) : null);
  if (
    one("utm_medium") !== "paid" ||
    one("utm_campaign") !== campaignId ||
    one("utm_term") !== adsetId ||
    one("utm_content") !== adId
  )
    return null;
  return /^[02468ace]/i.test(context.sessionId) ? "A" : "B";
}
