import assert from "node:assert/strict";
import { test } from "node:test";
import { REFRESH_MS, isStale, shouldReload } from "../src/lib/refresh.mjs";

const loadedAt = Date.parse("2026-12-01T00:00:00Z");
const idle = { loadedAt, visible: true, searchEmpty: true, searchFocused: false };

test("REFRESH_MS is 4 hours", () => {
  assert.equal(REFRESH_MS, 14_400_000);
});

test("shouldReload waits until the page has been open 4 hours", () => {
  assert.equal(shouldReload({ ...idle, now: loadedAt + REFRESH_MS - 1 }), false);
  assert.equal(shouldReload({ ...idle, now: loadedAt + REFRESH_MS }), true);
  assert.equal(shouldReload({ ...idle, now: loadedAt + REFRESH_MS + 60_000 }), true);
});

test("shouldReload holds off while the reader is busy", () => {
  const now = loadedAt + REFRESH_MS + 60_000;
  assert.equal(shouldReload({ ...idle, now, visible: false }), false, "hidden tab");
  assert.equal(shouldReload({ ...idle, now, searchEmpty: false }), false, "search typed");
  assert.equal(shouldReload({ ...idle, now, searchFocused: true }), false, "search focused");
});

test("isStale flags a build older than 4 hours", () => {
  const generatedAt = "2026-12-01T00:00:00.000Z";
  const built = Date.parse(generatedAt);
  assert.equal(isStale(generatedAt, built + REFRESH_MS), false, "exactly 4h is not stale");
  assert.equal(isStale(generatedAt, built + REFRESH_MS + 1), true);
  assert.equal(isStale(generatedAt, built + 60_000), false);
});

test("isStale ignores a missing or broken date", () => {
  assert.equal(isStale("", Date.now()), false);
  assert.equal(isStale("not a date", Date.now()), false);
});
