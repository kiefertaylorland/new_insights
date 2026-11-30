// Pure helpers that turn RSS/Atom XML into a clean, ordered story list.
// No network access here, so everything is unit-testable.

import { XMLParser } from "fast-xml-parser";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  trimValues: true,
  processEntities: true,
  htmlEntities: true,
  isArray: (name) => ["item", "entry", "link", "category"].includes(name),
});

const NAMED_ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** Read the text of a parsed XML node, whether it is a string or an object with attributes. */
export function text(node) {
  if (node == null) return "";
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) return text(node[0]);
  if (typeof node === "object") return text(node["#text"]);
  return "";
}

function decodeEntities(value) {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body) => {
    const lower = body.toLowerCase();
    if (lower.startsWith("#")) {
      const code = lower[1] === "x" ? parseInt(lower.slice(2), 16) : parseInt(lower.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    }
    return NAMED_ENTITIES[lower] ?? match;
  });
}

/** Plain, single-line title: no markup, no emoji, no control characters, capped length. */
export function cleanTitle(raw) {
  let title = decodeEntities(String(raw ?? ""));
  title = title.replace(/<[^>]*>/g, " ");
  title = decodeEntities(title);
  title = title
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:])/g, "$1")
    .replace(/[,\s]+$/g, "")
    .trim();
  return title.length > 200 ? `${title.slice(0, 199).trimEnd()}…` : title;
}

const TRACKING_PARAMS = /^(utm_[a-z]+|fbclid|gclid|mc_cid|mc_eid|ref|ref_src)$/i;

/** Return a normalised http(s) URL, or null for anything else (javascript:, data:, relative, junk). */
export function safeUrl(raw) {
  let url;
  try {
    url = new URL(String(raw ?? "").trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  for (const key of [...url.searchParams.keys()]) {
    if (TRACKING_PARAMS.test(key)) url.searchParams.delete(key);
  }
  return url.toString();
}

/** Key used to spot the same story arriving through two feeds. */
export function dedupeKey(link) {
  const url = new URL(link);
  url.hash = "";
  const host = url.hostname.replace(/^www\./, "");
  const path = url.pathname.replace(/\/+$/, "");
  return `${host}${path}${url.search}`.toLowerCase();
}

export function siteOf(link) {
  return new URL(link).hostname.replace(/^www\./, "");
}

function pickLink(item) {
  const links = item.link ?? [];
  // Atom: <link href="..." rel="alternate"/>. RSS: <link>https://...</link>.
  const atom = links.filter((l) => typeof l === "object" && l["@_href"]);
  if (atom.length) {
    const alternate = atom.find((l) => !l["@_rel"] || l["@_rel"] === "alternate");
    return (alternate ?? atom[0])["@_href"];
  }
  const rss = links.map(text).find(Boolean);
  if (rss) return rss;
  const guid = item.guid;
  if (guid && (typeof guid === "string" || guid["@_isPermaLink"] !== "false")) return text(guid);
  return text(item.id);
}

function pickDate(item) {
  const raw = text(item.pubDate) || text(item.published) || text(item.updated) || text(item["dc:date"]);
  const time = Date.parse(raw);
  return Number.isNaN(time) ? null : new Date(time);
}

/** Parse one feed document into raw items: { title, link, date, tags }. Bad items are dropped. */
export function parseFeed(xml) {
  const doc = parser.parse(xml);
  const items = doc?.rss?.channel?.item ?? doc?.feed?.entry ?? doc?.["rdf:RDF"]?.item ?? [];
  const out = [];
  for (const item of items) {
    const title = cleanTitle(text(item.title));
    const link = safeUrl(pickLink(item));
    const date = pickDate(item);
    if (!title || !link || !date) continue;
    const tags = (item.category ?? [])
      .map((c) => (typeof c === "object" ? c["@_term"] || text(c) : text(c)))
      .filter(Boolean);
    out.push({ title, link, date, tags });
  }
  return out;
}

// Keyword rule: AI terms beat the source's default category.
const AI_EXACT = /\b(AI|A\.I\.|LLMs?|GPT(-?\d[\w.]*)?|MCP)\b/;
const AI_WORDS =
  /\b(artificial intelligence|machine learning|large language models?|chatgpt|openai|anthropic|claude|gemini|copilot|deepseek|genai|agentic|ai agents?|prompt injection|deepfakes?|chatbots?)\b/i;

/** Decide which category a story belongs to. */
export function categorize(title, tags, fallback) {
  const haystack = `${title} ${tags.join(" ")}`;
  if (AI_EXACT.test(title) || AI_WORDS.test(haystack)) return "ai";
  return fallback;
}

/**
 * Merge per-source items into the final list: newest first, de-duplicated, capped.
 * `batches` is [{ source, items }] in source priority order.
 */
export function buildStories(batches, { now = new Date(), maxAgeDays = 30, perSource = 25, total = 300 } = {}) {
  const oldest = now.getTime() - maxAgeDays * 86_400_000;
  const newest = now.getTime() + 86_400_000; // tolerate clock skew, drop far-future dates
  const seen = new Set();
  const stories = [];
  for (const { source, items } of batches) {
    const fresh = items
      .filter((i) => i.date.getTime() >= oldest && i.date.getTime() <= newest)
      .filter((i) => !source.include || source.include.test(i.link))
      .sort((a, b) => b.date - a.date)
      .slice(0, perSource);
    for (const item of fresh) {
      const key = dedupeKey(item.link);
      if (seen.has(key)) continue;
      seen.add(key);
      stories.push({
        title: item.title,
        url: item.link,
        site: siteOf(item.link),
        source: source.name,
        category: categorize(item.title, item.tags, source.category),
        date: item.date.toISOString(),
      });
    }
  }
  stories.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.title.localeCompare(b.title)));
  return stories.slice(0, total);
}
