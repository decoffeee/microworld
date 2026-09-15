import type { ActivityEventAdmin } from "./customers.types";

/**
 * `metadata` is an open bag (`customers` §7). The one documented shape is a
 * consent change: `{ "<field>": { "from": …, "to": … } }`. This picks out
 * every entry matching that shape so the timeline can render it as a
 * before/after pair — and falls back to nothing when `metadata` holds
 * something else, so the caller can render the generic key/value list the
 * requirements doc asks for instead.
 */
export interface ConsentChange {
  field: string;
  from: unknown;
  to: unknown;
}

export function consentChangesFrom(
  metadata: Record<string, unknown>,
): ConsentChange[] {
  return Object.entries(metadata)
    .filter(
      (entry): entry is [string, { from: unknown; to: unknown }] =>
        typeof entry[1] === "object" &&
        entry[1] !== null &&
        "from" in entry[1] &&
        "to" in entry[1],
    )
    .map(([field, value]) => ({ field, from: value.from, to: value.to }));
}

/**
 * The one line of context a timeline row carries beyond its `event_type`
 * badge — a product name, a search term, or nothing. Consent changes are not
 * handled here; `customers.columns.tsx`'s `ActivityDetail` checks
 * `consentChangesFrom` first and only falls back to this for the event
 * types that do not have one.
 */
export function activityEventSubject(event: ActivityEventAdmin): string {
  switch (event.event_type) {
    case "product_viewed":
    case "wishlist_added":
    case "wishlist_removed":
      return event.product_name ?? "—";
    case "product_searched":
      return event.search_query ? `"${event.search_query}"` : "—";
    default:
      return "—";
  }
}

/**
 * Every `metadata` entry that is **not** a consent change — the "anything
 * else" half of the requirements doc's rule: *"rendered as a before/after
 * pair, and anything else as a key/value list."* Excludes the consent-shaped
 * entries so a row never shows the same field twice under two different
 * renderings.
 */
export function genericMetadataEntries(
  metadata: Record<string, unknown>,
): [string, unknown][] {
  const consentFields = new Set(
    consentChangesFrom(metadata).map((change) => change.field),
  );
  return Object.entries(metadata).filter(([key]) => !consentFields.has(key));
}
