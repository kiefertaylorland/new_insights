// When an open page reloads itself, and when its stories count as stale. No DOM here, so it can be unit tested.

/** Stories are rebuilt every 4 hours; an open page reloads and a build counts as stale after the same time. */
export const REFRESH_MS = 4 * 60 * 60 * 1000;

/**
 * Reload once the page has been open for 4 hours, but only while the reader is idle:
 * the tab is visible and the search box is empty and not focused.
 */
export function shouldReload({ loadedAt, now, visible, searchEmpty, searchFocused }) {
  return now - loadedAt >= REFRESH_MS && visible && searchEmpty && !searchFocused;
}

/** True when the stories were built more than 4 hours ago, meaning a scheduled build was missed. */
export function isStale(generatedAt, now) {
  const built = Date.parse(generatedAt);
  return Number.isFinite(built) && now - built > REFRESH_MS;
}
