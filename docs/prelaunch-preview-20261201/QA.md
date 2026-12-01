# WatchDive Prelaunch preview QA

Date: 2026-12-01. Runtime model: `grok-4.7` (`current_model_id` in the office session summary).

The page is an additive route on `watchdive-prelanding`. It does not change `/scuba`, the Italian signup branch, Meta ads, budgets, or pixels.

## What is served

- `/prelaunch-preview`
- `/prelaunch-preview/reservation`
- `/prelaunch-preview/discussions`
- `/prelaunch-preview/thank-you`
- `/prelaunch-preview/sign-in` redirects to the official Prelaunch sign-in

The document routes return the captured page, with `cache-control: private, no-store` and `x-robots-tag: noindex, nofollow, noarchive`. `/api/prelaunch-preview/signup` and `/api/prelaunch-preview/poll` are the waitlist POST routes. The path is not in the sitemap and is not a public cache segment. Local Vite readback of `/scuba` stayed the marketing document. `/it/scuba` is absent on this branch because Italian signup is the separate open pull request.

Project capture SHA-256: `92340385d29b68b0967ba98c9a77efccbc274fd4fcffa72a33b4a93be2d82da7`. That file matches the supplied snapshot and a live curl of the project HTML taken the same day. Reservation and thank-you were refreshed from the live rendered DOM on 2026-12-01 so the default color is White and the thank-you recommendations match the current page. Discussions comments are the hydrated Best-order capture.

## Rendered comparison

Same viewports, local preview against the live Prelaunch pages. pixelmatch threshold 0.1, device scale 1, Cookiebot hidden before the shot. Counts are the fraction of viewport pixels that differ. Detail is in `pixel-diff.json`.

| Page | 1440×900 | 390×844 |
| --- | ---: | ---: |
| Project | 18.55% | 5.57% |
| Reservation | 5.30% | 7.12% |
| Discussions | 4.32% | 5.57% |
| Thank-you, survey open | 95.34% | 56.72% |
| Thank-you, overlays closed | 0% | 0% |

The project desktop gap is the shared hero GIF `39a141ae-6379-41c6-9fc5-8ea36fa9c230` at two different frames. The hit-tested image id is the same. The live reservation label stayed “Color : White”, matching this preview. The open thank-you gap is this page’s survey link against the live Typeform popup. With both overlays closed, the thank-you viewport matched exactly.

- Project hero, title, description, email field, “Claim Your Early Access”, Overview / Discussions (5), and the “A More Affordable Way To Own A Dive Computer” section match. The hero is the live animated GIF, so one frame can show a different moment than another screenshot.
- FAQ questions match. Answers are in the page and open one at a time. The checked answer begins “Yes. WatchDive can be used as your primary dive computer.”
- Reservation layout, $149 / $299, guarantees, and collapsed FAQ match. The default color is White, with Black as the other swatch. Choosing Black updates the label and the product image id without a request.
- Discussions shows the five captured comments, including Jignesh Bathiya and “I’m Jay, founder and CEO of DIVEROID”.
- Thank-you shows the interest sentence, the five comments, and the current “You May Also Like” set (Real Farms, GridsLab, Lumifero, Tomo Box, GINSEKI, Anchor Bracelets).
- Mobile header opens a Login panel and sets the button to “Close menu”.

Seventeen product frames are present. After their own height messages, frame 4 is 1px on both the live page and this preview. The others keep the measured desktop heights.

## Functional checks

Email signup calls the existing WatchDive waitlist service (`joinWaitlist`) and the confirmation poll (`pollVerification`). The browser shows the service’s pending sentence, “Something went wrong. Please try again.”, the closed-list sentence, and, after the poll reports verified, “You're signed up for WatchDive launch updates.” Measurement consent is forced off, so this page does not grant an ad-measurement lead. A cross-origin POST is rejected before the service runs.

The isolated tests pass a fake join and a fake poll. They do not create a Notion row, send mail, or start a payment. A live invalid-email POST to the local route returned 400 without calling the service. No valid address was submitted to the live service in this check.

In the browser, requests to the signup and poll routes were intercepted:

- `wd-preview-qa@example.com` from `/prelaunch-preview?utm_source=qa&userEmail=hidden@example.com` posted `placement: "hero"` and `utmSource: "qa"`. The address stayed out of the URL and out of `sessionStorage`. The pending sentence appeared, then the verified sentence when the intercepted poll returned verified. The page did not navigate away.
- A second form showed the error sentence.
- Reserve Now on `/prelaunch-preview/reservation` posted `placement: "offer"` and showed the closed-list sentence. It did not open checkout. “No thanks” still opens the local thank-you page and does not submit an email.
- The thank-you OK link is `https://form.typeform.com/to/e3bObCO3`. It was not opened. Close removes the dialog.
- Reply navigates to `https://www.prelaunch.com/dashboard/sign-in` with the captured discussions return path. `/prelaunch-preview/sign-in` responds 302 to the official project sign-in. Login and register links in the captured pages point at prelaunch.com.
- No browser request hit `/api/reservation`, Stripe, Notion, or Cognito.
- `node --experimental-strip-types --test tests/prelaunchPreview.test.ts tests/prelaunchPreviewSignup.test.ts`: 8 passed, 0 failed. `npx tsc --noEmit` passed.

## Preview

Pull request: https://github.com/DIVEROID-software/watchdive-prelanding/pull/90

Vercel preview, deployment `dpl` reported Ready for commit `8d5207b`:

https://watchdive-prelanding-git-prelaunc-599473-jays-projects-c61403c8.vercel.app/prelaunch-preview

An unauthenticated request receives Vercel deployment protection (HTTP 302 to the Vercel login). The page was verified on the local Vite server, which returned the Prelaunch document with `x-robots-tag: noindex, nofollow, noarchive`. Production `/scuba` was not changed.

## Limitations

- Cookiebot is not copied. It was hidden on the live page before the pixel count.
- The thank-you dialog links to Typeform `e3bObCO3`. This check did not submit that form. The captured Typeform shell is removed because its script is not loaded.
- `/prelaunch-preview/sign-in` redirects to the official Prelaunch sign-in. The unused captured sign-in file still has `client_id=redacted` and is not served.
- Comment bodies, the count 5, and Best ordering are frozen at this capture. Newest and Oldest do not reorder them. Reply and Login to Comment leave for the official sign-in.
- “You May Also Like” and other marketplace links can change on Prelaunch after this capture. Those links go to prelaunch.com. Product images are loaded from Prelaunch and CloudFront.
- “Let Us Know” opens the official discussions page.
- Reserve Now registers the email with the WatchDive waitlist. It does not take the Prelaunch deposit and it does not call Stripe.
- The production signup path can register when the deployment has the existing waitlist environment. This check did not create a customer or a payment.
- No advertising object was read or changed. The Vercel preview remains behind deployment protection for anonymous requests.

## DIVEROID masthead, post-signup navigation and measurement

The later release replaces the Prelaunch platform wordmark and icon with official DIVEROID assets. WatchDive product artwork is preserved. Successful hero signup opens the captured reservation offer; No thanks opens the captured thank-you page. Registration uses the WatchDive waitlist. This release does not enable paid checkout.

A combined production-build Chrome check exercised desktop (1440px) with opt-in and mobile (390px) with Global Privacy Control. Each submitted one intercepted signup, reached the local reservation screen with the campaign query intact and no email in its URL, and showed the DIVEROID logo. The granted signup carried measurement consent. Meta, Google and Clarity attempted to load only after consent in the opt-in scenario; rejection on the offer page revoked consent. Global Privacy Control withheld identifiers and no vendor tag was requested. The test used synthetic public tag IDs, intercepted vendors and a fixture signup response, so it records neither a customer send nor a paid conversion.

The same desktop and mobile checks also verified the hero email is pre-filled on the offer, transferred by same-origin POST and kept out of the address bar. Direct GET visits start with a blank field.
