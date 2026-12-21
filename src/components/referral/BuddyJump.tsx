import { useEffect, useState } from "react";
import { MEASUREMENT_CHOICE_EVENT } from "../../lib/measurementChoice";
import { measurementAllowed } from "../../lib/consentRegion";
import { JUMP_END, buddyJumpLabel, revealInvite } from "./inviteJump";
import "./buddyJump.css";

function allowed() {
  try {
    return measurementAllowed();
  } catch {
    return false;
  }
}

/** Jump to the existing card. Sharing and copying still require a separate action. */
export function BuddyJump({
  locale,
  code,
  confirmedAt,
}: {
  locale: string;
  code: string;
  confirmedAt: number;
}) {
  const [label, setLabel] = useState<string | null>(null);
  useEffect(() => {
    const now = Date.now();
    const candidate = buddyJumpLabel(locale, code, confirmedAt, now);
    if (!candidate || !allowed()) {
      setLabel(null);
      return;
    }

    const hide = () => setLabel(null);
    const recheck = () => {
      if (!allowed() || Date.now() >= JUMP_END) hide();
    };
    setLabel(candidate);
    const timer = window.setTimeout(hide, JUMP_END - now);
    const events = [MEASUREMENT_CHOICE_EVENT, "storage", "pageshow", "focus"];
    for (const event of events) window.addEventListener(event, recheck);
    return () => {
      window.clearTimeout(timer);
      for (const event of events) window.removeEventListener(event, recheck);
    };
  }, [code, confirmedAt, locale]);

  if (!label) return null;
  return (
    <button
      type="button"
      className="wd-invite-skip"
      onClick={(event) => {
        if (allowed() && Date.now() < JUMP_END) revealInvite(event.currentTarget);
        else setLabel(null);
      }}
    >
      {label} <span aria-hidden="true">↓</span>
    </button>
  );
}
