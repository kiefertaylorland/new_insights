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

test("the page has no appearance controls and keeps Categories nav", () => {
  const mounts = [...page.matchAll(/<div class="controls"><form class="eva-preferences" aria-label="Appearance settings">/g)];
  assert.equal(mounts.length, 0);
  assert.doesNotMatch(page, /data-eva-theme-control/);
  assert.doesNotMatch(page, /data-eva-fx-control|Appearance settings/);
  assert.match(page, /data-eva-fx="off"/);
  const start = page.indexOf('<nav class="filters" aria-label="Categories">');
  assert.ok(start > 0, "the Categories nav exists");
  const nav = page.slice(start, page.indexOf("</nav>", start));
  assert.ok(nav.includes("data-filter"), "the Categories nav holds the category links");
  assert.ok(!nav.includes("data-eva-theme-control"));
});

test("the module exists in public/ and is the design-system file (no edits)", () => {
  const js = read("public/evangelion-controls.js");
  assert.match(js, /root.dataset.evaFx = "off"/);
  assert.doesNotMatch(js, /localStorage|data-eva-fx-control/);
});
