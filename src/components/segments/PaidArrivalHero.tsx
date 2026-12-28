import { useEffect, useRef, useState } from "react";
import { EmailForm } from "@/routes/index";
import { COMPATIBILITY_MODELS, findCompatibilityModel } from "@/lib/compatibility/catalog";
import { measurementAllowed, readGeoCountry } from "@/lib/consentRegion";
import {
  EXPERIMENT_CHANGED,
  getConversionExperiment,
  markPaidArrivalArm,
} from "@/lib/conversionExperimentClient";
import { conversionCopy } from "@/lib/conversionCopy";
import { earlyBirdRace } from "@/lib/earlyBirdRace";
import { segmentCopy } from "@/lib/segments/copy";
import { MEASUREMENT_CHOICE_EVENT } from "@/lib/measurementChoice";
import { privacyPath, type Locale } from "@/lib/i18n/locale";
import {
  PAID_ARRIVAL,
  PAID_ARRIVAL_ATTRIBUTE,
  paidArrivalArm,
  paidArrivalBootstrap,
  paidArrivalFor,
  reserveNotice,
  type PaidArrivalApproval,
  type PaidArrivalLocale,
  type PaidArrivalSegment,
} from "@/lib/segments/paidArrival";
import { INSHEET_FIT_COPY } from "../retargeting/insheet-fit-copy";
import { RETARGETING_COPY } from "../retargeting/copy";
import { ENTRY_COPY } from "../retargeting/entry-copy";
import { PAID_ARRIVAL_COPY, VERIFIED_OFFER_COPY } from "./paid-arrival-copy";
import scubaSmall from "@/assets/live/segment-heroes/scuba-640.webp";
import scuba from "@/assets/live/segment-heroes/scuba-1280.webp";
import freeSmall from "@/assets/live/segment-heroes/freediving-640.webp";
import free from "@/assets/live/segment-heroes/freediving-1280.webp";
import "./paid-arrival.css";

/**
 * First screen for an approved ad click: title, one sentence, product photo,
 * one email field and its button. Renders nothing while PAID_ARRIVAL is empty.
 * When configured, the block is in the HTML for every visitor of that locale
 * (the CDN stores one body per URL) and stays `display:none` unless the visit
 * passes the approval check.
 */
export function PaidArrivalHero({
  locale,
  segment,
  cta,
}: {
  locale: Locale;
  segment: string;
  cta: string;
}) {
  const approvals = paidArrivalFor(PAID_ARRIVAL, locale, segment);
  if (approvals.length === 0) return null;
  return (
    <Scoped
      approvals={approvals}
      locale={locale as PaidArrivalLocale}
      segment={segment as PaidArrivalSegment}
      cta={cta}
    />
  );
}

function resolve(approvals: readonly PaidArrivalApproval[]) {
  try {
    return paidArrivalArm(approvals, getConversionExperiment(), {
      now: Date.now(),
      pathname: location.pathname,
      search: location.search,
      hash: location.hash,
      country: readGeoCountry(),
      measurement: measurementAllowed(),
      mobile: window.matchMedia("(max-width: 767px)").matches,
    });
  } catch {
    return null;
  }
}

function Scoped({
  approvals,
  locale,
  segment,
  cta,
}: {
  approvals: readonly PaidArrivalApproval[];
  locale: PaidArrivalLocale;
  segment: PaidArrivalSegment;
  cta: string;
}) {
  const [shown, setShown] = useState<PaidArrivalApproval | null>(null);
  // The automatic signup sheet waits until the visitor has scrolled past the
  // second inline form. It uses the sheet's existing pause marker.
  const [holdSheet, setHoldSheet] = useState(true);
  const [choice, setChoice] = useState("");

  useEffect(() => {
    const root = document.documentElement;
    const mobile = window.matchMedia("(max-width: 767px)");
    let latched: PaidArrivalApproval | null = null;
    const sync = () => {
      // Once shown, a typed address must not vanish because the hash changed.
      const match = resolve(approvals);
      if (match) markPaidArrivalArm(match.arm);
      const next = match?.arm === "B" ? match.approval : null;
      if (next) latched = next;
      else if (latched && (!mobile.matches || !measurementAllowed() || Date.now() >= latched.ends))
        latched = null;
      if (latched) root.setAttribute(PAID_ARRIVAL_ATTRIBUTE, "on");
      else root.removeAttribute(PAID_ARRIVAL_ATTRIBUTE);
      setShown(latched);
    };
    const events = [EXPERIMENT_CHANGED, MEASUREMENT_CHOICE_EVENT, "pageshow"];
    events.forEach((event) => window.addEventListener(event, sync));
    document.addEventListener("visibilitychange", sync);
    mobile.addEventListener("change", sync);
    sync();
    return () => {
      events.forEach((event) => window.removeEventListener(event, sync));
      document.removeEventListener("visibilitychange", sync);
      mobile.removeEventListener("change", sync);
      root.removeAttribute(PAID_ARRIVAL_ATTRIBUTE);
    };
  }, [approvals]);

  useEffect(() => {
    if (!shown) return;
    const check = () => {
      const middle = document.getElementById("signup-middle");
      if (middle && middle.getBoundingClientRect().bottom < 0) setHoldSheet(false);
    };
    window.addEventListener("scroll", check, { passive: true });
    check();
    return () => window.removeEventListener("scroll", check);
  }, [shown]);

  const copy = PAID_ARRIVAL_COPY[locale][segment];
  const [photoSmall, photo] = segment === "freediving" ? [freeSmall, free] : [scubaSmall, scuba];
  const fit = INSHEET_FIT_COPY[locale];
  const catalog = RETARGETING_COPY[locale];
  // Server HTML and the pre-paint state use the first approval's opening line.
  const { opening, offer } = shown ?? approvals[0];
  const result = findCompatibilityModel(choice)?.result;
  const verdict =
    result === "listed-housing"
      ? catalog.listed
      : result === "planned-app-only"
        ? catalog.planned
        : result
          ? catalog.unconfirmed
          : null;
  const title = opening === "page" ? segmentCopy(locale, segment).title : copy.title[opening];
  const line = copy.line[opening === "page" ? "question" : opening];
  const verified = offer === "earlyBirdVerified" ? VERIFIED_OFFER_COPY : null;
  const list = useRef<HTMLButtonElement>(null);

  function openList() {
    const details = document.querySelector<HTMLDetailsElement>(
      "#segment-hero details.wd-segment-hero-compat",
    );
    if (!details) return;
    details.open = true;
    details.querySelector("summary")?.focus({ preventScroll: true });
    details.scrollIntoView({ block: "start" });
  }

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: paidArrivalBootstrap(approvals) }} />
      <section
        className="wd-paid-arrival"
        data-segment-signup=""
        data-wd-segment={segment}
        data-wd-offer={offer}
        data-wd-placement="arrival"
        aria-labelledby="paid-arrival-title"
      >
        <h2 id="paid-arrival-title">
          {title.split("\n").map((line, i) => (
            <span key={line} className={i ? "wd-segment-title-accent" : ""}>
              {line}
            </span>
          ))}
        </h2>
        <p className="wd-paid-arrival-line">{line}</p>
        <img
          className="wd-paid-arrival-photo"
          src={photoSmall}
          srcSet={`${photoSmall} 640w, ${photo} 1280w`}
          sizes="100vw"
          width="1280"
          height="960"
          alt={copy.photoAlt}
        />
        {/* The approved first-screen race line and the closing sentence of the page's terms. */}
        {offer && (
          <div className="wd-paid-arrival-offer">
            <p>
              {earlyBirdRace(locale, "$149")
                .split(/(\$149)/)
                .map((part, i) => (part === "$149" ? <strong key={i}>{part}</strong> : part))}
            </p>
            {verified && (
              <p className="wd-paid-arrival-verified">
                {verified.line[0]}
                <strong>{verified.line[1]}</strong>
                {verified.line[2]}
              </p>
            )}
            <small>{verified?.reserve ?? reserveNotice(conversionCopy[locale].terms)}</small>
          </div>
        )}
        <div className="wd-segment-form">
          <EmailForm
            id="hero"
            domId="paid-arrival"
            presentation={{
              cta,
              note: verified?.note ?? copy.note,
              pendingNote: verified?.pending,
              socialAfterEmail: true,
              // The signup sheet this screen postpones carries the same link.
              afterSubmit: (
                <a className="wd-paid-arrival-privacy" href={privacyPath(locale)}>
                  {ENTRY_COPY[locale].privacy}
                </a>
              ),
            }}
          />
        </div>
        {verified && (
          <details className="wd-paid-arrival-terms">
            <summary>{verified.termsTitle}</summary>
            <p>{verified.terms}</p>
          </details>
        )}
        {/* Optional and outside the form. The chosen model is never stored or sent. */}
        <div className="wd-paid-arrival-fit">
          <select
            aria-label={fit.label}
            aria-describedby="paid-arrival-verdict"
            value={choice}
            autoComplete="off"
            onChange={(event) => setChoice(event.currentTarget.value)}
          >
            <option value="">{fit.choose}</option>
            {COMPATIBILITY_MODELS.map((model) => (
              <option key={model.id} value={model.id}>
                {model.id === "not-listed"
                  ? catalog.other
                  : model.id === "apple-watch-non-ultra"
                    ? catalog.otherApple
                    : model.name}
              </option>
            ))}
          </select>
          <p id="paid-arrival-verdict" role="status" aria-atomic="true">
            {verdict ?? fit.body}
          </p>
          <button className="wd-paid-arrival-list" type="button" ref={list} onClick={openList}>
            {fit.list}
            <span aria-hidden="true"> ↓</span>
          </button>
        </div>
      </section>
      {shown && holdSheet && <span hidden data-wd-capture-block="" />}
    </>
  );
}
