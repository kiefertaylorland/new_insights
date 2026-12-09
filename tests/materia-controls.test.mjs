import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const page = read("src/pages/index.astro");

test("the page loads materia-controls.js as its only external script, under the base path", () => {
  const srcs = [...page.matchAll(/<script\b[^>]*\bsrc=/g)];
  assert.equal(srcs.length, 1);
  assert.match(
    page,
    /<script is:inline type="module" src=\{`\$\{base\}materia\/materia-controls\.js`\}><\/script>/,
  );
});

test("the page has one empty controls mount, outside the Categories nav", () => {
  const mounts = [...page.matchAll(/<div class="controls" data-kl-controls><\/div>/g)];
  assert.equal(mounts.length, 1);
  assert.equal((page.match(/data-kl-controls/g) ?? []).length, 1);
  const nav = page.slice(page.indexOf('<nav class="kl-nav"'), page.indexOf("</nav>"));
  assert.ok(!nav.includes("data-kl-controls"));
});

test("the module exists in public/ and is the design-system file (no edits)", () => {
  const js = read("public/materia/materia-controls.js");
  assert.match(js, /^\/\* Kiefer Land Design System: Materia controls\./);
  assert.match(js, /export const PRESETS/);
});
