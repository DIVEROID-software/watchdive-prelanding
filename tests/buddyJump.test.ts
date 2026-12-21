import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buddyJumpLabel, JUMP_START, JUMP_END } from "../src/components/referral/inviteJump.ts";

const label = (code: string, at = JUMP_START, now = at) => buddyJumpLabel("en", code, at, now);

test("only fresh verifications inside the seven day experiment can display the shortcut", () => {
  assert.equal(new Date(JUMP_START).toISOString(), "2026-12-21T20:00:00.000Z");
  assert.equal(JUMP_END - JUMP_START, 7 * 86400_000);
  assert.equal(label("example1"), "How to invite");
  assert.equal(label("example1", JUMP_END - 1), "How to invite");
  assert.equal(label("example1", JUMP_START - 1, JUMP_START), null);
  assert.equal(label("example1", JUMP_START, JUMP_END), null);
  assert.equal(label("example1", JUMP_END), null);
  assert.equal(label("example1", JUMP_START + 1, JUMP_START), null);
  assert.equal(label("example1", NaN), null);
  assert.equal(label("example1", 0, JUMP_START), null);
});

test("split public invite codes evenly within letters and digits", () => {
  for (const alphabet of ["abcdefghijklmnopqrstuvwxyz", "0123456789"]) {
    const groups = [...alphabet].map((c) => label("example" + c));
    assert.equal(groups.filter(Boolean).length, alphabet.length / 2);
    assert.deepEqual(
      groups.map(Boolean),
      [...alphabet].map((_, i) => i % 2 === 1),
    );
  }
  for (const s of [
    "",
    "x",
    "EXAMPLE9",
    "example#",
    "ex@mple1",
    "extraexample1",
    "example11",
    "example1\n",
  ]) {
    assert.equal(label(s), null);
  }
  assert.equal(buddyJumpLabel("ko", "exampleb", JUMP_START, JUMP_START), "초대 방법 보기");
  assert.equal(buddyJumpLabel("zh-TW", "exampleb", JUMP_START, JUMP_START), "查看邀請方式");
  for (const s of ["zh-CN", "ja", "fr", "toString", "constructor", ""]) {
    assert.equal(buddyJumpLabel(s, "exampleb", JUMP_START, JUMP_START), null);
  }
});

test("the shortcut has no sharing, payment, storage or navigation side effects", () => {
  for (const file of ["BuddyJump.tsx", "inviteJump.ts"]) {
    const src = readFileSync(
      new URL("../src/components/referral/" + file, import.meta.url),
      "utf8",
    );
    assert.doesNotMatch(
      src,
      /navigator\.|clipboard|\.click\(|localStorage|sessionStorage|document\.cookie|\bfetch\(|\.href|referralPath|statusToken|\.submit\(|\btoken\b/,
    );
  }
});
