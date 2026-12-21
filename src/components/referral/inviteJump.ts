// 05:00 KST, Dec 22 through Dec 29. No new identifiers, storage or events.
export const JUMP_START = Date.parse("2026-12-21T20:00:00Z");
export const JUMP_END = Date.parse("2026-12-28T20:00:00Z");

const labels = {
  "zh-TW": "查看邀請方式",
  ko: "초대 방법 보기",
  en: "How to invite",
} as const;

// Use one half of the letter suffixes and one half of the digit suffixes
// of the existing random public invite code, independent of any email.
export function buddyJumpLabel(locale: string, code: string, confirmedAt: number, now: number) {
  if (
    !(confirmedAt >= JUMP_START && confirmedAt <= now && now < JUMP_END) ||
    !/^[a-z0-9]{7}[bdfhjlnprtvxz13579]$/.test(code) ||
    !Object.prototype.hasOwnProperty.call(labels, locale)
  )
    return null;
  return labels[locale as keyof typeof labels];
}

export function revealInvite(button: HTMLButtonElement) {
  const scope = button.closest('.wd-verify-page[data-verify-state="verified"]');
  const section = scope?.querySelector('[data-verify-choice="buddy"]');
  const heading = section?.querySelector<HTMLElement>(".wd-verify-step-heading h2");
  const share = section?.querySelector<HTMLButtonElement>(
    '.wd-buddy-verified [data-analytics-hook="referral_share"][data-share-placement="verify_card"]',
  );
  if (!section || !heading || !share || share.disabled) return;
  if (!heading.hasAttribute("tabindex")) {
    heading.tabIndex = -1;
    heading.addEventListener("blur", () => heading.removeAttribute("tabindex"), { once: true });
  }
  section.scrollIntoView({ block: "start", behavior: "instant" });
  heading.focus({ preventScroll: true });
}
