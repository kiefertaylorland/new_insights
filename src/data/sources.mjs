// Feed sources for New Insights.
//
// Order matters: when two feeds carry the same story, the first one listed wins,
// so topic-specific feeds sit above the general feed from the same site.
//
// Fields:
//   name      shown under each story
//   category  default category when no keyword rule matches (see CATEGORIES)
//   urls      feed URLs, tried in order until one returns stories
//   include   optional RegExp; only stories whose link matches are kept

export const CATEGORIES = [
  { id: "cyber", label: "cyber", name: "Cybersecurity" },
  { id: "ai", label: "ai", name: "Artificial Intelligence" },
  { id: "tech", label: "tech", name: "Technology" },
];

export const SOURCES = [
  // Artificial intelligence
  {
    name: "The Hacker News (AI)",
    category: "ai",
    urls: ["https://thehackernews.com/feeds/posts/default/-/artificial%20intelligence?alt=rss"],
  },
  {
    name: "SecurityWeek (AI)",
    category: "ai",
    urls: ["https://www.securityweek.com/category/artificial-intelligence/feed/"],
  },
  { name: "TLDR AI", category: "ai", urls: ["https://tldr.tech/api/rss/ai"] },

  // Cybersecurity
  { name: "The Hacker News", category: "cyber", urls: ["https://feeds.feedburner.com/TheHackersNews"] },
  { name: "BleepingComputer", category: "cyber", urls: ["https://www.bleepingcomputer.com/feed/"] },
  { name: "Krebs on Security", category: "cyber", urls: ["https://krebsonsecurity.com/feed/"] },
  { name: "Schneier on Security", category: "cyber", urls: ["https://www.schneier.com/feed/atom/"] },
  {
    name: "Dark Reading (AppSec)",
    category: "cyber",
    urls: ["https://www.darkreading.com/rss.xml"],
    include: /^https:\/\/www\.darkreading\.com\/application-security\//,
  },
  { name: "SecurityWeek", category: "cyber", urls: ["https://www.securityweek.com/feed/"] },
  { name: "Project Zero", category: "cyber", urls: ["https://projectzero.google/feed.xml"] },
  {
    name: "GitHub Security Lab",
    category: "cyber",
    urls: ["https://github.blog/tag/github-security-lab/feed/"],
  },
  { name: "Snyk", category: "cyber", urls: ["https://snyk.io/blog/feed/"] },
  { name: "tl;dr sec", category: "cyber", urls: ["https://rss.beehiiv.com/feeds/xgTKUmMmUm.xml"] },
  { name: "TLDR InfoSec", category: "cyber", urls: ["https://tldr.tech/api/rss/infosec"] },
  { name: "Risky Business", category: "cyber", urls: ["https://risky.biz/feeds/risky-business/"] },
  { name: "Risky Bulletin", category: "cyber", urls: ["https://news.risky.biz/rss/"] },
  { name: "Darknet Diaries", category: "cyber", urls: ["https://podcast.darknetdiaries.com/"] },
  { name: "r/netsec", category: "cyber", urls: ["https://www.reddit.com/r/netsec/.rss"] },
  { name: "r/cybersecurity", category: "cyber", urls: ["https://www.reddit.com/r/cybersecurity/.rss"] },

  // Technology
  {
    name: "CNBC Technology",
    category: "tech",
    urls: ["https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=19854910"],
  },
  {
    name: "Unsupervised Learning",
    category: "tech",
    urls: ["https://rss.beehiiv.com/feeds/gQxaV1KHkQ.xml"],
  },
  { name: "Daniel Miessler", category: "tech", urls: ["https://danielmiessler.com/feed.rss"] },
];

// Requested sources with no usable feed. Left out on purpose; see README.
export const SKIPPED = [
  { name: "Reuters (AI, cybersecurity, disrupted)", reason: "no public feed; pages return 401 to automated clients" },
  { name: "Forbes AI cybersecurity topic", reason: "no feed for topic pages (404)" },
  { name: "SC World application security", reason: "feed returns 403 to automated clients" },
  { name: "OWASP", reason: "no site feed (404)" },
  { name: "Veracode blog", reason: "feed exists but is empty (comments feed only)" },
  { name: "tldr.tech archive pages", reason: "covered by the TLDR InfoSec and TLDR AI feeds" },
];
