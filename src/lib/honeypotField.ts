// The hidden signup field that people never see and form-filling bots complete.
//
// A browser's own autofill can fill it too. Browsers mark such a field with
// `:autofill`, which a script that sets `value` or types into the field does
// not get. An autofilled field therefore counts as empty, and the server only
// sees a value a bot (or an extension without the mark) put there.

/** Neither a contact token nor a word autofill heuristics look for. */
export const HONEYPOT_FIELD_NAME = "wd_hp";

type TrapInput = Pick<HTMLInputElement, "matches">;

/** Each selector alone: an unknown pseudo-class makes the whole list throw. */
export function browserAutofilled(input: TrapInput): boolean {
  return [":autofill", ":-webkit-autofill"].some((selector) => {
    try {
      return input.matches(selector);
    } catch {
      return false;
    }
  });
}

/** The value to send: empty when nothing, or only the browser, filled it. */
export function honeypotValue(
  form: { querySelector(selector: string): unknown } | null,
  value: string,
): string {
  if (!value.trim()) return "";
  const input = form?.querySelector(`[name="${HONEYPOT_FIELD_NAME}"]`) as TrapInput | null | undefined;
  return input && browserAutofilled(input) ? "" : value;
}
