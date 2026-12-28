# New Insights

One page of live headlines on AI security, cybersecurity and technology. It works like the Hacker News front page: a numbered list of linked stories, newest first, 30 at a time.

Built with Astro and the [Kiefer Land design system](https://github.com/kiefertaylorland/design-system) in its `materia` theme (FF7-style menu windows, after [materia-ui](https://materia-ui.com)). The pixel fonts in `src/styles/fonts/` are SIL OFL 1.1 (see `OFL.txt`).

## Run it

```sh
npm install
npm run dev      # fetch the feeds, then serve on http://localhost:4321
npm test         # unit tests for parsing, link safety, de-duplication, categories
npm run build    # fetch the feeds, then build dist/
```

Needs Node 24.

## How it works

1. `scripts/fetch-stories.mjs` reads every feed in `src/data/sources.mjs` and writes `src/data/stories.json` (not committed).
2. `src/lib/feeds.mjs` cleans each story: plain-text title, `http(s)` links only, tracking parameters removed, duplicates dropped.
3. `src/pages/index.astro` renders the list. A small script adds the search box (press `/` to focus it), the category filter with an `all` option and per-category counts, the "Show more stories" button and "4h ago" times. Search matches every word typed against the headline, site and source (not the category; the filters handle that) and works together with the category filter. The search is kept in `?q=` and the category in the URL hash, so a view can be shared. Words of 3 characters or fewer match only at the start of a word, so `ai` finds "AI agents" but not "email"; the rules live in `src/lib/search.mjs`. Without JavaScript the page shows every story with ISO dates.
4. `.github/workflows/deploy.yml` rebuilds and deploys to GitHub Pages every 4 hours (at 23 minutes past).
5. An open page reloads itself once it has been open 4 hours, but only while the tab is visible and the search box is empty and not focused. The category filter is kept.

Rules: newest first, stories up to 30 days old, at most 25 per source and 300 in total.

GitHub runs scheduled workflows late and can drop them, so a build can be missed. When the last build is more than 4 hours old the line under the header reads "Newer stories are delayed". To see which scheduled runs actually happened:

```sh
gh run list --event schedule --limit 10
```

A feed that fails is skipped and listed as `ERR` in the fetch log. If fewer than 5 feeds answer, the fetch fails and the last good deploy stays live.

## Categories

Three categories: `cyber`, `ai` and `tech`. Each source has a default. One keyword rule overrides it: AI terms in the headline or the feed's own tags (AI, LLM, OpenAI, prompt injection, and so on) make the story `ai`.

## Sources

Edit `src/data/sources.mjs` to add, remove or reorder feeds. Where two feeds carry the same story, the one listed first wins.

Requested sources that are not included because they have no usable feed (checked 2026-11-29):

| Source | Why |
| --- | --- |
| Reuters (AI, cybersecurity, disrupted) | No public feed; pages return 401 to automated clients |
| Forbes AI cybersecurity topic | No feed for topic pages (404) |
| SC World application security | Feed returns 403 to automated clients |
| OWASP | No site feed (404) |
| Veracode blog | Feed exists but carries no posts |
| Reddit r/netsec and r/cybersecurity | Feeds return 429 or 404 to clients without an account |
| SecurityWeek AI category feed | Returns 403; the main SecurityWeek feed is used and its AI stories are tagged by keyword |

Hacker News is the front-page feed. Its stories link to the original article, so the site in brackets is the publisher.

Dark Reading has one site-wide feed; only stories under `/application-security/` are kept.

## Design system

`src/styles/tokens.css` and `src/styles/components.css` are copies of the design system's `dist/` files. Don't edit them here; change the system and copy the new files in. Page-specific styles are in `src/styles/site.css`.

## Deploy

Push to a GitHub repo, then set Settings > Pages > Source to "GitHub Actions". The workflow works out the base path itself. GitHub pauses scheduled workflows after 60 days without a commit.

## Custom domain

The site is moving to https://news.kieferland.dev. No code change is needed. On every build the workflow reads the site address and base path from the repo's Pages settings, so after the custom domain is set the build uses `/` in place of `/new_insights/`. With Actions deploys the custom domain is a repository setting (Settings > Pages > Custom domain), not a `CNAME` file.

Run the workflow once straight after setting the domain. Until that build finishes, the live page still points at `/new_insights/` for its styles and icon.

Expected, to be verified at cutover: once the custom domain is set, GitHub Pages redirects https://kiefertaylorland.github.io/new_insights/ to the new address.
