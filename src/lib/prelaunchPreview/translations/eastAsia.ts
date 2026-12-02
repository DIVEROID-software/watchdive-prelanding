import * as korean from "./ko-forms.ts";
import * as japanese from "./ja-forms.ts";
import * as taiwanese from "./zh-TW-forms.ts";

export const eastAsianForms = { ko: korean, ja: japanese, "zh-TW": taiwanese };
export type EastAsianLocale = keyof typeof eastAsianForms;

export function isEastAsianLocale(value: string): value is EastAsianLocale {
  return Object.hasOwn(eastAsianForms, value);
}
