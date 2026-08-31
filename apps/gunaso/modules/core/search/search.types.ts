import type { ComplaintStatus } from "@/modules/core/registry";

/**
 * The search module's data contract.
 *
 * No backend contract exists for gunaso yet (`docs/backend/` is empty), so this
 * shape is the frontend's proposal, not a digest of `/sync-api`. When the real
 * contract arrives, run `/sync-api gunaso search` and reconcile this file
 * against it — `search.api.ts` is the only other place that has to move.
 *
 * `ComplaintStatus` is imported from the registry rather than redeclared here —
 * see the registry barrel's own comment on why the vocabulary is written once.
 */

/**
 * One row this screen is allowed to render. Deliberately narrower than
 * `Complaint` — a search hit is identity-and-status-for-navigation, never the
 * narrative or provenance fields the registry list already keeps out of its
 * own rows for the same reason (`registry.types.ts` → `ComplaintContent`).
 */
export interface SearchResult {
  id: string;
  /** `null` for an unregistered draft whose title happens to match. */
  publicId: string | null;
  title: string;
  status: ComplaintStatus;
  /** Bikram Sambat, `YYYY-MM-DD`. `null` for a draft. */
  registeredAtBs: string | null;
  /** The same instant in the Gregorian calendar. `null` for a draft. */
  registeredAtAd: string | null;
}

/** `GET /search/complaints/?q=` response. */
export interface SearchResponse {
  results: SearchResult[];
  total: number;
}
