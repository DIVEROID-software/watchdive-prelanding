import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { EXPERIMENT_CHANGED, getConversionExperiment } from "../../lib/conversionExperimentClient";
import { MEASUREMENT_CHOICE_EVENT } from "../../lib/measurementChoice";
import { FIT_FROM, FIT_UNTIL, koFitArm } from "../../lib/segments/koFitPilot";
import "./ko-fit-pilot.css";

const panel = "#segment-hero details.wd-segment-hero-compat";

function revealModels() {
  const details = document.querySelector<HTMLDetailsElement>(panel);
  if (!details) return;
  details.open = true;
  details.querySelector("summary")?.focus({ preventScroll: true });
  details.scrollIntoView({ block: "start" });
}

// The existing signup sheet opens after hydration. It can cover the hero on
// shorter phones. Mirror the same shortcut only in B and only while a form exists.
function FitEntryShortcut() {
  const [bar, setBar] = useState<HTMLElement | null>(null);
  const [reading, setReading] = useState(false);
  useEffect(() => {
    const details = document.querySelector<HTMLDetailsElement>(panel);
    if (!details) return;
    const mobile = window.matchMedia("(max-width: 767px)");
    const sync = () => {
      const sheet = mobile.matches ? document.querySelector<HTMLElement>(".wd-entry-panel") : null;
      const next = sheet?.querySelector(".wd-entry-form input[type=email]")
        ? sheet.querySelector<HTMLElement>(".wd-entry-topline")
        : null;
      setBar(next);
      setReading(mobile.matches && details.open);
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { childList: true, subtree: true });
    details.addEventListener("toggle", sync);
    mobile.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      details.removeEventListener("toggle", sync);
      mobile.removeEventListener("change", sync);
    };
  }, []);
  return (
    <>
      {bar &&
        createPortal(
          <button type="button" className="wd-ko-fit-entry" onClick={revealModels}>
            내 워치 확인
          </button>,
          bar,
        )}
      {/* Use the sheet's existing temporary pause. No dismissal, form reset or preference write. */}
      {reading && <span hidden data-wd-capture-block="" />}
    </>
  );
}

// Keep the approved baseline and the separate /launch route intact. Only
// append a shortcut, pointing to the same localized, native disclosure.
export function KoFitPilot() {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const now = Date.now();
    if (now < FIT_FROM || now >= FIT_UNTIL) return;
    const sync = () => {
      let next = null;
      try {
        if (
          Date.now() < FIT_UNTIL &&
          location.pathname === "/ko/scuba" &&
          koFitArm(getConversionExperiment(), Date.now()) === "B" &&
          document.querySelector(panel)
        ) {
          next = document.querySelector<HTMLElement>("#segment-hero .wd-segment-hero-copy");
        }
      } catch {
        // The baseline stays usable even if measurement is unavailable.
      }
      setHost(next);
    };
    sync();
    const end = window.setTimeout(() => setHost(null), FIT_UNTIL - now);
    window.addEventListener(EXPERIMENT_CHANGED, sync);
    window.addEventListener(MEASUREMENT_CHOICE_EVENT, sync);
    window.addEventListener("pageshow", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.clearTimeout(end);
      window.removeEventListener(EXPERIMENT_CHANGED, sync);
      window.removeEventListener(MEASUREMENT_CHOICE_EVENT, sync);
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  if (!host) return null;
  return (
    <>
      <FitEntryShortcut />
      {createPortal(
        <button className="wd-ko-fit-jump" type="button" onClick={revealModels}>
          내 워치 확인 <span aria-hidden="true">↓</span>
        </button>,
        host,
      )}
    </>
  );
}
