// The Italian scuba page has its own form. A submit made before its script runs
// must be held and sent once, like the other landing pages, never sent as a
// native GET that puts the address in the URL.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("the Italian form uses the shared early-submit hold before the form is parsed", () => {
  const page = read("src/routes/it.scuba.tsx");
  const hold = page.indexOf("__html: HOLD_EARLY_SUBMIT_JS");
  assert.ok(hold > 0 && hold < page.indexOf("<form "));
  assert.match(page, /<form ref=\{formRef\} data-wd-signup="" data-wd-ready=\{ready \? '' : undefined\}/);
  assert.ok(page.includes("form.hasAttribute('data-wd-queued')"));
  assert.equal(page.split("requestSubmit()").length - 1, 1);
  assert.ok(page.includes('className="wd-queued-note">{IT_FROZEN_LANDING_MESSAGES.form.queued}'));
});

test("the shared hold stops a submit until the form is ready, then leaves it alone", () => {
  const source = read("src/routes/index.tsx").match(/export const HOLD_EARLY_SUBMIT_JS = `([^`]+)`/)![1];
  let listener: (event: unknown) => void = () => {};
  new Function("document", source)({ addEventListener: (_: string, fn: typeof listener) => { listener = fn; } });
  const submit = (attributes: Set<string>) => {
    let prevented = false;
    listener({
      target: { hasAttribute: (n: string) => attributes.has(n), setAttribute: (n: string) => attributes.add(n) },
      preventDefault: () => { prevented = true; },
      stopImmediatePropagation: () => {},
    });
    return prevented;
  };
  const early = new Set(["data-wd-signup"]);
  assert.equal(submit(early), true);
  assert.ok(early.has("data-wd-queued"));
  const ready = new Set(["data-wd-signup", "data-wd-ready"]);
  assert.equal(submit(ready), false);
  assert.equal(ready.has("data-wd-queued"), false);
});
