// Explicit email-marketing choice for a waitlist lead.
//
// The live column is the rich-text property `Email marketing consent`.
// An empty cell, or a database that predates the column, is a historic
// signup: marketing eligibility stays what it was. This module never
// backfills those rows.
//
// Preview signup always states a choice. Omission there is a refusal.
// The Korean signup form sends `true` only when both optional consent boxes
// are ticked, and otherwise omits the field: an unticked box is not a refusal,
// so the person stays on the launch notice list. Other signup routes omit the
// field and do not write this cell.
//
// Mail under the Korean advertising rules (`koreanAdConsentRequired` in
// resend.ts) needs a committed grant for the welcome and the referral
// announcement: there an empty cell does not authorize the send. Everywhere
// else an empty cell keeps its historic meaning. `adSendAllowed` is that rule.
//
// On a Korean attempt a grant belongs to the submit that carried it. A later
// Korean submit without the boxes, or a confirmation that does not carry the
// grant (a social signup), clears a pending grant instead of keeping it.
//
// A refusal is stored as a pending value on the unverified attempt, then
// promoted to a durable value only when that attempt is confirmed. An
// omitted resend keeps the pending cell. An anonymous submit does not
// replace a durable granted or declined cell. A verified owner can still
// opt out by confirming a new explicitly declined link. A verified owner
// whose cell is empty, or whose grant is still uncommitted, can opt in by
// confirming a new explicitly granted link. A stored decline is not lifted
// by that link: this flow has no resubscribe. Global unsubscribe, a
// suppressed row, and an unsubscribed launch or reservation marker still win.
//
// Marketing that reads this cell: welcome, launch mail, reservation
// invitation, reservation drip (same audience), Buddy Invite notices, and
// the referral announcement. A pending grant authorizes none of them.
// Transactional mail does not read this cell: verification, the
// verification reminder, a requested reservation return link, the paid
// reservation notice, and purchase acknowledgement.

export const FIELD_EMAIL_MARKETING_CONSENT = "Email marketing consent";

export const EMAIL_MARKETING_CONSENT_GRANTED = "WD-EMAIL-MARKETING-CONSENT-V1:granted";
export const EMAIL_MARKETING_CONSENT_DECLINED = "WD-EMAIL-MARKETING-CONSENT-V1:declined";
export const EMAIL_MARKETING_CONSENT_PENDING_GRANTED =
  "WD-EMAIL-MARKETING-CONSENT-V1:pending-granted";
export const EMAIL_MARKETING_CONSENT_PENDING_DECLINED =
  "WD-EMAIL-MARKETING-CONSENT-V1:pending-declined";

const WRITABLE = new Set<string>([
  "",
  EMAIL_MARKETING_CONSENT_GRANTED,
  EMAIL_MARKETING_CONSENT_DECLINED,
  EMAIL_MARKETING_CONSENT_PENDING_GRANTED,
  EMAIL_MARKETING_CONSENT_PENDING_DECLINED,
]);

export type EmailMarketingConsentKind =
  | "absent"
  | "granted"
  | "declined"
  | "pending-granted"
  | "pending-declined"
  | "unrecognised";

export function parseEmailMarketingConsent(
  cell: string | undefined | null,
): EmailMarketingConsentKind {
  const value = (cell ?? "").trim();
  if (!value) return "absent";
  if (value === EMAIL_MARKETING_CONSENT_GRANTED) return "granted";
  if (value === EMAIL_MARKETING_CONSENT_DECLINED) return "declined";
  if (value === EMAIL_MARKETING_CONSENT_PENDING_GRANTED) return "pending-granted";
  if (value === EMAIL_MARKETING_CONSENT_PENDING_DECLINED) return "pending-declined";
  return "unrecognised";
}

/** True when the cell is an explicit refusal or an unreadable value. */
export function explicitMarketingRefusal(cell: string | undefined | null): boolean {
  const kind = parseEmailMarketingConsent(cell);
  return kind === "declined" || kind === "pending-declined" || kind === "unrecognised";
}

/**
 * Whether a marketing send may include this row.
 * Absent (historic) and a committed grant are allowed. A pending grant is
 * not, including after social verification or an older link that did not
 * carry the grant. A refusal or an unreadable cell is not allowed.
 */
export function marketingSendAllowed(cell: string | undefined | null): boolean {
  const kind = parseEmailMarketingConsent(cell);
  return kind === "absent" || kind === "granted";
}

/**
 * Whether one advertising mail may go to this row. `consentRequired` is the
 * Korean rule: only a committed grant counts. Otherwise `marketingSendAllowed`.
 */
export function adSendAllowed(
  cell: string | undefined | null,
  consentRequired: boolean,
): boolean {
  return consentRequired
    ? parseEmailMarketingConsent(cell) === "granted"
    : marketingSendAllowed(cell);
}

/** True when the row has asked for marketing and the owner has not confirmed it. */
export function uncommittedMarketingGrant(cell: string | undefined | null): boolean {
  return parseEmailMarketingConsent(cell) === "pending-granted";
}

/**
 * The pending choice already stored for this attempt, for a later link that
 * must repeat it. Absent, durable, and unreadable cells contribute nothing,
 * so a legacy resend cannot invent a choice.
 */
export function attemptEmailMarketingConsent(
  cell: string | undefined | null,
): boolean | undefined {
  const kind = parseEmailMarketingConsent(cell);
  if (kind === "pending-granted") return true;
  if (kind === "pending-declined") return false;
  return undefined;
}

/** The preference write did not land. Confirmation must not be acknowledged. */
export class EmailMarketingConsentUnstored extends Error {
  constructor() {
    super("email_marketing_consent_unstored");
    this.name = "EmailMarketingConsentUnstored";
  }
}

export function pendingEmailMarketingConsent(choice: boolean): string {
  return choice ? EMAIL_MARKETING_CONSENT_PENDING_GRANTED : EMAIL_MARKETING_CONSENT_PENDING_DECLINED;
}

export function durableEmailMarketingConsent(choice: boolean): string {
  return choice ? EMAIL_MARKETING_CONSENT_GRANTED : EMAIL_MARKETING_CONSENT_DECLINED;
}

/** The durable value for a pending cell, or nothing when the cell is not pending. */
export function promotedEmailMarketingConsent(cell: string | undefined | null): string | undefined {
  const kind = parseEmailMarketingConsent(cell);
  if (kind === "pending-granted") return EMAIL_MARKETING_CONSENT_GRANTED;
  if (kind === "pending-declined") return EMAIL_MARKETING_CONSENT_DECLINED;
  return undefined;
}

export function isEmailMarketingConsentWrite(value: string): boolean {
  return WRITABLE.has(value);
}
