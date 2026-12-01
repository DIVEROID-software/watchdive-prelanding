import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { prelaunchPreviewPage } from "../src/lib/prelaunchPreview/paths.ts";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("preview paths stay on the additive route", () => {
  assert.equal(prelaunchPreviewPage("/prelaunch-preview"), "index");
  assert.equal(prelaunchPreviewPage("/prelaunch-preview/"), "index");
  assert.equal(prelaunchPreviewPage("/prelaunch-preview/reservation"), "reservation");
  assert.equal(prelaunchPreviewPage("/prelaunch-preview/discussions/"), "discussions");
  assert.equal(prelaunchPreviewPage("/prelaunch-preview/thank-you"), "thank-you");
  assert.equal(prelaunchPreviewPage("/prelaunch-preview/sign-in"), "sign-in");
  assert.equal(prelaunchPreviewPage("/"), null);
  assert.equal(prelaunchPreviewPage("/it/scuba"), null);
  assert.equal(prelaunchPreviewPage("/scuba"), null);
  assert.equal(prelaunchPreviewPage("/reservation"), null);
});

test("captured pages keep the project wording and do not call live checkout", () => {
  const index = read("src/lib/prelaunchPreview/pages/index.html");
  const reservation = read("src/lib/prelaunchPreview/pages/reservation.html");
  const discussions = read("src/lib/prelaunchPreview/pages/discussions.html");
  const thanks = read("src/lib/prelaunchPreview/pages/thank-you.html");
  const signIn = read("src/lib/prelaunchPreview/pages/sign-in.html");
  const behavior = read("public/prelaunch-preview/behavior.js");

  assert.match(index, /WatchDive: Turn Your Smartwatch Into a Dive Computer/);
  assert.match(index, /Claim Your Early Access/);
  assert.match(index, /Yes\. WatchDive can be used as your primary dive computer\./);
  assert.match(index, /41–49 mm/);
  assert.match(index, /Discussions<span class="ml-2 inline-flex">\(5\)<\/span>/);
  assert.match(reservation, /Reserve Your Special Discount/);
  assert.match(reservation, /\$152 USD before any applicable shipping and tax/);
  assert.match(reservation, /refund the \$3 fee only if we cancel the launch/);
  assert.match(reservation, /href="\/reservation\?lang=en"/);
  assert.doesNotMatch(reservation, /Money-Back Guarantee|refundable deposit|alt="White"|>White</);
  assert.match(discussions, /Jignesh Bathiya/);
  assert.match(discussions, /I’m Jay, founder and CEO of DIVEROID/);
  assert.match(thanks, /Thank You/);
  assert.match(thanks, /Thanks for your interest in WatchDive: Turn Your Smartwatch Into a Dive Computer/);
  assert.match(thanks, /We.ll be in touch soon/);
  assert.match(thanks, /Jignesh Bathiya/);
  assert.match(thanks, /Real Farms/);
  assert.match(behavior, /This page does not save your answer/);
  assert.match(behavior, /https:\/\/form\.typeform\.com\/to\/e3bObCO3/);
  assert.match(behavior, /\/api\/prelaunch-preview\/signup/);
  assert.match(behavior, /\/api\/prelaunch-preview\/poll/);
  assert.match(behavior, /go\(BASE \+ "\/reservation", email\.trim\(\)\)/);
  assert.match(behavior, /params\.delete\("userEmail"\)/);
  assert.match(behavior, /params\.delete\("email"\)/);
  assert.match(behavior, /\/brand\/reservation\/diveroid-wordmark-color-transparent\.png/);
  assert.match(behavior, /alt="DIVEROID"/);
  assert.doesNotMatch(behavior, /logo\.svg/);
  assert.doesNotMatch(behavior, /fbq\(/);
  assert.doesNotMatch(behavior, /gtag\(/);
  assert.doesNotMatch(behavior, /\/api\/meta/);
  assert.match(signIn, /Sign in with your username and password/);
  assert.match(signIn, /This preview does not create an account or send what you type\./);
  assert.doesNotMatch(behavior, /sessionStorage/);
  assert.doesNotMatch(behavior, /\/api\/reservation/);
  assert.doesNotMatch(behavior, /js\.stripe\.com/);
  assert.doesNotMatch(behavior, /notion\.so/);
  assert.doesNotMatch(behavior, /amazoncognito/);
  assert.match(index, /https:\/\/www\.prelaunch\.com\/dashboard\/sign-in\?redirectURL=/);
  assert.doesNotMatch(index, /href="\/prelaunch-preview\/sign-in"/);

  for (const page of [index, reservation, discussions, thanks]) {
    assert.match(page, /<footer\b[^>]*>[\s\S]*?WatchDive is operated by DIVEROID LTD\./);
    assert.match(page, /DIVEROID LTD<\/title>/);
    assert.match(page, /alt="DIVEROID"/);
    assert.match(page, /src="\/brand\/reservation\/diveroid-wordmark-color-transparent\.png"/);
    assert.match(page, /href="\/favicon\.png"/);
    assert.match(page, /href="\/apple-touch-icon\.png"/);
    assert.doesNotMatch(page, /logo\.svg/);
    assert.doesNotMatch(page, /favicon-32\.png/);
    assert.doesNotMatch(page, /apple-touch-icon-256\.png/);
  }
  assert.match(index, /property="og:site_name" content="DIVEROID LTD"/);
  assert.match(index, /rel="canonical" href="https:\/\/watchdive\.diveroid\.com\/prelaunch-preview"/);
  assert.match(index, /39a141ae-6379-41c6-9fc5-8ea36fa9c230\.gif/);
  assert.match(reservation, /watchdive-black\.webp/);

  for (const page of [index, reservation, discussions, thanks, signIn]) {
    assert.match(page, /name="robots" content="noindex, nofollow"/);
    assert.match(page, /\/prelaunch-preview\/behavior\.js/);
    assert.doesNotMatch(page, /\/api\/reservation/);
    assert.doesNotMatch(page, /js\.stripe\.com/);
    assert.doesNotMatch(page, /_csrf/);
    assert.doesNotMatch(page, /client_id=/);
    assert.doesNotMatch(page, /amazoncognito\.com/);
    assert.doesNotMatch(page, /<script\b[^>]*src="\/_next\//);
  }
});
