import assert from "node:assert/strict";
import { test } from "node:test";
import { buildStories, categorize, cleanTitle, dedupeKey, parseFeed, safeUrl } from "../src/lib/feeds.mjs";

const RSS = `<?xml version="1.0"?><rss version="2.0"><channel><title>Feed</title>
<item><title><![CDATA[Patch Tuesday &amp; you 📦, a <b>bold</b> claim]]></title>
  <link>https://example.com/a?utm_source=rss&amp;id=1</link>
  <pubDate>Fri, 27 Nov 2026 15:27:20 GMT</pubDate><category>Vulnerabilities</category></item>
<item><title>No date</title><link>https://example.com/b</link></item>
<item><title>Script link</title><link>javascript:alert(1)</link><pubDate>Fri, 27 Nov 2026 15:27:20 GMT</pubDate></item>
<item><title></title><link>https://example.com/c</link><pubDate>Fri, 27 Nov 2026 15:27:20 GMT</pubDate></item>
</channel></rss>`;

const ATOM = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom">
<entry><title type="html">Squid &amp;amp; signals</title>
  <link rel="replies" href="https://example.org/post#comments"/>
  <link rel="alternate" href="https://example.org/post"/>
  <updated>2026-11-28T10:00:00Z</updated><category term="espionage"/></entry>
</feed>`;

test("parseFeed reads RSS and drops items with no date, no title or an unsafe link", () => {
  const items = parseFeed(RSS);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, "Patch Tuesday & you, a bold claim");
  assert.equal(items[0].link, "https://example.com/a?id=1");
  assert.equal(items[0].date.toISOString(), "2026-11-27T15:27:20.000Z");
  assert.deepEqual(items[0].tags, ["Vulnerabilities"]);
});

test("parseFeed reads Atom, picks the alternate link and decodes double-escaped titles", () => {
  const [item] = parseFeed(ATOM);
  assert.equal(item.title, "Squid & signals");
  assert.equal(item.link, "https://example.org/post");
  assert.deepEqual(item.tags, ["espionage"]);
});

test("parseFeed returns nothing for a document that is not a feed", () => {
  assert.deepEqual(parseFeed("<html><body>403</body></html>"), []);
});

test("safeUrl allows only plain http(s) URLs", () => {
  assert.equal(safeUrl("https://example.com/x"), "https://example.com/x");
  assert.equal(safeUrl("  http://example.com/x  "), "http://example.com/x");
  for (const bad of ["javascript:alert(1)", "data:text/html,x", "/relative", "", null, "https://user:pw@example.com/"]) {
    assert.equal(safeUrl(bad), null, String(bad));
  }
});

test("cleanTitle strips markup, emoji and control characters and caps length", () => {
  assert.equal(cleanTitle('<img src=x onerror="alert(1)">Hi\n there'), "Hi there");
  assert.equal(cleanTitle("&lt;script&gt;alert(1)&lt;/script&gt; ok"), "alert(1) ok");
  assert.equal(cleanTitle("A 📦, B 📱"), "A, B");
  assert.equal(cleanTitle("x".repeat(300)).length, 200);
});

test("dedupeKey ignores www, trailing slash, fragment and case", () => {
  assert.equal(dedupeKey("https://www.Example.com/Post/#top"), dedupeKey("https://example.com/post"));
  assert.notEqual(dedupeKey("https://example.com/a"), dedupeKey("https://example.com/b"));
});

test("categorize: AI terms beat the source default", () => {
  assert.equal(categorize("Chinese hackers use AI agents in espionage campaign", [], "cyber"), "ai");
  assert.equal(categorize("Suspected Vietnam-linked hackers target Southeast Asia", [], "cyber"), "cyber");
  assert.equal(categorize("SpaceX denies report Iran used Starlink against U.S. forces", [], "tech"), "tech");
  assert.equal(categorize("Chinese chip stocks notch biggest one-day gains", [], "tech"), "tech");
  assert.equal(categorize("OpenAI ships new model", [], "tech"), "ai");
  assert.equal(categorize("New LLM jailbreak found", [], "cyber"), "ai");
  assert.equal(categorize("Critical flaw in popular router", [], "cyber"), "cyber");
  assert.equal(categorize("Said the maintainer, wait and see", [], "cyber"), "cyber", "'ai' inside words must not match");
  assert.equal(categorize("Quarterly results", ["Artificial Intelligence"], "tech"), "ai");
});

test("buildStories orders newest first, de-duplicates by priority, filters and caps", () => {
  const now = new Date("2026-11-29T00:00:00Z");
  const d = (s) => new Date(s);
  const ai = { name: "Site (AI)", category: "ai" };
  const general = { name: "Site", category: "cyber" };
  const filtered = { name: "Other", category: "cyber", include: /\/appsec\// };
  const stories = buildStories(
    [
      { source: ai, items: [{ title: "Shared", link: "https://site.com/shared", date: d("2026-11-28T01:00:00Z"), tags: [] }] },
      {
        source: general,
        items: [
          { title: "Shared", link: "https://www.site.com/shared/", date: d("2026-11-28T01:00:00Z"), tags: [] },
          { title: "Newest", link: "https://site.com/new", date: d("2026-11-28T09:00:00Z"), tags: [] },
          { title: "Ancient", link: "https://site.com/old", date: d("2026-01-01T00:00:00Z"), tags: [] },
          { title: "Future", link: "https://site.com/future", date: d("2027-06-01T00:00:00Z"), tags: [] },
        ],
      },
      {
        source: filtered,
        items: [
          { title: "Kept", link: "https://other.com/appsec/x", date: d("2026-11-27T00:00:00Z"), tags: [] },
          { title: "Dropped", link: "https://other.com/cloud/y", date: d("2026-11-27T00:00:00Z"), tags: [] },
        ],
      },
    ],
    { now },
  );
  assert.deepEqual(
    stories.map((s) => s.title),
    ["Newest", "Shared", "Kept"],
  );
  assert.equal(stories[1].source, "Site (AI)");
  assert.equal(stories[1].category, "ai");
  assert.equal(stories[0].site, "site.com");
});

test("buildStories respects the per-source and total caps", () => {
  const now = new Date("2026-11-29T00:00:00Z");
  const items = Array.from({ length: 10 }, (_, i) => ({
    title: `T${i}`,
    link: `https://s.com/${i}`,
    date: new Date(now.getTime() - i * 3_600_000),
    tags: [],
  }));
  const source = { name: "S", category: "tech" };
  assert.equal(buildStories([{ source, items }], { now, perSource: 4 }).length, 4);
  assert.equal(buildStories([{ source, items }], { now, total: 3 }).length, 3);
});
