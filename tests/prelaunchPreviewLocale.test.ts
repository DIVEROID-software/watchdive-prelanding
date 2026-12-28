import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parse, type DefaultTreeAdapterTypes } from "parse5";
import { createHash } from "node:crypto";

import { applyPreviewCopy } from "../src/lib/prelaunchPreview/editorial.ts";
import { previewFeedback } from "../src/lib/prelaunchPreview/copy.ts";
import { PREVIEW_LOCALES, decidePreviewRequest, rewritePreviewLinks } from "../src/lib/prelaunchPreview/locale.ts";
import { previewSignupResponse, previewPollResponse } from "../src/lib/prelaunchPreview/signupRequest.ts";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const reservation = read("src/lib/prelaunchPreview/pages/reservation.html");
const index = read("src/lib/prelaunchPreview/pages/index.html");
const discussions = read("src/lib/prelaunchPreview/pages/discussions.html");

const PENDING = "If this address can receive email, a confirmation link is on its way. Open it to confirm.";

function page(path: string, headers?: HeadersInit) {
  return new Request(`https://watchdive.diveroid.com${path}`, { headers });
}

test("explicit lang is canonical and unsafe query parameters are removed in one redirect", () => {
  const dirty = decidePreviewRequest(page(
    "/prelaunch-preview?utm_source=meta&fbclid=Ab1&lang=FR&email=a@b.com&session_id=cs_test_123&next=https://evil.example",
  ));
  assert.equal(dirty.type, "redirect");
  if (dirty.type !== "redirect") return;
  assert.equal(dirty.location, "/prelaunch-preview?utm_source=meta&fbclid=Ab1&lang=fr");

  const invalid = decidePreviewRequest(page("/prelaunch-preview/reservation?lang=es-MX&lang=%0d%0aen&utm_medium=cpc"));
  assert.equal(invalid.type, "redirect");
  if (invalid.type !== "redirect") return;
  assert.equal(invalid.location, "/prelaunch-preview/reservation?utm_medium=cpc");

  const english = decidePreviewRequest(page("/prelaunch-preview?utm_source=meta&utm_id=9&gbraid=g&wbraid=w&ttclid=t&press_ref=abc"));
  assert.equal(english.type, "document");
  if (english.type !== "document") return;
  assert.equal(english.locale, "en");
  assert.equal(english.url.search, "?utm_source=meta&utm_id=9&gbraid=g&wbraid=w&ttclid=t&press_ref=abc");
});

test("browser and site locale fill lang only when the preview can show it", () => {
  const frenchBrowser = decidePreviewRequest(page("/prelaunch-preview/reservation?utm_source=meta", {
    "accept-language": "fr-CA,fr;q=0.9,en;q=0.4",
  }));
  assert.equal(frenchBrowser.type, "redirect");
  if (frenchBrowser.type !== "redirect") return;
  assert.equal(frenchBrowser.location, "/prelaunch-preview/reservation?utm_source=meta&lang=fr");

  const siteEnglish = decidePreviewRequest(page("/prelaunch-preview", {
    cookie: "watchdive.locale=en",
    "accept-language": "it",
  }));
  assert.equal(siteEnglish.type, "document");
  if (siteEnglish.type !== "document") return;
  assert.equal(siteEnglish.locale, "en");
  assert.equal(siteEnglish.url.search, "");

  const koreanCookie = decidePreviewRequest(page("/prelaunch-preview", {
    cookie: "watchdive.locale=ko",
    "accept-language": "it-IT,it;q=0.8",
  }));
  assert.equal(koreanCookie.type, "redirect");
  if (koreanCookie.type !== "redirect") return;
  assert.equal(koreanCookie.location, "/prelaunch-preview?lang=ko");

  const explicitEnglish = decidePreviewRequest(page("/prelaunch-preview?lang=en", {
    "accept-language": "es",
  }));
  assert.equal(explicitEnglish.type, "document");
  if (explicitEnglish.type !== "document") return;
  assert.equal(explicitEnglish.locale, "en");
});

test("sign-in keeps a cleaned language and tracking query on the discussions redirect", () => {
  const decision = decidePreviewRequest(page("/prelaunch-preview/sign-in?utm_campaign=spring&lang=ES&session_id=cs_live_1"));
  assert.deepEqual(decision, { type: "sign-in", search: "?utm_campaign=spring&lang=es" });
  const plain = decidePreviewRequest(page("/prelaunch-preview/sign-in"));
  assert.deepEqual(plain, { type: "sign-in", search: "" });
});

test("links keep language and tracking, and paid checkout stays on /reservation in USD params", () => {
  const pageUrl = new URL("https://watchdive.diveroid.com/prelaunch-preview/reservation?lang=it&utm_source=meta&utm_medium=paid&fbclid=click");
  const html = rewritePreviewLinks(
    '<a href="/prelaunch-preview">Home</a><a href="/prelaunch-preview/thank-you">No</a><a href="/reservation?lang=en">Pay</a><a href="/terms">T</a><a href="/privacy">P</a><form action="/prelaunch-preview/reservation"></form><link href="/prelaunch-preview/css/app.css">',
    pageUrl,
    "it",
  );
  assert.match(html, /href="\/prelaunch-preview\?lang=it&utm_source=meta&utm_medium=paid&fbclid=click"/);
  assert.match(html, /href="\/prelaunch-preview\/thank-you\?lang=it&utm_source=meta&utm_medium=paid&fbclid=click"/);
  assert.match(html, /href="\/reservation\?lang=it&utm_source=meta&utm_medium=paid&fbclid=click"/);
  assert.doesNotMatch(html, /session_id|currency|eur/i);
  assert.match(html, /href="\/it\/terms"/);
  assert.match(html, /href="\/it\/privacy"/);
  assert.match(html, /action="\/prelaunch-preview\/reservation\?lang=it&utm_source=meta&utm_medium=paid&fbclid=click"/);
  assert.match(html, /href="\/prelaunch-preview\/css\/app.css"/);

  const english = rewritePreviewLinks('<a href="/reservation?lang=en">Pay</a><a href="/terms">T</a>', new URL("https://watchdive.diveroid.com/prelaunch-preview"), "en");
  assert.match(english, /href="\/reservation\?lang=en"/);
  assert.match(english, /href="\/terms"/);
});

test("all four languages show signup, price, fee and refund copy and translated editorial frames", () => {
  const expected = {
    fr: "Envoyez-moi les actualités de lancement WatchDive.",
    it: "Inviami le novità sul lancio di WatchDive.",
    es: "Envíame las novedades del lanzamiento de WatchDive.",
  } as const;
  for (const locale of ["fr", "it", "es"] as const) {
    const offer = applyPreviewCopy(reservation, locale, "reservation");
    assert.match(offer, new RegExp(`<html lang="${locale}" data-wd-lang="${locale}"`));
    assert.match(offer, new RegExp(expected[locale].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.match(offer, /\$3/);
    assert.match(offer, /\$149/);
    assert.match(offer, /\$152 USD/);
    assert.doesNotMatch(offer, /€|EUR|£/);
    assert.doesNotMatch(offer, /Email me WatchDive launch updates\./);
    assert.doesNotMatch(offer, />Email address</);
    assert.match(offer, locale === "fr" ? />Adresse e-mail</ : locale === "it" ? />Indirizzo email</ : />Correo electrónico</);
    assert.match(offer, /name="emailMarketingConsent"/);
    const talk = applyPreviewCopy(discussions, locale, "discussions");
    assert.match(talk, new RegExp(expected[locale].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.doesNotMatch(talk, /Email me WatchDive launch updates\./);
    const hero = applyPreviewCopy(index, locale, "index");
    assert.equal((hero.match(/<iframe /g) ?? []).length, 17);
    assert.doesNotMatch(hero, /A More Affordable Way to Own a Dive Computer|Turn Your Smartwatch Into a Dive Computer/);
    assert.doesNotMatch(hero, /Does WatchDive have emergency or rescue features\?/);
    assert.doesNotMatch(hero, /Email me WatchDive launch updates\./);
    assert.equal((hero.match(new RegExp(expected[locale].replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g")) ?? []).length, 4);
  }
  const english = applyPreviewCopy(reservation, "en", "reservation");
  assert.match(english, /<html lang="en" data-wd-lang="en"/);
  assert.match(english, /Email me WatchDive launch updates\./);
  assert.match(english, /href="\/reservation\?lang=en"/);
  assert.doesNotMatch(english, /lang="en" class="custom-code-frame/);
});

function elements(node: DefaultTreeAdapterTypes.Node, name: string): DefaultTreeAdapterTypes.Element[] {
  const matches = "tagName" in node && node.tagName === name ? [node] : [];
  if ("childNodes" in node) for (const child of node.childNodes) matches.push(...elements(child, name));
  return matches;
}

test("each translated embedded document retains its original CSP-authorized script", () => {
  for (const language of ["fr", "it", "es"] as const) {
    const hero = parse(applyPreviewCopy(index, language, "index"));
    const frames = elements(hero, "iframe");
    assert.equal(frames.length, 17);
    for (const frame of frames) {
      const srcdoc = frame.attrs.find(attr => attr.name === "srcdoc")!.value;
      const doc = parse(srcdoc);
      assert.equal(elements(doc, "html")[0].attrs.find(attr => attr.name === "lang")?.value, language);
      const script = elements(doc, "script")[0].childNodes[0];
      assert.ok("value" in script);
      const digest = createHash("sha256").update(script.value).digest("base64");
      const csp = elements(doc, "meta").flatMap(meta => meta.attrs).find(attr => attr.value.includes("script-src"));
      assert.ok(csp?.value.includes(`'sha256-${digest}'`));
    }
    const source = frames[0].attrs.find(attr => attr.name === "srcdoc")!.value;
    assert.ok(source.includes({
      fr: "Un ordinateur de plongée plus accessible", it: "Un computer subacqueo più accessibile",
      es: "Una forma más asequible de tener un ordenador de buceo",
    }[language]));
  }
});

test("signup and poll use the preview language for feedback and the signed mail locale", async () => {
  const response = await previewSignupResponse(
    new Request("https://watchdive.diveroid.com/api/prelaunch-preview/signup", {
      method: "POST",
      headers: {
        origin: "https://watchdive.diveroid.com",
        "content-type": "application/json",
        referer: "https://watchdive.diveroid.com/prelaunch-preview?lang=fr&utm_source=meta&fbclid=click",
      },
      body: JSON.stringify({
        email: "person@example.com",
        placement: "hero",
        locale: "de",
        measurementConsent: true,
        attribution: { utmSource: "meta", fbclid: "click" },
      }),
    }),
    async (input) => {
      assert.equal(input.locale, "fr");
      assert.equal(input.attribution?.landingPath, "/prelaunch-preview");
      assert.equal(input.attribution?.utmSource, "meta");
      assert.equal(input.attribution?.fbclid, "click");
      return { status: "pending", message: PENDING, handle: "f".repeat(20) };
    },
  );
  const body = await response.json();
  assert.equal(body.message, previewFeedback("fr", "pending"));
  assert.notEqual(body.message, PENDING);

  const italian = await previewSignupResponse(
    new Request("https://watchdive.diveroid.com/api/prelaunch-preview/signup", {
      method: "POST",
      headers: {
        origin: "https://watchdive.diveroid.com",
        "content-type": "application/json",
        referer: "https://watchdive.diveroid.com/prelaunch-preview?lang=en",
        "accept-language": "es",
      },
      body: JSON.stringify({ email: "person@example.com", placement: "offer", locale: "it" }),
    }),
    async (input) => {
      assert.equal(input.locale, "it");
      assert.equal(input.attribution?.landingPath, "/prelaunch-preview");
      return { status: "already_verified", message: "" };
    },
  );
  assert.equal((await italian.json()).message, previewFeedback("it", "already"));

  const invalid = await previewSignupResponse(
    new Request("https://watchdive.diveroid.com/api/prelaunch-preview/signup", {
      method: "POST",
      headers: {
        origin: "https://watchdive.diveroid.com",
        "content-type": "application/json",
        referer: "https://watchdive.diveroid.com/prelaunch-preview/reservation?lang=es",
      },
      body: JSON.stringify({ email: "not-an-email", placement: "offer" }),
    }),
    async () => ({ status: "pending", message: PENDING }),
  );
  assert.equal((await invalid.json()).message, previewFeedback("es", "invalidEmail"));

  const poll = await previewPollResponse(
    new Request("https://watchdive.diveroid.com/api/prelaunch-preview/poll", {
      method: "POST",
      headers: { origin: "https://watchdive.diveroid.com", "content-type": "application/json" },
      body: JSON.stringify({ handle: "e".repeat(24), locale: "es" }),
    }),
    async () => ({ status: "verified" }),
  );
  assert.equal((await poll.json()).message, previewFeedback("es", "verified"));
  assert.equal(previewFeedback("en", "verified"), "Your email is confirmed.");
  for (const locale of ["en", "fr", "it", "es"] as const) {
    assert.doesNotMatch(previewFeedback(locale, "verified"), /launch updates|annonces du lancement|novità sul lancio|avisos de lanzamiento/);
  }
});

test("client locale wiring stays in behavior and measurement", () => {
  const behavior = read("public/prelaunch-preview/behavior.js");
  const measurement = read("src/lib/prelaunchPreview/measurement.tsx");
  assert.match(behavior, /params\.set\("lang", lang\)/);
  assert.match(behavior, /locale: pageLocale\(\)/);
  assert.match(behavior, /setAttribute\("aria-label", ui\(\)\.emailLabel\)/);
  assert.match(behavior, /This page does not save your answer/);
  assert.match(behavior, /go\(BASE \+ "\/reservation", email\.trim\(\), emailMarketingConsent\)/);
  assert.match(behavior, /showStatus\(anchor, ui\(\)\.verified\)/);
  assert.match(behavior, /Your email is confirmed\./);
  assert.doesNotMatch(behavior, /You're signed up for WatchDive launch updates\./);
  assert.match(behavior, /emailLabel: "Email address"/);
  assert.match(measurement, /LocalizedCookieChoiceBar locale=\{locale\}/);
  assert.match(measurement, /previewCookieSettingsLabel\(locale\)/);
  assert.doesNotMatch(measurement, /locale="en"/);
});


test("a browser with multiple preferred languages gets the highest-ranked language the preview supports", () => {
  const decision = decidePreviewRequest(new Request("https://watchdive.diveroid.com/prelaunch-preview", {
    headers: { "accept-language": "de-DE,de;q=0.9,fr-FR;q=0.8,es;q=0.6" },
  }));
  assert.deepEqual(decision, { type: "redirect", location: "/prelaunch-preview?lang=fr" });
});

test("Korean, Japanese and Taiwan Traditional Chinese stay canonical from ad link to signup", async () => {
  for (const [header, locale] of [["ko-KR", "ko"], ["ja-JP", "ja"], ["zh-Hant-TW", "zh-TW"]] as const) {
    const request = decidePreviewRequest(page("/prelaunch-preview?utm_source=meta", { "accept-language": header }));
    assert.deepEqual(request, { type: "redirect", location: `/prelaunch-preview?utm_source=meta&lang=${locale}` });
    const ad = new URL(`https://watchdive.diveroid.com/prelaunch-preview?lang=${locale}&utm_source=meta`);
    assert.equal(decidePreviewRequest(new Request(ad)).type, "document");
    const links = rewritePreviewLinks('<a href="/reservation?lang=en"></a><a href="/privacy"></a>', ad, locale);
    assert.ok(links.includes(`href="/reservation?lang=${locale}&utm_source=meta"`));
    assert.ok(links.includes(`href="/${locale.toLowerCase()}/privacy"`));
    const requestHeaders = { "content-type": "application/json", origin: ad.origin };
    const signup = await previewSignupResponse(new Request(`${ad.origin}/api/prelaunch-preview/signup`, {
      method: "POST", headers: requestHeaders, body: JSON.stringify({ email: "qa@example.com", placement: "hero", locale }),
    }), async input => {
      assert.equal(input.locale, locale);
      assert.equal(input.emailMarketingConsent, false);
      return { status: "pending", message: PENDING };
    });
    assert.equal((await signup.json()).message, previewFeedback(locale, "pending"));
    assert.notEqual(previewFeedback(locale, "pending"), PENDING);
    const html = applyPreviewCopy(index, locale, "index");
    assert.equal(elements(parse(html), "iframe").length, 17);
    assert.doesNotMatch(html, /A More Affordable Way to Own a Dive Computer|Does WatchDive require a subscription\?|Claim Your Early Access/);
    assert.ok(html.includes(`data-wd-lang="${locale}"`));
    const offer = applyPreviewCopy(reservation, locale, "reservation");
    assert.doesNotMatch(offer, /Reserve Now|Email me WatchDive launch updates|Send confirmation email/);
    for (const price of ["149", "152", "3"]) assert.ok(offer.includes(price));
  }
  const explicitTaiwan = decidePreviewRequest(page("/prelaunch-preview?lang=zh-tw", { "accept-language": "ko" }));
  assert.deepEqual(explicitTaiwan, { type: "redirect", location: "/prelaunch-preview?lang=zh-TW" });
  const simplified = decidePreviewRequest(page("/prelaunch-preview", { "accept-language": "zh-CN,en;q=0.8" }));
  assert.ok(simplified.type === "document" && simplified.locale === "en");
});

test("every served preview keeps WatchDive links and media off the retired marketplace", () => {
  const pages = { index, discussions, reservation, "thank-you": read("src/lib/prelaunchPreview/pages/thank-you.html") };
  const assets = new Set<string>();
  for (const locale of PREVIEW_LOCALES) {
    const url = new URL(`https://watchdive.diveroid.com/prelaunch-preview?lang=${locale}&utm_source=mail`);
    for (const name of Object.keys(pages) as (keyof typeof pages)[]) {
      const html = rewritePreviewLinks(applyPreviewCopy(pages[name], locale, name), url, locale);
      assert.equal(/prelaunch\.com|href="\/projects\//i.test(html), false, `${locale} ${name}`);
      for (const match of html.matchAll(/src="(\/prelaunch-preview\/media\/[a-f0-9]{12}\.webp)"/g)) {
        assets.add(match[1]);
      }
      if (name === "reservation") {
        assert.ok(html.includes(`href="/reservation?lang=${locale}&utm_source=mail"`));
        assert.ok(html.includes(`href="/prelaunch-preview/thank-you?lang=${locale}&utm_source=mail"`));
      }
    }
  }
  assert.equal(assets.size, 7);
  for (const path of assets) {
    const file = readFileSync(new URL(`../public${path}`, import.meta.url));
    assert.equal(file.toString("ascii", 8, 12), "WEBP");
  }
  for (const script of ["behavior.js", "discussions.js"]) {
    assert.doesNotMatch(read(`public/prelaunch-preview/${script}`), /prelaunch\.com/i);
  }
});
