import { googleClientId } from "@/lib/analytics/browserContext";
import { attachVerifiedGoogleClient } from "@/lib/googleTag";
import { SignupReservationOffer } from "@/components/reservation/SignupReservationOffer";
import { VerifyStep } from "@/components/reservation/verify-steps";
import { BuddyJump } from "@/components/referral/BuddyJump";
import { VerifiedBuddyCard } from "@/components/referral/VerifiedBuddyCard";
import { PriceGoal } from "@/components/referral/PriceGoal";
import { PhoneOptInCard } from "@/components/phone-optin-card";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import {
  confirmVerification,
  pollVerification,
  grantConfirmationMeasurement,
  withdrawConfirmationMeasurement,
} from "@/lib/api/waitlist.functions";
import {
  clearWithdrawalRecorded,
  MeasurementAsk,
  measurementAskEligible,
  withdrawalNeedsRetry,
} from "@/components/measurement-ask";
import { MEASUREMENT_CHOICE_EVENT } from "@/lib/measurementChoice";
import { trackRetargetingBrowser } from "@/lib/retargeting/browser";
import { parseBrowserRetargetingEvent } from "@/lib/retargeting/receipt";
import { withdrawEverySignup } from "@/lib/signupHandleWithdrawal";
import { rememberSignupHandle } from "@/lib/signupHandles";
import { resolveGeoCountryWithin } from "@/lib/consentRegion";
import {
  getMetaCookies,
  getMetaMeasurementConsent,
  initMetaPixel,
  measurementPermitted,
  trackMetaEmailVerified,
  trackMetaPhoneLead,
} from "@/lib/metaPixel";
import type { BrowserLead } from "@/lib/verification/contracts";
import { krAdConsentReceipt } from "@/lib/krAdConsentCopy";
import { verificationTokenFromFragment } from "@/lib/verification/tokenShape";
import { EN_FROZEN_LANDING_MESSAGES } from "@/lib/i18n/frozen-landing-en";
import { homePath, privacyPath, referralPath, termsPath } from "@/lib/i18n/locale";
import {
  useCurrentLocale,
  useFrozenLandingMessages,
  useLandingPriceClaim,
} from "@/lib/i18n/use-current-locale";
import { loadReferralPriceClaimOnly } from "@/lib/i18n/price-claim-loader";

// No third-party script starts on load. This route carries the token in its
// fragment, so the root gates every tag off it. The Meta pixel is started here
// only after the fragment is stripped, the confirmation has succeeded, and
// measurement is allowed — this is the one page most people actually see after
// confirming (in their mail app, not the tab that signed up), so without it the
// confirmation reached Meta with no browser context at all.

export const Route = createFileRoute("/verify")({
  // Only for the SMS card's terms line; no loader data while Buddy Invite is off.
  loader: () => loadReferralPriceClaimOnly("en"),
  head: () => ({
    meta: [
      { title: EN_FROZEN_LANDING_MESSAGES.verify.metaTitle },
      {
        name: "description",
        content: EN_FROZEN_LANDING_MESSAGES.verify.metaDescription,
      },
      // The token lives in the fragment, which is never sent on a navigation.
      // no-referrer keeps it out of any onward request this page makes too.
      { name: "referrer", content: "no-referrer" },
      { name: "robots", content: "noindex, nofollow, noarchive" },
    ],
  }),
  component: VerifyPage,
});

type ViewState =
  "reading" | "waiting" | "confirming" | "verified" | "expired" | "invalid" | "missing" | "error";

/**
 * A page being prerendered or opened in a background tab was not opened by a
 * person. Some mail clients and link scanners fetch and even execute a page to
 * build a preview, and confirming there would consume somebody's link without
 * them ever seeing it. So the confirmation waits for the document to actually
 * be visible; if it never is, the button below is the manual path.
 */
function isUserPresent(): boolean {
  const doc = document as Document & { prerendering?: boolean };
  if (doc.prerendering) return false;
  return document.visibilityState === "visible";
}

// The mail puts the bare token in the fragment: a literal `=` is eaten by the
// quoted-printable transfer encoding mail bodies use. Recovery of a wrapped
// fragment lives in the shared parser. It still only checks shape.
const CONFIRM_GEO_WAIT_MS = 1_500;

function tokenFromFragment(hash: string): string | undefined {
  return verificationTokenFromFragment(hash);
}

function Card({
  children,
  role = "status",
}: {
  children: React.ReactNode;
  role?: "status" | "alert";
}) {
  return (
    <div
      role={role}
      aria-live="polite"
      className="wd-verify-card rounded-3xl border border-white/15 bg-white/10 p-6 text-white shadow-2xl backdrop-blur sm:p-8"
    >
      {children}
    </div>
  );
}

export function VerifyPage() {
  const locale = useCurrentLocale();
  const copy = useFrozenLandingMessages().verify;
  const referralEnabled = Boolean(useLandingPriceClaim());
  const [state, setState] = useState<ViewState>("reading");
  // The share link is offered here because most people confirm on the phone
  // they signed up on, leaving the polling tab unseen.
  const [refCode, setRefCode] = useState("");
  const [freshConfirmationAt, setFreshConfirmationAt] = useState(0);
  const [buddyToken, setBuddyToken] = useState("");
  // Day of the Korean advertising consent; set only when the server confirms one.
  const [adConsentOn, setAdConsentOn] = useState<string>();
  const [phoneAdded, setPhoneAdded] = useState(false);
  const [shown179, setShown179] = useState(false);
  // Built from the origin actually serving this page, so no external URL is
  // written into a route that must not reference one.
  const shareUrl =
    typeof window !== "undefined" && refCode
      ? `${window.location.origin}${referralPath(locale, refCode)}`
      : "";
  const token = useRef<string | undefined>(undefined);
  const started = useRef(false);
  // Withdraw-only credential for this signup, from the confirm response.
  const refusalHandle = useRef<string | undefined>(undefined);
  const [askMeasurement, setAskMeasurement] = useState(false);

  /**
   * The browser halves of whatever the server just sent, under the server's own
   * event ids so each pair dedupes. The pixel starts here and only here — after
   * every request that carries the token has already been made.
   */
  const fireConversions = (sent: { browserLead?: BrowserLead; registration?: unknown }) => {
    initMetaPixel();
    if (sent.browserLead) {
      trackMetaEmailVerified(sent.browserLead.eventId, sent.browserLead.source);
      if (sent.browserLead.hasPhone) {
        trackMetaPhoneLead(`${sent.browserLead.eventId}:phone`, sent.browserLead.source);
      }
    }
    const registration = parseBrowserRetargetingEvent(sent.registration);
    if (!registration) return;
    const result = trackRetargetingBrowser(registration);
    if (result.reason !== "consent") return;
    const retry = () => {
      window.removeEventListener(MEASUREMENT_CHOICE_EVENT, retry);
      trackRetargetingBrowser(registration);
    };
    window.addEventListener(MEASUREMENT_CHOICE_EVENT, retry);
  };

  /**
   * Records the grant server-side; the server sends what was withheld and may
   * return the browser halves. `status: "retry"` means the write was not
   * confirmed, so the same call is repeated a few times. False leaves a retry
   * on the card instead of thanking the visitor.
   */
  const grantMeasurement = async (): Promise<boolean> => {
    // Global Privacy Control (or a refusal) wins over a click here.
    if (!token.current || !measurementPermitted()) return false;
    // Synchronous. A late Allow can mint a client id without waiting for gtag.js.
    attachVerifiedGoogleClient();
    const cookies = getMetaCookies();
    const payload = {
      data: {
        token: token.current,
        googleClientId: googleClientId(),
        ...(cookies.fbp ? { fbp: cookies.fbp } : {}),
        ...(cookies.fbc ? { fbc: cookies.fbc } : {}),
      },
    };
    let res = await grantConfirmationMeasurement(payload);
    for (let attempt = 1; attempt < 3 && res.status === "retry"; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
      res = await grantConfirmationMeasurement(payload);
    }
    if (res.status === "retry" || !measurementPermitted()) return false;
    // Late Allow: legacy EmailVerified plus CompleteRegistration from the
    // server's original verification time. This call does not stamp now.
    fireConversions({
      browserLead: res.browserLead,
      registration: res.registration,
    });
    return true;
  };

  /** Refused here: recorded on the signup so nothing is sent for it later. */
  const declineMeasurement = async (): Promise<boolean> => {
    if (!token.current) return false;
    let tokenRecorded = false;
    for (let attempt = 0; attempt < 3 && !tokenRecorded; attempt++) {
      try {
        tokenRecorded = (await withdrawConfirmationMeasurement({ data: { token: token.current } }))
          .recorded;
      } catch {
        // A dropped call is not a recorded refusal.
      }
      if (!tokenRecorded && attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
      }
    }
    // Done only once every signup this browser kept a handle for has the
    // refusal too — including this one through its refusal handle, which
    // still finds the row after a resend replaced the token's attempt id.
    // Otherwise the card stays on Try again.
    const extra = refusalHandle.current ? [refusalHandle.current] : [];
    const everywhere = await withdrawEverySignup(extra).catch(() => false);
    return everywhere && (tokenRecorded || extra.length > 0);
  };

  const confirm = async () => {
    if (!token.current) {
      setState("missing");
      return;
    }
    setState("confirming");
    try {
      // This browser's Meta cookies, only when it already allows measurement,
      // so the server's confirmation names the click that brought them here.
      // A hung country lookup must not keep the page on "confirming", where
      // Try again is hidden. Unknown country already fails measurement closed.
      await resolveGeoCountryWithin(CONFIRM_GEO_WAIT_MS);
      // Synchronous, and only after the fragment is gone. Does not wait for
      // the tag or the cookie, so confirmation is not held for analytics.
      if (measurementPermitted()) attachVerifiedGoogleClient();
      const cookies = measurementPermitted() ? getMetaCookies() : {};
      const refused = getMetaMeasurementConsent() === "denied";
      const result = await confirmVerification({
        data: {
          token: token.current,
          ...(refused ? { refused: true } : {}),
          googleClientId: googleClientId(),
          ...(cookies.fbp ? { fbp: cookies.fbp } : {}),
          ...(cookies.fbc ? { fbc: cookies.fbc } : {}),
        },
      });
      if (result.status === "verified" || result.status === "already_verified") {
        setFreshConfirmationAt(result.status === "verified" && !refused ? Date.now() : 0);
        setBuddyToken(result.statusToken ?? "");
        setRefCode(result.refCode ?? "");
        setAdConsentOn(result.adConsentOn);
        setPhoneAdded(result.phoneAdded === true);
        setShown179(result.earlyBirdVerified === true);
        setState("verified");
        if (result.completionHandle && !refused && measurementPermitted()) {
          void pollVerification({ data: { handle: result.completionHandle } })
            .then((receipt) => {
              if (receipt.status === "verified" && measurementPermitted()) fireConversions(receipt);
            })
            .catch(() => {});
        }
        if (result.refusalHandle) {
          refusalHandle.current = result.refusalHandle;
          rememberSignupHandle(result.refusalHandle);
        }
        if (refused) {
          // This browser refused earlier. The server recorded it on this
          // signup before anything else; make sure every other signup this
          // browser kept has it too. Anything unrecorded keeps Try again.
          const everywhere =
            result.refusalRecorded !== false &&
            (await withdrawEverySignup(result.refusalHandle ? [result.refusalHandle] : []).catch(
              () => false,
            ));
          if (!everywhere) {
            clearWithdrawalRecorded();
            setAskMeasurement(true);
          }
          return;
        }
        if ((result.browserLead || result.registration) && measurementPermitted()) {
          // Measurement was allowed for this lead and this browser allows it
          // too: the pixel leg, deduplicated against the server leg by id.
          fireConversions({ browserLead: result.browserLead, registration: result.registration });
        } else if (result.registration) {
          const registration = parseBrowserRetargetingEvent(result.registration);
          if (registration && trackRetargetingBrowser(registration).reason === "consent") {
            const retry = () => {
              window.removeEventListener(MEASUREMENT_CHOICE_EVENT, retry);
              if (measurementPermitted()) fireConversions({ registration: result.registration });
            };
            window.addEventListener(MEASUREMENT_CHOICE_EVENT, retry);
          }
        } else if (result.measurementAsk) {
          if (getMetaMeasurementConsent() === "granted" && measurementPermitted()) {
            // This browser already said yes (on the page, before or after the
            // submit): no need to ask again, only to record it for this lead.
            // A grant the server could not confirm leaves the retry on screen.
            void grantMeasurement()
              .then((recorded) => {
                if (!recorded) setAskMeasurement(true);
              })
              .catch(() => setAskMeasurement(true));
          } else if (measurementAskEligible() || withdrawalNeedsRetry()) {
            setAskMeasurement(true);
          }
        }
        return;
      }
      setState(result.status === "expired" ? "expired" : "invalid");
    } catch {
      setState("error");
    }
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const fragmentToken = tokenFromFragment(window.location.hash);
    // Strip the fragment before anything else. From here the raw token exists
    // only in this component's memory and travels only in the POST below.
    window.history.replaceState(null, "", window.location.pathname);
    if (!fragmentToken) {
      // No fragment is not a replaced or forged token. This page does not
      // know whether the link was copied, previewed, or opened incomplete.
      setState("missing");
      return;
    }
    token.current = fragmentToken;

    // Pressing the button in the email was the deliberate act, so no second
    // click is needed — but only once a person is actually looking at this
    // page. A prerender or a background tab waits instead.
    const confirmWhenPresent = () => {
      if (!isUserPresent()) return;
      document.removeEventListener("visibilitychange", confirmWhenPresent);
      document.removeEventListener("prerenderingchange", confirmWhenPresent);
      void confirm();
    };

    if (isUserPresent()) {
      void confirm();
    } else {
      setState("waiting");
      document.addEventListener("visibilitychange", confirmWhenPresent);
      document.addEventListener("prerenderingchange", confirmWhenPresent);
    }

    return () => {
      document.removeEventListener("visibilitychange", confirmWhenPresent);
      document.removeEventListener("prerenderingchange", confirmWhenPresent);
    };
  }, []);

  return (
    <main data-verify-state={state} className="wd-verify-page flex min-h-screen items-center justify-center bg-[color:var(--color-deep-2)] px-5 py-14">
      <div className="w-full max-w-xl lg:max-w-6xl">
        {state === "verified" && referralEnabled && freshConfirmationAt > 0 && buddyToken && refCode && (
          <BuddyJump locale={locale} code={refCode} confirmedAt={freshConfirmationAt} />
        )}
        <Link
          to={homePath(locale)}
          className="mb-5 inline-flex min-h-11 items-center text-body text-white/70 underline"
        >
          {copy.back}
        </Link>

        {(state === "reading" || state === "confirming") && (
          <Card>
            <h1 className="text-heading">{copy.confirmingTitle}</h1>
            <p className="mt-3 text-body leading-relaxed text-white/75">{copy.confirmingBody}</p>
          </Card>
        )}

        {state === "waiting" && (
          <Card>
            <h1 className="text-heading">{copy.waitingTitle}</h1>
            <p className="mt-3 text-body leading-relaxed text-white/75">{copy.waitingBody}</p>
            <button
              type="button"
              onClick={confirm}
              className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-white/30 px-5 py-3 text-body text-white"
            >
              {copy.confirmButton}
            </button>
          </Card>
        )}

        {state === "verified" && (
          <Card>
            <h1 className="text-heading">{copy.verifiedTitle}</h1>
            <p className="mt-3 text-body leading-relaxed text-white/75">{copy.verifiedBody}</p>
            {adConsentOn && (
              <p data-wd-ad-receipt="" className="mt-3 break-keep text-sm leading-relaxed text-white/75">
                {krAdConsentReceipt(adConsentOn)}
              </p>
            )}

            {/* Promotions come before the optional phone.
                The confirm action and conversion calls above stay in place.
                Most people confirm on the phone they signed up on, so the tab
                that was polling is often never seen again. */}
            <div className="wd-verify-promotions">
              {token.current && (
                <>
                  <VerifyStep locale={locale} choice="reservation">
                    <SignupReservationOffer
                      locale={locale}
                      verified
                      shown179={shown179}
                      credential={{ kind: "confirmation", value: token.current }}
                    />
                  </VerifyStep>
                </>
              )}
              {referralEnabled && (buddyToken || refCode) && (
                <VerifyStep locale={locale} choice="buddy">
                  {buddyToken ? (
                    <VerifiedBuddyCard locale={locale} token={buddyToken} refCode={refCode} />
                  ) : (
                    refCode && (
                      <div className="rounded-xl border border-white/15 bg-white/[0.06] p-4">
                        <div className="text-lead text-[color:var(--color-cyan-glow)]">
                          {copy.buddyTitle}
                        </div>
                        <p className="mt-1 text-body leading-relaxed text-white/70">
                          {copy.buddyBody}
                        </p>
                        <input
                          readOnly
                          value={shareUrl}
                          onFocus={(event) => event.currentTarget.select()}
                          className="mt-3 h-11 w-full rounded-lg bg-white/95 px-3 text-body text-[color:var(--color-deep-2)] outline-none"
                        />
                        <PriceGoal
                          locale={locale}
                          credited={null}
                          countState="unknown"
                          placement="verify_card"
                        />
                      </div>
                    )
                  )}
                </VerifyStep>
              )}
            </div>
            {token.current && (
              <>
                <VerifyStep locale={locale} choice="phone">
                  <PhoneOptInCard
                    credential={{ kind: "confirmation", value: token.current }}
                    complete={phoneAdded}
                    onSaved={() => setPhoneAdded(true)}
                  />
                </VerifyStep>
              </>
            )}

            {askMeasurement && (
              <MeasurementAsk
                tone="card"
                onAllow={grantMeasurement}
                onDecline={declineMeasurement}
              />
            )}

            <a
              href={homePath(locale)}
              className="mt-5 flex min-h-11 w-full items-center justify-center rounded-xl border border-white/25 px-5 py-3 text-center text-body text-white"
            >
              {copy.backHome}
            </a>
          </Card>
        )}

        {state === "expired" && (
          <Card role="alert">
            <h1 className="text-heading">{copy.expiredTitle}</h1>
            <p className="mt-3 text-body text-white/75">{copy.expiredBody}</p>
          </Card>
        )}

        {state === "missing" && (
          <Card role="alert">
            <h1 className="text-heading">{copy.missingTitle}</h1>
            <p className="mt-3 text-body text-white/75">{copy.missingBody}</p>
          </Card>
        )}

        {state === "invalid" && (
          <Card role="alert">
            <h1 className="text-heading">{copy.invalidTitle}</h1>
            <p className="mt-3 text-body text-white/75">{copy.invalidBody}</p>
          </Card>
        )}

        {state === "error" && (
          <Card role="alert">
            <h1 className="text-heading">{copy.errorTitle}</h1>
            <p className="mt-3 text-body text-white/75">{copy.errorBody}</p>
            <button
              type="button"
              onClick={confirm}
              className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-white/30 px-5 py-3 text-body text-white"
            >
              {copy.tryAgain}
            </button>
          </Card>
        )}

        <footer className="mt-8 text-center text-caption text-white/55">
          <nav className="flex justify-center gap-4">
            <Link to={privacyPath(locale)} className="underline">
              {copy.footerPrivacy}
            </Link>
            <Link to={termsPath(locale)} className="underline">
              {copy.footerTerms}
            </Link>
          </nav>
        </footer>
      </div>
    </main>
  );
}
