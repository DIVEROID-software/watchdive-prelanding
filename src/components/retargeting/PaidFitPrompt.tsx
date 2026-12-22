import { useEffect, useRef, useState, type ReactNode } from "react";
import { measurementAllowed, readGeoCountry } from "../../lib/consentRegion";
import { EXPERIMENT_CHANGED, getConversionExperiment } from "../../lib/conversionExperimentClient";
import { MEASUREMENT_CHOICE_EVENT } from "../../lib/measurementChoice";
import { PAID_FIT, paidFitArm, type PaidFitFlight } from "../../lib/segments/paidFit";
import "./paid-fit-prompt.css";

type Intro = { id: string; children: ReactNode };
type Target = { photo: string; details: HTMLDetailsElement; summary: HTMLElement };

// The baseline path does not subscribe, read attribution or touch the form.
export function PaidFitPrompt({ locale, ...props }: Intro & { locale: string }) {
  if (!PAID_FIT || locale !== "ko") return props.children;
  return <ScopedIntro {...props} flight={PAID_FIT} />;
}

function resolveTarget(flight: PaidFitFlight, mobile: boolean): Target | null {
  try {
    const now = Date.now();
    if (
      !mobile ||
      now < flight.starts ||
      now >= flight.ends ||
      !measurementAllowed() ||
      readGeoCountry() !== "KR" ||
      location.pathname !== "/ko/scuba" ||
      location.hash
    )
      return null;
    const arm = paidFitArm(flight, getConversionExperiment(), {
      pathname: location.pathname,
      search: location.search,
      hash: location.hash,
      now,
      country: readGeoCountry(),
      measurement: measurementAllowed(),
      mobile,
    });
    if (arm !== "B" || !document.querySelector(".wd-entry-form input[type=email]")) return null;
    const details = document.querySelector<HTMLDetailsElement>(
      "#segment-hero details.wd-segment-hero-compat",
    );
    const summary = details?.querySelector("summary");
    const image = document.querySelector<HTMLImageElement>(
      "#segment-hero .wd-segment-hero-media img",
    );
    const photo = image?.currentSrc || image?.src;
    if (!details || !summary || !photo || new URL(photo, location.href).origin !== location.origin)
      return null;
    return { details, summary, photo };
  } catch {
    return null;
  }
}

function ScopedIntro({ flight, id, children }: Intro & { flight: PaidFitFlight }) {
  const [target, setTarget] = useState<Target | null>(null);
  useEffect(() => {
    // No listener or experiment initialization on unrelated visits. The full
    // session, time, URL and measurement checks run again before each display.
    const now = Date.now();
    const remaining = flight.ends - now;
    if (
      now < flight.starts ||
      !(remaining > 0 && remaining <= 2147483647) ||
      location.pathname !== "/ko/scuba" ||
      typeof window.matchMedia !== "function"
    )
      return;
    const query = new URLSearchParams(location.search);
    if (
      query.get("utm_campaign") !== flight.campaignId ||
      query.get("utm_term") !== flight.adsetId ||
      query.get("utm_content") !== flight.adId
    )
      return;
    const mobile = window.matchMedia("(max-width: 767px)");
    if (
      typeof mobile.addEventListener !== "function" ||
      typeof mobile.removeEventListener !== "function"
    )
      return;
    const sync = () => setTarget(resolveTarget(flight, mobile.matches));
    const events = [
      EXPERIMENT_CHANGED,
      MEASUREMENT_CHOICE_EVENT,
      "pageshow",
      "storage",
      "popstate",
      "hashchange",
    ];
    const end = window.setTimeout(() => setTarget(null), remaining);
    events.forEach((event) => window.addEventListener(event, sync));
    document.addEventListener("visibilitychange", sync);
    mobile.addEventListener("change", sync);
    sync();
    return () => {
      window.clearTimeout(end);
      events.forEach((event) => window.removeEventListener(event, sync));
      document.removeEventListener("visibilitychange", sync);
      mobile.removeEventListener("change", sync);
    };
  }, [flight]);
  return target ? <FitIntro target={target} id={id} /> : children;
}

// The existing sheet parks on the hidden marker. Its input, validation state,
// dismissal, consent and post-submit status remain owned by the original form.
function FitIntro({ target: { photo, details, summary }, id }: { target: Target; id: string }) {
  const [reading, setReading] = useState(false);
  const action = useRef<HTMLButtonElement>(null);
  const origin = useRef(0);

  useEffect(() => {
    if (!reading) return;
    let frame = 0;
    const finish = () => {
      if (details.open) return;
      setReading(false);
      if (
        document.hidden ||
        location.hash ||
        (document.activeElement !== summary && document.activeElement !== document.body)
      )
        return;
      window.scrollTo({ top: origin.current, behavior: "instant" });
      // The safety observer resumes the sheet on the next animation frame.
      const button = action.current;
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (
            button?.isConnected &&
            !button.closest("[hidden]") &&
            !document.hidden &&
            !location.hash &&
            (document.activeElement === summary || document.activeElement === document.body)
          ) {
            button.focus({ preventScroll: true });
          }
        }),
      );
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        details.contains(document.activeElement) &&
        !document.querySelector('dialog[open],[aria-modal="true"]')
      ) {
        event.preventDefault();
        details.open = false;
      }
    };
    details.addEventListener("toggle", finish);
    details.addEventListener("keydown", closeOnEscape);
    frame = requestAnimationFrame(finish);
    return () => {
      cancelAnimationFrame(frame);
      details.removeEventListener("toggle", finish);
      details.removeEventListener("keydown", closeOnEscape);
    };
  }, [reading, details, summary]);

  function reveal() {
    if (!details.isConnected || !summary.isConnected) return;
    origin.current = window.scrollY;
    setReading(true);
    details.open = true;
    summary.focus({ preventScroll: true });
    details.scrollIntoView({ block: "start", behavior: "instant" });
  }

  return (
    <>
      <section className="wd-paid-fit" id="wd-paid-fit">
        <img src={photo} alt="수중에서 손목에 착용한 WatchDive" width="104" height="78" />
        <div>
          <h2 id={id + "-title"}>내 워치도 쓸 수 있나요?</h2>
          <button className="wd-paid-fit-models" type="button" ref={action} onClick={reveal}>
            호환 기종 보기<span aria-hidden="true"> →</span>
          </button>
        </div>
      </section>
      <p id={id + "-body"} className="wd-entry-body">
        센서 하우징이 측정한 수심과 수온을 워치 앱에서 확인해요. 워치는 별도예요.
      </p>
      <p className="wd-entry-free">무료 출시 알림 · 결제 없이 신청</p>
      {reading && <span hidden data-wd-capture-block="" />}
    </>
  );
}
