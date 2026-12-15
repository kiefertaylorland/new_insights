import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const page = read("src/pages/index.astro");

test("the page loads evangelion-controls.js as its only external script, under the base path", () => {
  const srcs = [...page.matchAll(/<script\b[^>]*\bsrc=/g)];
  assert.equal(srcs.length, 1);
  assert.match(
    page,
    /<script is:inline type="module" src=\{`\$\{base\}evangelion-controls\.js`\}><\/script>/,
  );
});

test("the page has one labeled controls group, outside the Categories nav", () => {
  const mounts = [...page.matchAll(/<div class="controls"><form class="eva-preferences" aria-label="Appearance settings">/g)];
  assert.equal(mounts.length, 1);
  assert.doesNotMatch(page, /data-eva-theme-control/);
  assert.equal((page.match(/data-eva-fx-control/g) ?? []).length, 1);
  const start = page.indexOf('<nav class="filters" aria-label="Categories">');
  assert.ok(start > 0, "the Categories nav exists");
  const nav = page.slice(start, page.indexOf("</nav>", start));
  assert.ok(nav.includes("data-filter"), "the Categories nav holds the category links");
  assert.ok(!nav.includes("data-eva-theme-control"));
});

test("the module exists in public/ and is the design-system file (no edits)", () => {
  const js = read("public/evangelion-controls.js");
  assert.match(js, /kl-evangelion/);
  assert.match(js, /prefers-reduced-motion: reduce/);
});
