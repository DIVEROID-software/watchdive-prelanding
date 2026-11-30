# WatchDive Prelaunch preview QA

Date: 2026-12-01. Runtime model: `grok-4.7` (`current_model_id` in the office session summary).

The page is an additive route on `watchdive-prelanding`. It does not change `/scuba`, the Italian signup branch, Meta ads, budgets, or pixels.

## What is served

- `/prelaunch-preview`
- `/prelaunch-preview/reservation`
- `/prelaunch-preview/discussions`
- `/prelaunch-preview/thank-you`
- `/prelaunch-preview/sign-in`

Each route returns the captured document itself, with `cache-control: private, no-store` and `x-robots-tag: noindex, nofollow, noarchive`. The path is not in the sitemap and is not a public cache segment. Local Vite readback of `/scuba` stayed the marketing document. `/it/scuba` is absent on this branch because Italian signup is the separate open pull request.

Project capture SHA-256: `92340385d29b68b0967ba98c9a77efccbc274fd4fcffa72a33b4a93be2d82da7`. That file matches the supplied snapshot and a live curl of the project HTML taken the same day. Reservation and thank-you were refreshed from the live rendered DOM on 2026-12-01 so the default color is White and the thank-you recommendations match the current page. Discussions comments are the hydrated Best-order capture.

## Rendered comparison

Desktop 1440 and mobile 390, local preview against the live Prelaunch project, reservation, discussions, and thank-you pages.

- Project hero, title, description, email field, “Claim Your Early Access”, Overview / Discussions (5), and the “A More Affordable Way To Own A Dive Computer” section match. The hero is the live animated GIF, so one frame can show a different moment than another screenshot.
- FAQ questions match. Answers are in the page and open one at a time. The checked answer begins “Yes. WatchDive can be used as your primary dive computer.”
- Reservation layout, $149 / $299, guarantees, and collapsed FAQ match. The default color is White, with Black as the other swatch. Choosing Black updates the label and the product image id without a request.
- Discussions shows the five captured comments, including Jignesh Bathiya and “I’m Jay, founder and CEO of DIVEROID”.
- Thank-you shows the interest sentence, the five comments, and the current “You May Also Like” set (Real Farms, GridsLab, Lumifero, Tomo Box, GINSEKI, Anchor Bracelets).
- Mobile header opens a Login panel and sets the button to “Close menu”.

Seventeen product frames are present. After their own height messages, frame 4 is 1px on both the live page and this preview. The others keep the measured desktop heights.

## Functional checks

No request was made to `/api/reservation`, Stripe, Cognito authentication, Typeform, Notion, or the WatchDive CRM.

- An email submit from `/?utm_source=qa&userEmail=hidden@example.com` landed on `/prelaunch-preview/reservation?utm_source=qa`. The address `wd-preview-qa@example.com` was in the field and in `sessionStorage` only.
- Reserve Now landed on `/prelaunch-preview/thank-you?utm_source=qa` and did not charge a card.
- Gallery image 2 shows the previous, current, and next stills ending in `39a141ae…gif`, `dc49a1da…png`, and `08bf9beb…png`.
- The thank-you question “Why did you reserve WatchDive?” closes on OK and does not store the typed answer.
- Reply opens the local sign-in page. A filled sign-in clears the password, shows “This preview does not create an account or send what you type.”, and stays on the page.
- `node --experimental-strip-types --test tests/prelaunchPreview.test.ts`: 2 passed, 0 failed.

## Preview

Pull request: https://github.com/DIVEROID-software/watchdive-prelanding/pull/90

Vercel preview, deployment `dpl` reported Ready for commit `8d5207b`:

https://watchdive-prelanding-git-prelaunc-599473-jays-projects-c61403c8.vercel.app/prelaunch-preview

An unauthenticated request receives Vercel deployment protection (HTTP 302 to the Vercel login). The page was verified on the local Vite server, which returned the Prelaunch document with `x-robots-tag: noindex, nofollow, noarchive`. Production `/scuba` was not changed.

## Limitations

- Cookiebot is not copied.
- The feedback question is drawn locally. It does not open Typeform `e3bObCO3` and it does not submit an answer.
- Sign-in does not create an account. Its stylesheet is the public Cognito login CSS used for the visual shell. The committed source says `client_id=redacted`, and the served page has no client id, CSRF token, form action, or Cognito host.
- Comment bodies, the count 5, and Best ordering are frozen at this capture. Newest and Oldest do not reorder them.
- “You May Also Like” and other marketplace links can change on Prelaunch after this capture. Those links go to prelaunch.com. Product images are loaded from Prelaunch and CloudFront.
- “Let Us Know” opens the local discussions page.
- This is a rendered and copy comparison, not a numeric pixel-diff score.
- No advertising object was read or changed.
