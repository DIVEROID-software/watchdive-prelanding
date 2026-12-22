import { useEffect, useRef, useState, type ReactNode } from "react";
import { getAttribution, hasCampaignSignal } from "../../lib/attribution";
import { COMPATIBILITY_MODELS, findCompatibilityModel } from "../../lib/compatibility/catalog";
import { measurementAllowed, readGeoCountry } from "../../lib/consentRegion";
import {
  EXPERIMENT_CHANGED,
  getConversionExperiment,
  markInsheetFitArm,
} from "../../lib/conversionExperimentClient";
import { MEASUREMENT_CHOICE_EVENT } from "../../lib/measurementChoice";
import {
  INSHEET_FIT,
  insheetFitArm,
  isInsheetFitLocale,
  type InsheetFitFlight,
  type InsheetFitLocale,
} from "../../lib/segments/insheetFit";
import { INSHEET_FIT_COPY } from "./insheet-fit-copy";
import { RETARGETING_COPY } from "./copy";
import "./paid-fit-prompt.css";
import "./insheet-fit-prompt.css";

type Intro = { id: string; children: ReactNode };

// With no flight this renders the normal introduction and subscribes to nothing.
export function InsheetFitPrompt({ locale, ...props }: Intro & { locale: string }) {
  if (!INSHEET_FIT || !isInsheetFitLocale(locale)) return props.children;
  return <ScopedIntro {...props} locale={locale} flight={INSHEET_FIT} />;
}

function resolveArm(flight: InsheetFitFlight): "A" | "B" | null {
  try {
    const attribution = getAttribution();
    return insheetFitArm(flight, getConversionExperiment(), {
      now: Date.now(),
      pathname: location.pathname,
      search: location.search,
      hash: location.hash,
      referrer: document.referrer,
      userAgent: navigator.userAgent,
      country: readGeoCountry(),
      measurement: measurementAllowed(),
      mobile: window.matchMedia("(max-width: 767px)").matches,
      campaignRemembered: hasCampaignSignal(attribution) || Boolean(attribution.fbclid),
    });
  } catch {
    return null;
  }
}

function ScopedIntro({
  flight,
  locale,
  id,
  children,
}: Intro & { flight: InsheetFitFlight; locale: InsheetFitLocale }) {
  const [arm, setArm] = useState<"A" | "B" | null>(null);
  useEffect(() => {
    const sync = () => {
      // Both arms are stamped at the same point: a sheet that holds the email form.
      const next = document.querySelector(".wd-entry-form input[type=email]")
        ? resolveArm(flight)
        : null;
      if (next) markInsheetFitArm(next);
      setArm(next);
    };
    const events = [EXPERIMENT_CHANGED, MEASUREMENT_CHOICE_EVENT, "pageshow", "popstate"];
    events.forEach((event) => window.addEventListener(event, sync));
    sync();
    const remaining = flight.ends - Date.now();
    const end =
      remaining > 0 && remaining <= 2147483647
        ? window.setTimeout(() => setArm(null), remaining)
        : undefined;
    return () => {
      window.clearTimeout(end);
      events.forEach((event) => window.removeEventListener(event, sync));
    };
  }, [flight]);
  return arm === "B" ? <FitIntro locale={locale} id={id} /> : children;
}

// The email form, its validation, consent and status stay with the original form.
function FitIntro({ locale, id }: { locale: InsheetFitLocale; id: string }) {
  // Local, optional, outside the form. The model is never tracked or submitted.
  const [choice, setChoice] = useState("");
  const [reading, setReading] = useState(false);
  const action = useRef<HTMLButtonElement>(null);
  const origin = useRef(0);
  const text = INSHEET_FIT_COPY[locale];
  const catalog = RETARGETING_COPY[locale];
  const result = findCompatibilityModel(choice)?.result;
  const verdict =
    result === "listed-housing"
      ? catalog.listed
      : result === "planned-app-only"
        ? catalog.planned
        : result
          ? catalog.unconfirmed
          : null;

  useEffect(() => {
    if (!reading) return;
    const details = document.querySelector<HTMLDetailsElement>(
      "#segment-hero details.wd-segment-hero-compat",
    );
    if (!details) return setReading(false);
    const close = () => {
      if (details.open) return;
      setReading(false);
      window.scrollTo({ top: origin.current, behavior: "instant" });
      // The sheet resumes on the next frame; then focus returns to the button.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => action.current?.focus({ preventScroll: true })),
      );
    };
    details.addEventListener("toggle", close);
    // The sheet parks first (data-wd-capture-block), then the list is shown.
    details.open = true;
    details.querySelector("summary")?.focus({ preventScroll: true });
    details.scrollIntoView({ block: "start", behavior: "instant" });
    return () => details.removeEventListener("toggle", close);
  }, [reading]);

  return (
    <>
      <section className="wd-insheet-fit">
        <h2 id={id + "-title"}>{text.title}</h2>
        <select
          className="wd-insheet-fit-select"
          aria-label={text.label}
          aria-describedby={id + "-body"}
          value={choice}
          autoComplete="off"
          onChange={(event) => setChoice(event.currentTarget.value)}
        >
          <option value="">{text.choose}</option>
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
      </section>
      <p id={id + "-body"} className="wd-entry-body" role="status" aria-atomic="true">
        {verdict ?? text.body}
      </p>
      <p className="wd-entry-free">
        <span>{text.free}</span>
        <button
          className="wd-insheet-fit-list wd-paid-fit-models"
          type="button"
          ref={action}
          onClick={() => {
            origin.current = window.scrollY;
            setReading(true);
          }}
        >
          {text.list}
        </button>
      </p>
      {reading && <span hidden data-wd-capture-block="" />}
    </>
  );
}
