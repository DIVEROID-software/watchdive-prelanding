// Provider id for one scheduled welcome.
//
// `Welcome email` remains the date Resend was asked to wait until. This cell
// is the id of that one message, so a later decline can cancel it. Empty means
// the row predates the column or the id was never stored. Those rows are not
// listed and not cancelled in bulk. A copied or duplicate row is not cancelled
// from here either: the id may belong to the source message.
//
// Values:
//   WD-WELCOME-SCHEDULE-V1:scheduled:<id>   accepted, not yet cancelled
//   WD-WELCOME-SCHEDULE-V1:uncertain:<id>   cancel failed in a retryable way
//   WD-WELCOME-SCHEDULE-V1:cancelled:<id>   provider accepted the cancel
//   WD-WELCOME-SCHEDULE-V1:settled:<id>     no longer scheduled (sent or already cancelled)
//   WD-WELCOME-SCHEDULE-V1:untracked        a date exists and no owned id does

export const WELCOME_SCHEDULE_PREFIX = "WD-WELCOME-SCHEDULE-V1";
export const WELCOME_SCHEDULE_UNTRACKED = `${WELCOME_SCHEDULE_PREFIX}:untracked`;

const PROVIDER_ID = /^[A-Za-z0-9][A-Za-z0-9._~-]{0,255}$/;

export type WelcomeScheduleKind =
  | "absent"
  | "scheduled"
  | "uncertain"
  | "cancelled"
  | "settled"
  | "untracked"
  | "unrecognised";

export type WelcomeSchedule = {
  kind: WelcomeScheduleKind;
  id?: string;
};

export function isWelcomeProviderId(value: string): boolean {
  return PROVIDER_ID.test(value);
}

export function welcomeScheduleCell(
  kind: "scheduled" | "uncertain" | "cancelled" | "settled",
  id: string,
): string {
  if (!isWelcomeProviderId(id)) throw new Error("invalid welcome provider id");
  return `${WELCOME_SCHEDULE_PREFIX}:${kind}:${id}`;
}

export function parseWelcomeSchedule(cell: string | undefined | null): WelcomeSchedule {
  const value = (cell ?? "").trim();
  if (!value) return { kind: "absent" };
  const prefix = `${WELCOME_SCHEDULE_PREFIX}:`;
  if (!value.startsWith(prefix)) return { kind: "unrecognised" };
  const rest = value.slice(prefix.length);
  if (rest === "untracked") return { kind: "untracked" };
  const split = rest.indexOf(":");
  if (split <= 0) return { kind: "unrecognised" };
  const kind = rest.slice(0, split);
  const id = rest.slice(split + 1);
  if (
    (kind !== "scheduled" && kind !== "uncertain" && kind !== "cancelled" && kind !== "settled") ||
    !isWelcomeProviderId(id)
  ) {
    return { kind: "unrecognised" };
  }
  return { kind, id };
}

/** A cancel outcome that must not be replaced by a later retry. */
export function welcomeScheduleTerminal(kind: WelcomeScheduleKind): boolean {
  return kind === "cancelled" || kind === "settled" || kind === "untracked";
}

/** The date was stored and the provider id was not. Confirmation already happened. */
export class WelcomeScheduleUnstored extends Error {
  constructor() {
    super("welcome_schedule_unstored");
    this.name = "WelcomeScheduleUnstored";
  }
}
