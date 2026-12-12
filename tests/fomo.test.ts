// The progress bar and the review set. Both make a public factual claim, so the
// arithmetic behind them is tested rather than trusted.
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { test } from "node:test";

import {
  BETA_REVIEWS,
  PUBLICATION_APPROVED_REVIEW_IDS,
  PUBLISHABLE_REVIEWS,
} from "../src/data/beta-reviews.ts";
import { BETA_REVIEWS_KO } from "../src/data/beta-reviews.ko.ts";
import {
  AVATAR_DIR,
  AVATAR_TONES,
  avatarSrc,
  avatarTone,
  initials,
} from "../src/lib/reviewAvatar.ts";
import { countdownFrom, KICKSTARTER_LAUNCH_ISO } from "../src/lib/launch.ts";
import {
  formatCount,
  OFF_PLATFORM_BASELINE,
  WAITLIST_CAP,
  waitlistClosed,
  waitlistProgress,
} from "../src/lib/waitlistProgress.ts";

// --- launch line ---------------------------------------------------------

test("the Kickstarter countdown targets midnight UTC and stops at launch", () => {
  assert.equal(KICKSTARTER_LAUNCH_ISO, "2027-01-12T00:00:00.000Z");
  assert.deepEqual(countdownFrom(Date.parse("2027-01-09T21:45:30Z")), {
    days: 2,
    hours: 2,
    minutes: 14,
    seconds: 30,
  });
  assert.deepEqual(countdownFrom(Date.parse("2027-01-11T23:59:59.999Z")), {
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 1,
  });
  assert.equal(countdownFrom(Date.parse("2027-01-12T00:00:00Z")), null);
  assert.equal(countdownFrom(Date.parse("2027-01-12T00:01:00Z")), null);
});

// --- waitlist progress -----------------------------------------------------

test("the public figure is the recorded baseline plus the live count", () => {
  const progress = waitlistProgress(4);
  assert.equal(progress.total, OFF_PLATFORM_BASELINE + 4);
  assert.equal(progress.remaining, WAITLIST_CAP - OFF_PLATFORM_BASELINE - 4);
  assert.equal(progress.cap, WAITLIST_CAP);
  assert.equal(progress.full, false);
});

test("a missing or nonsense live count degrades to the baseline alone", () => {
  for (const bad of [undefined, null, Number.NaN, -12, Infinity]) {
    assert.equal(waitlistProgress(bad).total, OFF_PLATFORM_BASELINE);
  }
});

test("the bar can never exceed the cap or promise negative spots", () => {
  const over = waitlistProgress(WAITLIST_CAP * 2);
  assert.equal(over.total, WAITLIST_CAP);
  assert.equal(over.remaining, 0);
  assert.equal(over.percent, 100);
  assert.equal(over.full, true);
});

test("the percentage stays inside 0–100", () => {
  for (const count of [0, 1, 1_000, WAITLIST_CAP, WAITLIST_CAP * 10]) {
    const { percent } = waitlistProgress(count);
    assert.ok(percent >= 0 && percent <= 100, `percent out of range: ${percent}`);
  }
});

// A cap the page draws but never enforces is invented scarcity. The predicate
// the submit gate reads has to flip at exactly the point the bar fills.
test("the list closes exactly when the bar fills", () => {
  const roomLeft = WAITLIST_CAP - OFF_PLATFORM_BASELINE;
  assert.equal(waitlistClosed(roomLeft - 1), false);
  assert.equal(waitlistClosed(roomLeft), true);
  assert.equal(waitlistClosed(roomLeft + 1_000), true);
  assert.equal(waitlistProgress(roomLeft).full, waitlistClosed(roomLeft));
});

test("counts are grouped for reading", () => {
  assert.equal(formatCount(26_321), "26,321");
  assert.equal(formatCount(30_000), "30,000");
});

// --- reviews ---------------------------------------------------------------

test("every review carries an attributable identity and an English rendering", () => {
  for (const review of BETA_REVIEWS) {
    assert.ok(review.name.trim().length > 0, `review ${review.id} has no name`);
    assert.ok(review.city.trim().length > 0, `review ${review.id} has no city`);
    assert.ok(review.en.trim().length > 0, `review ${review.id} has no English text`);
    assert.ok(review.rating === 4 || review.rating === 5, `review ${review.id} rating`);
  }
});

// The Korean copy is a separate module so the English page never ships it. It
// intentionally carries only publishable ids: withheld claims must not leak
// into a public translation chunk even though the component filters them too.
test("every publishable review has Korean copy, and the module carries nothing else", () => {
  assert.equal(Object.keys(BETA_REVIEWS_KO).length, PUBLISHABLE_REVIEWS.length);
  const ids = new Set(PUBLISHABLE_REVIEWS.map((review) => review.id));
  for (const review of PUBLISHABLE_REVIEWS) {
    assert.ok(
      (BETA_REVIEWS_KO[review.id] ?? "").trim().length > 0,
      `review ${review.id} has no Korean copy`,
    );
  }
  for (const key of Object.keys(BETA_REVIEWS_KO)) {
    assert.ok(ids.has(Number(key)), `Korean copy ${key} matches no review`);
  }
});

test("review ids are unique", () => {
  const ids = new Set(BETA_REVIEWS.map((review) => review.id));
  assert.equal(ids.size, BETA_REVIEWS.length);
});

// A testimonial we publish is our own advertising claim. Anything asserting a
// price, an algorithm or a safety feature that `docs/01-product-truth.md` still
// lists as unconfirmed stays out until it has evidence.
test("the exhaustive Product Truth allowlist is the only publishable review set", () => {
  const originallyFlagged = BETA_REVIEWS.filter((review) => review.unverifiedClaim);
  assert.ok(originallyFlagged.length > 0, "expected the claims gate to be holding something back");

  for (const review of originallyFlagged) {
    assert.ok(
      !PUBLISHABLE_REVIEWS.includes(review),
      `review ${review.id} carries an unverified claim but is publishable`,
    );
  }
  assert.deepEqual(
    PUBLISHABLE_REVIEWS.map(({ id }) => id),
    [...PUBLICATION_APPROVED_REVIEW_IDS],
  );
});

// --- reviewer avatars ------------------------------------------------------
//
// The circle beside a name asserts "this is who wrote it". A photo may only
// appear for a tester who actually sent one, so these tests guard the join
// rather than the styling.

test("initials come from the first and last word of a name", () => {
  assert.equal(initials("Joshua Brown"), "JB");
  assert.equal(initials("Christian Moore"), "CM");
  // A hyphenated given name is one word, not two.
  assert.equal(initials("Jun-ho Jeong"), "JJ");
  assert.equal(initials("Nicholas Ng"), "NN");
  // Middle names do not get a letter; the surname keeps its place.
  assert.equal(initials("Mary Jane Watson"), "MW");
});

test("initials survive a name a person could actually have", () => {
  assert.equal(initials("madonna"), "M");
  assert.equal(initials("  Holly   James  "), "HJ");
  assert.equal(initials(""), "?");
  assert.equal(initials("   "), "?");
});

test("a name always resolves to the same tone from the palette", () => {
  for (const review of BETA_REVIEWS) {
    const tone = avatarTone(review.name);
    assert.ok(AVATAR_TONES.includes(tone), `${review.name} got an off-palette tone`);
    // Each lane renders its reviews twice, so both copies must match.
    assert.equal(tone, avatarTone(review.name));
  }
});

// A photo is opt-in per review and joins on the id, so a renamed or duplicated
// tester can never inherit someone else's face.
test("only reviews flagged as having a photo resolve to an image", () => {
  for (const review of BETA_REVIEWS) {
    const src = avatarSrc(review);
    if (!review.hasPhoto) {
      assert.equal(src, undefined, `review ${review.id} has no photo but resolved to ${src}`);
      continue;
    }
    assert.equal(src, `${AVATAR_DIR}/${review.id}.webp`);
  }
});

// The worst outcome this feature has is a real person's name over a face that
// is not theirs. A declared photo that is not on disk would ship a broken
// circle; a photo on disk for a review that never claimed one is a face we
// cannot account for. Both are caught here rather than in production.
test("every declared reviewer photo exists, and every stored photo is declared", () => {
  const root = new URL("../public" + AVATAR_DIR + "/", import.meta.url);

  const declared = new Set(
    BETA_REVIEWS.filter((review) => review.hasPhoto).map((review) => `${review.id}.webp`),
  );
  for (const file of declared) {
    assert.ok(existsSync(new URL(file, root)), `review photo ${file} is declared but missing`);
  }

  const stored = existsSync(root) ? readdirSync(root).filter((file) => !file.startsWith(".")) : [];
  for (const file of stored) {
    assert.ok(declared.has(file), `${file} is in ${AVATAR_DIR} but no review claims it`);
  }
});

// --- first-100 line above the hero field -----------------------------------

import {
  earlyBirdRace,
  earlyBirdRaceCopy,
  earlyBirdRaceHighlight,
} from "../src/lib/earlyBirdRace.ts";
import { SUPPORTED_LOCALES } from "../src/lib/i18n/locale.ts";
import { FROZEN_LANDING_MESSAGES } from "../src/lib/i18n/frozen-landing-messages.ts";

// Owner override, 2026-10-23: first 100 followed by the USD 200 tier;
// the hero retains the existing local early-bird estimate in every locale.
test("every locale states the price, first 100, Kickstarter and next USD 200 tier", () => {
  for (const locale of SUPPORTED_LOCALES) {
    const price = FROZEN_LANDING_MESSAGES[locale].hero.nowPrice;
    const copy = earlyBirdRace(locale, price);
    assert.match(earlyBirdRaceCopy[locale], /\{price\}/, locale);
    assert.match(earlyBirdRaceCopy[locale], /\{seats\}/, locale);
    assert.match(copy, /100/, locale);
    assert.match(copy, /Kickstarter/, locale);
    assert.match(copy, /200/, locale);
    const marker = earlyBirdRaceHighlight[locale];
    assert.equal(copy.split(marker).length, 2, `${locale}: exactly one highlight target`);
    assert.ok(copy.indexOf(marker) < copy.indexOf("200"), locale);
    assert.ok(copy.toLocaleLowerCase(locale).includes(price.toLocaleLowerCase(locale)), locale);
    assert.doesNotMatch(copy, /\{[^}]+\}/, locale);
    // Explicit USD next-tier wording is owner-approved; no invented FX rate.
    if (locale !== "en" && locale !== "ko" && locale !== "nl" && locale !== "it") {
      assert.doesNotMatch(copy, /(?<![A-Z])\$\s?\d/, locale);
    }
  }
});

test("the line keeps the exact owner-approved ko/en copy and localized price wording", () => {
  assert.equal(
    earlyBirdRace("en", "$149"),
    "$149 early bird: first 100 Kickstarter backers. After that the price goes up to $200.",
  );
  assert.equal(
    earlyBirdRace("ko", "$149"),
    "$149 얼리버드: Kickstarter 선착순 100명. 이후 가격은 $200로 올라요.",
  );
  assert.equal(
    earlyBirdRace("es", "unos 140 €"),
    "Unos 140 € de lanzamiento: los 100 primeros patrocinadores en Kickstarter. Después, el precio sube a 200 USD.",
  );
});

test("the line states no waitlist figure, countdown, deadline or remaining places", () => {
  for (const locale of SUPPORTED_LOCALES) {
    const copy = earlyBirdRaceCopy[locale];
    assert.doesNotMatch(copy, /\{total\}|wait|espera|attend|warten|기다|等候|待って/i, locale);
    assert.doesNotMatch(copy, /\d+\s*(spots|places|plazas|Plätze|자리|席|名额|名額)/i, locale);
    assert.doesNotMatch(copy, /hours?|minutes?|today|tonight|ends|시간|今天|今日/i, locale);
  }
});
