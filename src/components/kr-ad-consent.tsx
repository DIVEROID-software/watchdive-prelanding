import { KR_AD_CONSENT_COPY } from "@/lib/krAdConsentCopy";
import "./kr-ad-consent.css";

export type KrAdConsentChoice = { receive: boolean; privacy: boolean };

export const NO_KR_AD_CONSENT: KrAdConsentChoice = { receive: false, privacy: false };

/** What was ticked in the server-rendered boxes before the script took over. */
export function readKrAdConsent(form: HTMLElement): KrAdConsentChoice {
  const ticked = (name: string) =>
    form.querySelector<HTMLInputElement>(`input[name="${name}"]`)?.checked === true;
  const receive = ticked("wd_ad_receive");
  return { receive, privacy: receive && ticked("wd_ad_privacy") };
}

/**
 * Two optional consents under the signup button, both empty at first. The
 * second one follows the first in the DOM and is shown by CSS alone, so the
 * pair also works before hydration.
 */
export function KrAdConsent({
  idPrefix,
  value,
  onChange,
  disabled,
}: {
  idPrefix: string;
  value: KrAdConsentChoice;
  onChange: (next: KrAdConsentChoice) => void;
  disabled?: boolean;
}) {
  const box = (key: keyof KrAdConsentChoice, checked: (on: boolean) => KrAdConsentChoice) => {
    const id = `${idPrefix}-ad-${key}`;
    const copy = KR_AD_CONSENT_COPY[key];
    return (
      <>
        <input
          id={id}
          type="checkbox"
          name={`wd_ad_${key}`}
          autoComplete="off"
          checked={value[key]}
          disabled={disabled}
          aria-labelledby={`${id}-title`}
          aria-describedby={`${id}-body`}
          onChange={(event) => onChange(checked(event.currentTarget.checked))}
        />
        <label htmlFor={id}>
          <span id={`${id}-title`}>{copy.title}</span>
          <small id={`${id}-body`}>
            {copy.body.map((part, index) =>
              index % 2 ? <strong key={part}>{part}</strong> : part,
            )}
          </small>
        </label>
      </>
    );
  };
  return (
    <div className="wd-ad-consent" lang="ko">
      {box("receive", (on) => ({ receive: on, privacy: on && value.privacy }))}
      <div className="wd-ad-consent-more">
        {box("privacy", (on) => ({ ...value, privacy: on }))}
      </div>
    </div>
  );
}
