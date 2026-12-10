import assert from "node:assert/strict";
import { test } from "node:test";
import {
  countByCategory,
  emptyText,
  matches,
  moreText,
  parseTerms,
  searchText,
  statusText,
  termMatches,
} from "../src/lib/search.mjs";

const text = (title, site = "example.com", source = "Example") => searchText({ title, site, source });

test("parseTerms lower-cases and splits on any whitespace", () => {
  assert.deepEqual(parseTerms("  Zero   DAY\tbug "), ["zero", "day", "bug"]);
  assert.deepEqual(parseTerms(""), []);
  assert.deepEqual(parseTerms(undefined), []);
});

test("short terms match only at the start of a word", () => {
  assert.ok(termMatches(text("New AI model ships"), "ai"));
  assert.ok(termMatches(text("AI-powered phishing"), "ai"));
  assert.ok(termMatches(text("Gen-AI tools"), "ai"));
  for (const title of ["Why I can't sell you an email inbox", "Database failover gone wrong", "OpenAI ships a model"]) {
    assert.ok(!termMatches(text(title), "ai"), title);
  }
  assert.ok(termMatches(text("Ransomware gang hits"), "ran"), "3 characters still match a word start while typing");
  assert.ok(!termMatches(text("Ransomware gang hits"), "som"));
});

test("word starts are Unicode-aware", () => {
  assert.ok(termMatches(text("Ärger über KI"), "ki"));
  assert.ok(!termMatches(text("Großkiosk"), "ki"), "a letter like ß before the term is not a word start");
  assert.ok(termMatches(text("Café ai"), "ai"));
  assert.ok(!termMatches(text("Caféai"), "ai"));
});

test("longer terms still match anywhere, and regex characters are literal", () => {
  assert.ok(termMatches(text("Cryptanalysis breakthrough"), "analysis"));
  assert.ok(termMatches(text("C++ compiler bug"), "c++"));
  assert.ok(!termMatches(text("Cxx compiler bug"), "c.."));
});

test("matches needs every term", () => {
  const t = text("Critical TLS flaw in Erlang/OTP", "thehackernews.com", "The Hacker News");
  assert.ok(matches(t, parseTerms("tls erlang")));
  assert.ok(matches(t, parseTerms("hacker news")), "source is searchable");
  assert.ok(matches(t, parseTerms("thehackernews")), "site is searchable");
  assert.ok(!matches(t, parseTerms("tls kernel")));
  assert.ok(matches(t, []), "no terms matches everything");
});

test("searchText leaves the category out, so typing a category name does not match every story in it", () => {
  const t = searchText({ title: "Quarterly results", site: "example.com", source: "Example", category: "ai" });
  assert.ok(!t.includes(" ai"));
  assert.ok(!matches(t, ["ai"]));
});

test("countByCategory counts matching stories per category and in total", () => {
  const stories = [
    { category: "ai", text: text("AI agents everywhere") },
    { category: "ai", text: text("Chips and models") },
    { category: "cyber", text: text("AI phishing kit") },
    { category: "tech", text: text("Email inbox") },
  ];
  assert.deepEqual(countByCategory(stories, []), { all: 4, ai: 2, cyber: 1, tech: 1 });
  assert.deepEqual(countByCategory(stories, ["ai"]), { all: 2, ai: 1, cyber: 1 });
});

test("status, empty and more messages", () => {
  assert.equal(statusText({ shown: 1, label: "", query: "tls" }), '1 story matches "tls"');
  assert.equal(statusText({ shown: 3, label: "ai", query: "tls" }), '3 ai stories match "tls"');
  assert.equal(statusText({ shown: 61, label: "cyber", query: "" }), "Showing 61 stories in cyber");
  assert.equal(statusText({ shown: 200, label: "", query: "" }), "Showing all 200 stories");
  assert.equal(emptyText({ label: "ai", query: "zzz" }), 'No ai stories match "zzz".');
  assert.equal(emptyText({ label: "", query: "zzz" }), 'No stories match "zzz".');
  assert.equal(emptyText({ label: "tech", query: "" }), "No stories in this category right now.");
  assert.equal(moreText({ visible: 30, total: 102 }), "Showing 30 of 102");
});
