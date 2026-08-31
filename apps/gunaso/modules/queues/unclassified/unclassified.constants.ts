/**
 * The vocabulary the unclassified queue is written in.
 *
 * Kept out of the component for the same reason as the registry's — see
 * `registry.constants.ts` — even though this module's list is short.
 */

/**
 * What the search box covers, as a phrase completing "Searches …". Same scope
 * as the registry's, because this queue searches the same two fields and an
 * operator who already knows one should not have to relearn the other.
 */
export const SEARCH_SCOPE_LABEL = "the complaint ID and title only";

export const SEARCH_PLACEHOLDER = "GN-2083-… or a title fragment";

/** The page's one operational question. */
export const PAGE_LABEL = "Unclassified";

export const PAGE_TITLE = "Awaiting classification";

/** "today" / "1 day" / "N days" — the same wording rule `scanning-queue` uses. */
export function formatWaiting(days: number): string {
  if (days <= 0) return "today";
  if (days === 1) return "1 day";
  return `${days} days`;
}

/**
 * The page subtitle, built from the live count rather than hard-coded — the
 * wireframe's "14" is a snapshot, not a constant, and would go stale the
 * moment the queue's membership changed (UC-004).
 */
export function describeQueue(total: number): string {
  const noun = total === 1 ? "complaint" : "complaints";
  return `${total.toLocaleString()} registered ${noun} with no classification yet, oldest first.`;
}
