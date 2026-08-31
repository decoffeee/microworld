/**
 * Copy and timing for the search page.
 *
 * `SEARCH_SCOPE_LABEL` and `SEARCH_PLACEHOLDER` are **not** declared here —
 * they are imported from the registry (`registry.constants.ts`), which wrote
 * this vocabulary first for the same rule (UC-003). Redeclaring them here
 * would let the registry's search box and this page's drift to two different
 * sentences describing the same scope.
 */

/**
 * Debounce window before a keystroke becomes a request. See `search.hooks.ts`
 * for why this page debounces rather than requiring an explicit submit.
 */
export const SEARCH_DEBOUNCE_MS = 300;

/** Shown before the operator has typed anything. Not "no results" — nothing was asked. */
export const IDLE_MESSAGE =
  "Type a Complaint ID or a title fragment to search.";

/**
 * Shown when a query returns nothing. Repeats the scope per UC-003 — a
 * complainant's phone number or name will always land here, and that has to
 * read as expected, not as a missing record.
 */
export const NO_RESULTS_MESSAGE =
  "No complaint ID or title matched. Searching a complainant's name, phone, or " +
  "email will always come back empty here — identity is deliberately not " +
  "searchable. To narrow by category, place, status, or date, use the " +
  "registry's filters instead.";

/** Where the no-results state sends the operator to narrow by anything else. */
export const REGISTRY_HREF = "/registry";
