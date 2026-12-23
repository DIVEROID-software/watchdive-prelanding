import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

import { experimentContextIdentity } from "../src/lib/conversionExperimentContract.ts";
import { JUMP_END } from "../src/components/referral/inviteJump.ts";
import { FIT_UNTIL } from "../src/lib/segments/koFitPilot.ts";
import { segmentContextSchema } from "../src/lib/segments/measurementContract.ts";
import { earlyBirdRace } from "../src/lib/earlyBirdRace.ts";
import {
  PAID_ARRIVAL,
  paidArrivalArm,
  paidArrivalBootstrap,
  paidArrivalFor,
  paidArrivalPath,
  reserveNotice,
  usablePaidArrivals,
  type PaidArrivalApproval,
} from "../src/lib/segments/paidArrival.ts";
import { isPaidArrivalUrl } from "../src/lib/httpCache.ts";
import { conversionCopy } from "../src/lib/conversionCopy.ts";
import {
  PAID_ARRIVAL_COPY,
  VERIFIED_OFFER_COPY,
} from "../src/components/segments/paid-arrival-copy.ts";

// Every identifier below is made up.
const START = Date.parse("2027-02-01T00:00:00Z");
const tw: PaidArrivalApproval = {
  accountId: "900000000000001",
  country: "TW",
  campaignId: "900000000000000001",
  adsetId: "900000000000000002",
  adIds: ["900000000000000003"],
  starts: START,
  ends: START + 86_400_000,
  allocation: "half",
  opening: "question",
};
const kr: PaidArrivalApproval = {
  ...tw,
  country: "KR",
  campaignId: "900000000000000011",
  adsetId: "900000000000000012",
  adIds: ["900000000000000013", "900000000000000014"],
  allocation: "all",
  opening: "product",
};
const session = (first: string, approval = tw, locale = "zh-TW") =>
  segmentContextSchema.parse({
    experimentId: "wd-landing-segments-20261025",
    variant: "segmented",
    team: "organic",
    sessionId: `${first}0000000-0000-4000-8000-000000000001`,
    assignedAt: START + 1000,
    qa: false,
    entrySegment: approval.segment ?? "scuba",
    layoutRevision: "segments-v1",
    locale,
    device: "phone",
    attribution: {
      campaignId: approval.campaignId,
      adsetId: approval.adsetId,
      adId: approval.adIds[0],
    },
  });
const search = (a: PaidArrivalApproval, ad = a.adIds[0]) =>
  `?utm_source=ig&utm_medium=paid&utm_campaign=${a.campaignId}&utm_term=${a.adsetId}&utm_content=${ad}&fbclid=x`;
const visit = (a = tw) => ({
  now: START + 2000,
  pathname: paidArrivalPath(a),
  search: search(a),
  hash: "",
  country: a.country,
  measurement: true,
  mobile: true,
});

test("ships off", () => {
  assert.deepEqual(PAID_ARRIVAL, []);
  assert.equal(paidArrivalBootstrap(PAID_ARRIVAL), "");
  assert.equal(paidArrivalArm(PAID_ARRIVAL, session("1"), visit()), null);
  assert.deepEqual(paidArrivalFor(PAID_ARRIVAL, "ko"), []);
});

test("half splits by session, all gives every approved click the new screen", () => {
  assert.equal(paidArrivalArm([tw], session("1"), visit())?.arm, "B");
  assert.equal(paidArrivalArm([tw], session("2"), visit())?.arm, "A");
  for (const first of ["0", "1", "a", "f"])
    assert.equal(paidArrivalArm([tw, kr], session(first, kr, "ko"), visit(kr))?.arm, "B");
  assert.equal(paidArrivalArm([tw, kr], session("1", kr, "ko"), visit(kr))?.approval, kr);
});

test("anything short of the full approval keeps the current page", () => {
  const none = (v: Partial<ReturnType<typeof visit>>, c = session("1")) =>
    assert.equal(paidArrivalArm([tw], c, { ...visit(), ...v }), null, JSON.stringify(v));
  none({ country: "KR" });
  none({ country: undefined });
  none({ measurement: false });
  none({ mobile: false });
  none({ hash: "#signup-middle" });
  none({ pathname: "/zh-tw/freediving" });
  none({ now: tw.starts - 1 });
  none({ now: tw.ends });
  none({ search: "" });
  none({ search: search(tw, "900000000000000099") });
  none({ search: search(tw).replace("utm_medium=paid", "utm_medium=social") });
  none({}, { ...session("1"), attribution: {} });
  none({}, { ...session("1"), qa: true });
  none({}, { ...session("1"), device: "desktop" });
  assert.equal(paidArrivalArm([tw], undefined, visit()), null);
});

test("a freediving approval works on the freediving page only", () => {
  const free: PaidArrivalApproval = { ...tw, segment: "freediving", allocation: "all" };
  assert.equal(paidArrivalPath(free), "/zh-tw/freediving");
  assert.equal(paidArrivalArm([free], session("2", free), visit(free))?.arm, "B");
  // The scuba page, or a session that entered on scuba, keeps the current page.
  assert.equal(paidArrivalArm([free], session("2", free), visit(tw)), null);
  assert.equal(paidArrivalArm([free], session("2", tw), visit(free)), null);
  assert.equal(paidArrivalArm([tw], session("1", free), visit(free)), null);
  assert.deepEqual(paidArrivalFor([free], "zh-TW"), []);
  assert.deepEqual(paidArrivalFor([free], "zh-TW", "freediving"), [free]);
  assert.deepEqual(paidArrivalFor([tw], "zh-TW", "freediving"), []);
  assert.deepEqual(usablePaidArrivals([{ ...tw, segment: "pool" as never }]), []);
  // A different page of the same market may run at the same time; the same page may not.
  const ids = { campaignId: "900000000000000021", adsetId: "900000000000000022" };
  const freeOwn = { ...free, ...ids, adIds: ["900000000000000023"] };
  assert.deepEqual(usablePaidArrivals([tw, freeOwn]), [tw, freeOwn]);
  assert.deepEqual(usablePaidArrivals([free, freeOwn]), []);
  const origin = "https://watchdive.diveroid.com";
  const on = { cookie: "wd_geo=TW" };
  assert.equal(boot([free], { href: `${origin}/zh-tw/freediving${search(free)}`, ...on }), "on");
  assert.equal(boot([free], { href: `${origin}/zh-tw/scuba${search(free)}`, ...on }), null);
});

test("the early-bird line is a choice per approval and is the page's own wording", () => {
  const withOffer: PaidArrivalApproval = { ...kr, offer: "earlyBird" };
  assert.deepEqual(usablePaidArrivals([withOffer]), [withOffer]);
  assert.deepEqual(usablePaidArrivals([{ ...kr, offer: "lowest" as never }]), []);
  assert.equal(
    paidArrivalArm([withOffer], session("0", kr, "ko"), visit(kr))?.approval.offer,
    "earlyBird",
  );
  assert.equal(paidArrivalArm([kr], session("0", kr, "ko"), visit(kr))?.approval.offer, undefined);
  const view = readFileSync("src/components/segments/PaidArrivalHero.tsx", "utf8");
  // No offer wording of its own: the race line and the terms come from shared copy.
  assert.match(view, /earlyBirdRace\(locale, "\$149"\)/);
  assert.match(view, /reserveNotice\(conversionCopy\[locale\]\.terms\)/);
  assert.doesNotMatch(view, /\$200|\$3\b|\$299|%/);
  assert.equal(
    earlyBirdRace("ko", "$149"),
    "$149 얼리버드: Kickstarter 선착순 100명. 이후 가격은 $200로 올라요.",
  );
  assert.equal(
    earlyBirdRace("zh-TW", "$149"),
    "$149早鳥價：限 Kickstarter 前 100 名支持者。之後價格將漲至 200 美元。",
  );
  // Only the sentence that says signing up does not hold the offer is shown. The
  // "first 100 only" sentence is left out; the shared terms themselves are untouched.
  assert.equal(reserveNotice(conversionCopy.ko.terms), "알림 신청으로 혜택이 예약되지는 않습니다.");
  assert.equal(reserveNotice(conversionCopy["zh-TW"].terms), "報名不代表保留優惠。");
  assert.match(conversionCopy.ko.terms, /^Kickstarter 선착순 후원자 100명 한정\. /);
  assert.match(conversionCopy["zh-TW"].terms, /^限 Kickstarter 前 100 位支持者。/);
});

test("the page opening takes the published page title and keeps the question sentence", () => {
  const page: PaidArrivalApproval = { ...kr, opening: "page" };
  assert.deepEqual(usablePaidArrivals([page]), [page]);
  const view = readFileSync("src/components/segments/PaidArrivalHero.tsx", "utf8");
  assert.match(
    view,
    /opening === "page" \? segmentCopy\(locale, segment\)\.title : copy\.title\[opening\]/,
  );
  assert.match(view, /copy\.line\[opening === "page" \? "question" : opening\]/);
});

test("the paid first screen carries the signup sheet's privacy link under its button", () => {
  const view = readFileSync("src/components/segments/PaidArrivalHero.tsx", "utf8");
  assert.match(view, /href=\{privacyPath\(locale\)\}>\s*\{ENTRY_COPY\[locale\]\.privacy\}/);
  const form = readFileSync("src/routes/index.tsx", "utf8");
  const submit = form.indexOf('type="submit"', form.indexOf("export function EmailForm("));
  const link = form.indexOf("{presentation?.afterSubmit}");
  assert.ok(submit > 0 && link > submit && link < form.indexOf("wd-form-alternatives", submit));
});

test("the USD 179 option is Korean only and its wording lives in one place", () => {
  const verified: PaidArrivalApproval = { ...kr, offer: "earlyBirdVerified" };
  assert.deepEqual(usablePaidArrivals([verified]), [verified]);
  assert.deepEqual(usablePaidArrivals([{ ...tw, offer: "earlyBirdVerified" }]), []);
  assert.equal(
    VERIFIED_OFFER_COPY.line.join(""),
    "이메일을 인증하면, 선착순이 끝나도 출시 후 48시간은 $179.",
  );
  assert.equal(VERIFIED_OFFER_COPY.reserve, "알림 신청으로 $149가 예약되지는 않습니다.");
  const stated = readdirSync("src", { recursive: true, encoding: "utf8" })
    .filter((name) => /\.(tsx?|css)$/.test(name))
    .filter((name) => readFileSync(`src/${name}`, "utf8").includes("$179"));
  assert.deepEqual(stated, ["components/segments/paid-arrival-copy.ts"]);
});

test("two Korean approvals in a row each work for their own numbers and time only", () => {
  const first: PaidArrivalApproval = { ...kr, adIds: [kr.adIds[0]!] };
  const second: PaidArrivalApproval = {
    ...first,
    campaignId: "900000000000000041",
    adsetId: "900000000000000042",
    adIds: ["900000000000000043"],
    starts: first.ends,
    ends: first.ends + 86_400_000,
  };
  const both = [first, second];
  assert.deepEqual(usablePaidArrivals(both), both);
  const arm = (a: PaidArrivalApproval, now: number) =>
    paidArrivalArm(both, { ...session("1", a, "ko"), assignedAt: a.starts }, { ...visit(a), now })
      ?.approval.campaignId;
  for (const [a, inside, outside] of [
    [first, [first.starts, first.ends - 1], [first.starts - 1, first.ends, second.ends - 1]],
    [second, [second.starts, second.ends - 1], [first.starts, second.starts - 1, second.ends]],
  ] as const) {
    for (const now of inside) assert.equal(arm(a, now), a.campaignId, `${a.campaignId} ${now}`);
    for (const now of outside) assert.equal(arm(a, now), undefined, `${a.campaignId} ${now}`);
    assert.equal(
      isPaidArrivalUrl(both, "/ko/scuba", search(a)),
      true,
      "first-visit cookie for both campaigns",
    );
  }
  // One millisecond of overlap cancels both.
  const overlapping = [first, { ...second, starts: first.ends - 1 }];
  assert.deepEqual(usablePaidArrivals(overlapping), []);
  assert.equal(paidArrivalBootstrap(overlapping), "");
  assert.equal(isPaidArrivalUrl(overlapping, "/ko/scuba", search(first)), false);
});

test("refuses malformed, duplicated or overlapping approvals", () => {
  assert.deepEqual(usablePaidArrivals([{ ...tw, allocation: "most" as never }]), []);
  assert.deepEqual(usablePaidArrivals([{ ...tw, opening: "" as never }]), []);
  assert.deepEqual(usablePaidArrivals([{ ...tw, adIds: [] }]), []);
  // Same market, overlapping time.
  assert.deepEqual(usablePaidArrivals([tw, { ...kr, country: "TW" }]), []);
  // One ad object in two entries.
  assert.deepEqual(usablePaidArrivals([tw, { ...kr, adIds: [tw.adIds[0]] }]), []);
  assert.deepEqual(usablePaidArrivals([tw, kr]), [tw, kr]);
});

test("cannot overlap the running first-screen and invite experiments", () => {
  const early = { ...kr, starts: FIT_UNTIL - 3_600_000, ends: FIT_UNTIL + 3_600_000 };
  assert.deepEqual(usablePaidArrivals([early]), []);
  const during = { ...kr, starts: FIT_UNTIL, ends: JUMP_END };
  assert.deepEqual(usablePaidArrivals([during]), []);
  const after = { ...kr, starts: JUMP_END, ends: JUMP_END + 86_400_000 };
  assert.deepEqual(usablePaidArrivals([after]), [after]);
});

function boot(
  approvals: PaidArrivalApproval[],
  env: {
    href: string;
    cookie?: string;
    now?: number;
    narrow?: boolean;
    consent?: string | null;
    gpc?: boolean;
    stored?: string;
  },
) {
  const url = new URL(env.href);
  const attributes: Record<string, string> = {};
  const writes: string[] = [];
  vm.runInNewContext(paidArrivalBootstrap(approvals), {
    URLSearchParams,
    JSON,
    Date: { now: () => env.now ?? START + 2000 },
    location: { search: url.search, hash: url.hash, pathname: url.pathname },
    window: { matchMedia: () => ({ matches: env.narrow ?? true }) },
    navigator: { globalPrivacyControl: env.gpc ?? false },
    localStorage: {
      getItem: () => env.consent ?? null,
      setItem: (key: string) => writes.push(key),
    },
    sessionStorage: {
      getItem: () => env.stored ?? null,
      setItem: (key: string) => writes.push(key),
    },
    document: {
      cookie: env.cookie ?? "wd_geo=KR",
      documentElement: {
        setAttribute: (name: string, value: string) => (attributes[name] = value),
      },
    },
  });
  assert.deepEqual(writes, [], "the pre-paint check stores nothing");
  return attributes["data-wd-paid-arrival"] ?? null;
}

test("pre-paint check agrees with the approval and writes nothing", () => {
  const origin = "https://watchdive.diveroid.com";
  const href = `${origin}/ko/scuba${search(kr)}`;
  assert.equal(boot([kr], { href }), "on");
  assert.equal(boot([kr], { href: `${origin}/ko/scuba${search(kr, kr.adIds[1])}` }), "on");
  assert.equal(boot([kr], { href, cookie: "wd_geo=TW" }), null);
  assert.equal(boot([kr], { href, cookie: "" }), null);
  assert.equal(boot([kr], { href, narrow: false }), null);
  assert.equal(boot([kr], { href, consent: "denied" }), null);
  assert.equal(boot([kr], { href, gpc: true }), null);
  assert.equal(boot([kr], { href, now: kr.ends }), null);
  assert.equal(boot([kr], { href, now: kr.starts - 1 }), null);
  assert.equal(boot([kr], { href: href + "#signup-middle" }), null);
  assert.equal(boot([kr], { href: `${origin}/ko/scuba` }), null);
  assert.equal(boot([kr], { href: `${origin}/ko/freediving${search(kr)}` }), null);
  assert.equal(boot([kr], { href: `${origin}/ko/scuba${search(kr, "900000000000000099")}` }), null);
  assert.equal(boot([kr], { href: href + "&utm_content=1" }), null);
  // Half: only a session already known to be in B is shown before hydration.
  const twHref = `${origin}/zh-tw/scuba${search(tw)}`;
  const stored = (first: string) => JSON.stringify(session(first));
  assert.equal(boot([tw], { href: twHref, cookie: "wd_geo=TW" }), null);
  assert.equal(boot([tw], { href: twHref, cookie: "wd_geo=TW", stored: stored("1") }), "on");
  assert.equal(boot([tw], { href: twHref, cookie: "wd_geo=TW", stored: stored("2") }), null);
});

test("the arm is a visit snapshot, not part of the session identity", () => {
  const base = session("1");
  const stamped = segmentContextSchema.parse({ ...base, paidArrival: "B" });
  assert.equal(experimentContextIdentity(stamped), experimentContextIdentity(base));
  assert.throws(() => segmentContextSchema.parse({ ...base, paidArrival: "C" }));
});

test("copy stays within what the site already states", () => {
  const text = JSON.stringify(PAID_ARRIVAL_COPY);
  // No price, discount, gift, depth, certification, guarantee or dive-computer claim.
  assert.doesNotMatch(
    text,
    /\$|₩|원\b|할인|사은품|증정|특가|최저|수심|방수|인증 ?완료|보장|다이브 ?컴퓨터|Ultra|折|優惠|贈|最實惠|深度|認證|保證|潛水電腦|\d+ ?m\b/,
  );
  for (const locale of ["ko", "zh-TW"] as const)
    for (const segment of ["scuba", "freediving"] as const)
      for (const opening of ["question", "product"] as const) {
        assert.equal(PAID_ARRIVAL_COPY[locale][segment].title[opening].split("\n").length, 2);
        assert.ok(PAID_ARRIVAL_COPY[locale][segment].line[opening].length <= 60);
      }
  assert.match(PAID_ARRIVAL_COPY["zh-TW"].freediving.title.product, /自由潛水/);
  assert.doesNotMatch(JSON.stringify(PAID_ARRIVAL_COPY.ko.freediving), /스쿠버/);
  assert.doesNotMatch(JSON.stringify(PAID_ARRIVAL_COPY["zh-TW"].freediving), /水肺/);
});

test("the first screen adds no consent box and hides nothing but the current hero", () => {
  const view = readFileSync("src/components/segments/PaidArrivalHero.tsx", "utf8");
  assert.doesNotMatch(view, /checkbox|defaultChecked|marketingConsent/i);
  const css = readFileSync("src/components/segments/paid-arrival.css", "utf8");
  assert.match(css, /^\/\*[^*]*\*\/\n\.wd-paid-arrival\{display:none\}/);
  // Every other rule sits inside the phone media query.
  assert.equal(css.split("@media(max-width:767px){").length, 2);
});
