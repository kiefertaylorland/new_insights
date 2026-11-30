// Pull every feed in src/data/sources.mjs and write src/data/stories.json.
// A failing feed is reported and skipped; the run only fails if too few feeds answer.

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { SOURCES } from "../src/data/sources.mjs";
import { buildStories, parseFeed } from "../src/lib/feeds.mjs";

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), "../src/data/stories.json");
const USER_AGENT = "Mozilla/5.0 (compatible; feed-reader/1.0)";
const TIMEOUT_MS = 20_000;
const MAX_BYTES = 8 * 1024 * 1024;
const MIN_SOURCES_OK = 5;

async function fetchText(url) {
  const res = await fetch(url, {
    headers: { "user-agent": USER_AGENT, accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = await res.text();
  if (body.length > MAX_BYTES) throw new Error("response too large");
  return body;
}

async function loadSource(source) {
  let lastError = "no feed URL";
  for (const url of source.urls) {
    try {
      const items = parseFeed(await fetchText(url));
      if (items.length) return { source, items, status: "OK", detail: `${items.length} items` };
      lastError = "feed had no usable items";
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }
  return { source, items: [], status: "ERR", detail: lastError };
}

const results = await Promise.all(SOURCES.map(loadSource));
const stories = buildStories(results);
const report = results.map((r) => ({
  source: r.source.name,
  status: r.status,
  detail: r.detail,
  shown: stories.filter((s) => s.source === r.source.name).length,
}));

for (const row of report) {
  console.log(`${row.status.padEnd(3)}  ${row.source.padEnd(24)} ${String(row.shown).padStart(3)} shown  (${row.detail})`);
}
const ok = report.filter((r) => r.status === "OK").length;
console.log(`\n${stories.length} stories from ${ok}/${report.length} sources`);

if (ok < MIN_SOURCES_OK || stories.length === 0) {
  console.error(`Refusing to write: only ${ok} sources answered. Keeping the last good build.`);
  process.exit(1);
}

await mkdir(dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), stories, report }, null, 2));
