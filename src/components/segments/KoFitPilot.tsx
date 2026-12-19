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
  return (
    host &&
    createPortal(
      <button className="wd-ko-fit-jump" type="button" onClick={revealModels}>
        내 워치 확인 <span aria-hidden="true">↓</span>
      </button>,
      host,
    )
  );
}
