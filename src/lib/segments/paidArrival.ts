// First screen for approved KR / TW ad clicks. OFF: with no approval listed the
// page renders and behaves exactly as before.
import type { ExperimentContext } from "../conversionExperimentContract.ts";
import { INLINE_MEASUREMENT_ALLOWED_JS } from "../consentRegion.ts";
import {
  paidInsheetApprovalUsable,
  paidInsheetArm,
  type PaidInsheetApproval,
} from "./insheetFitPaid.ts";
import { SEGMENT_MEASUREMENT_STORAGE } from "./measurementContract.ts";

export type PaidArrivalApproval = PaidInsheetApproval & {
  /** "half": sessions split with the current screen. "all": every approved click. */
  allocation: "all" | "half";
  /** Which opening line the approved ad uses, so the page title continues it.
   * "page" keeps the published page title, over the "question" sentence. */
  opening: "question" | "product" | "page";
  /** Which page the ad opens. Left out means scuba. `/ko` and `/zh-tw` forward
   * to the scuba page with the ad tags intact, so they count as scuba. */
  segment?: PaidArrivalSegment;
  /** "earlyBird" puts the approved $149 race line (earlyBirdRace.ts) and the
   * closing sentence of the price terms above the email field. Left out, the
   * screen names no price. "earlyBirdVerified" adds the USD 179 line for people
   * who confirm their email before launch (owner approval 2026-12-23). Its
   * wording is Korean only, so it is valid on KR approvals only. */
  offer?: "earlyBird" | "earlyBirdVerified";
};
export type PaidArrivalSegment = "scuba" | "freediving";

// Turning this on is a release decision: add one entry per market and deploy.
// IDs and times come from the approval record. Past entries stay in this list:
// it also decides, at email confirmation, who was shown the offer.
export const PAID_ARRIVAL: readonly PaidArrivalApproval[] = [
  {
    accountId: "2608787352763284",
    country: "KR",
    campaignId: "120252647072990215",
    adsetId: "120252647073400215",
    adIds: ["120252647073680215"],
    starts: Date.parse("2026-12-28T20:05:00Z"),
    ends: Date.parse("2027-01-02T02:00:00Z"),
    allocation: "all",
    opening: "page",
    offer: "earlyBirdVerified",
  },
];

export const PAID_ARRIVAL_MARKETS = {
  KR: { locale: "ko", prefix: "/ko" },
  TW: { locale: "zh-TW", prefix: "/zh-tw" },
} as const;
const segmentOf = (approval: PaidArrivalApproval): PaidArrivalSegment =>
  approval.segment ?? "scuba";
export const paidArrivalPath = (approval: PaidArrivalApproval) =>
  `${PAID_ARRIVAL_MARKETS[approval.country].prefix}/${segmentOf(approval)}`;
export type PaidArrivalLocale =
  (typeof PAID_ARRIVAL_MARKETS)[keyof typeof PAID_ARRIVAL_MARKETS]["locale"];

export const PAID_ARRIVAL_ATTRIBUTE = "data-wd-paid-arrival";

export function paidArrivalWellFormed(approval: PaidArrivalApproval): boolean {
  return (
    paidInsheetApprovalUsable(approval) &&
    [undefined, "scuba", "freediving"].includes(approval.segment) &&
    [undefined, "earlyBird", "earlyBirdVerified"].includes(approval.offer) &&
    (approval.offer !== "earlyBirdVerified" || approval.country === "KR") &&
    (approval.allocation === "all" || approval.allocation === "half") &&
    ["question", "product", "page"].includes(approval.opening)
  );
}

/** Usable approvals only. Two entries that share an ad object or overlap on one
 * market's page cancel each other, so a copy-paste slip shows the current page. */
export function usablePaidArrivals(
  approvals: readonly PaidArrivalApproval[],
): readonly PaidArrivalApproval[] {
  const good = approvals.filter(paidArrivalWellFormed);
  return good.filter((one) =>
    good.every((other) => {
      if (other === one) return true;
      const ids = new Set([one.campaignId, one.adsetId, ...one.adIds]);
      if ([other.campaignId, other.adsetId, ...other.adIds].some((id) => ids.has(id))) return false;
      return (
        other.country !== one.country ||
        segmentOf(other) !== segmentOf(one) ||
        other.ends <= one.starts ||
        one.ends <= other.starts
      );
    }),
  );
}

export function paidArrivalFor(
  approvals: readonly PaidArrivalApproval[],
  locale: string,
  segment: string = "scuba",
): readonly PaidArrivalApproval[] {
  return usablePaidArrivals(approvals).filter(
    (approval) =>
      PAID_ARRIVAL_MARKETS[approval.country].locale === locale && segmentOf(approval) === segment,
  );
}

/** The last sentence of the page's price terms: "signing up does not reserve the
 * offer". The sentence before it says the price is for the first 100 only, which
 * is untrue for reservation holders and invite-reward members while those routes
 * are open. */
export function reserveNotice(terms: string): string {
  return (
    terms
      .split(/(?<=[.。])\s*/)
      .filter(Boolean)
      .at(-1) ?? ""
  );
}

export type PaidArrivalVisit = Parameters<typeof paidInsheetArm>[2];

/** "B" sees the new first screen, "A" keeps the current one. */
export function paidArrivalArm(
  approvals: readonly PaidArrivalApproval[],
  context: ExperimentContext | undefined,
  visit: PaidArrivalVisit,
): { arm: "A" | "B"; approval: PaidArrivalApproval } | null {
  for (const approval of usablePaidArrivals(approvals)) {
    const arm = paidInsheetArm(approval, context, visit, segmentOf(approval));
    if (arm) return { arm: approval.allocation === "all" ? "B" : arm, approval };
  }
  return null;
}

/**
 * Runs before first paint so an approved click does not see the current hero
 * swap to the new one. It reads the address, the clock, the country cookie and
 * the measurement choice only. The full check (session, stored ad IDs) runs again
 * after hydration and can turn the screen back off. It writes nothing to storage.
 */
export function paidArrivalBootstrap(approvals: readonly PaidArrivalApproval[]): string {
  const list = usablePaidArrivals(approvals).map((approval) => ({
    c: approval.country,
    p: paidArrivalPath(approval),
    k: approval.campaignId,
    s: approval.adsetId,
    a: approval.adIds,
    f: approval.starts,
    t: approval.ends,
    h: approval.allocation === "half",
  }));
  if (list.length === 0) return "";
  return `(function(){try{
var L=${JSON.stringify(list)},q=new URLSearchParams(location.search),n=Date.now();
function one(k){var v=q.getAll(k);return v.length===1?v[0]:null}
if(location.hash||!window.matchMedia("(max-width: 767px)").matches)return;
if(!${INLINE_MEASUREMENT_ALLOWED_JS})return;
var g=(document.cookie.match(/(?:^|;\\s*)wd_geo=([A-Za-z]{2})/)||[])[1];if(!g)return;g=g.toUpperCase();
for(var i=0;i<L.length;i++){var x=L[i];
if(x.c!==g||x.p!==location.pathname||n<x.f||n>=x.t)continue;
if(one("utm_medium")!=="paid"||one("utm_campaign")!==x.k||one("utm_term")!==x.s||x.a.indexOf(one("utm_content"))<0)continue;
if(x.h){var id="";try{id=JSON.parse(sessionStorage.getItem(${JSON.stringify(SEGMENT_MEASUREMENT_STORAGE)})||"{}").sessionId||""}catch(e){}
if(!/^[13579bdf]/i.test(id))return}
document.documentElement.setAttribute(${JSON.stringify(PAID_ARRIVAL_ATTRIBUTE)},"on");return}
}catch(e){}})();`;
}
