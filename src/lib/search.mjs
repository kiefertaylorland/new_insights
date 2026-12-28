// Search matching, counts and the messages the page shows. No DOM here, so it can be unit tested.

/** Terms of 3 characters or fewer match only at the start of a word, so "ai" no longer matches "email". */
export const SHORT_TERM = 3;

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Lower-cased, whitespace-separated words of a query. */
export function parseTerms(query) {
  return String(query ?? "")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}

/** Does one lower-cased term match the lower-cased story text? Word starts are Unicode-aware. */
export function termMatches(text, term) {
  if (term.length > SHORT_TERM) return text.includes(term);
  return new RegExp(`(?<![\\p{L}\\p{N}])${escape(term)}`, "u").test(text);
}

/** Every term must match somewhere in the story. */
export function matches(text, terms) {
  return terms.every((term) => termMatches(text, term));
}

/** Searchable text for a story: headline, site and source. The category is left out; the filters handle it. */
export function searchText({ title, site, source }) {
  return [title, site, source].join(" ").toLowerCase();
}

/** Stories matching the terms, counted per category, plus the total under `all`. */
export function countByCategory(stories, terms) {
  const counts = { all: 0 };
  for (const s of stories) {
    if (!matches(s.text, terms)) continue;
    counts.all += 1;
    counts[s.category] = (counts[s.category] ?? 0) + 1;
  }
  return counts;
}

const plural = (n) => `${n} ${n === 1 ? "story" : "stories"}`;

/** What the status region announces after a search or a filter change. `label` is empty for all categories. */
export function statusText({ shown, label, query }) {
  const scope = label ? `${label} ` : "";
  if (query) return `${shown} ${scope}${shown === 1 ? "story matches" : "stories match"} "${query}"`;
  return label ? `Showing ${plural(shown)} in ${label}` : `Showing all ${plural(shown)}`;
}

/** The message shown when nothing matches. */
export function emptyText({ label, query }) {
  if (query) return `No ${label ? `${label} ` : ""}stories match "${query}".`;
  return "No stories in this category right now.";
}

/** The count beside the show-more button. */
export function moreText({ visible, total }) {
  return `Showing ${visible} of ${total}`;
}
