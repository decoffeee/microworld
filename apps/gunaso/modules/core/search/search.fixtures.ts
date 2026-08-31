import { SEED_COMPLAINTS } from "@/lib/fixtures";
import type { SeedComplaint } from "@/lib/fixtures";

import type { SearchResult } from "./search.types";

/**
 * Dummy search data. **Delete this file when the endpoint lands** — see
 * `search.api.ts`.
 *
 * Projects the shared seed rather than inventing rows of its own (CLAUDE.md —
 * "project from it, do NOT invent complaints"). The filter below is the whole
 * point of this file: it is where the scope rule — Complaint ID and title,
 * nothing else — is enforced, so it has to be visibly true here or the rest of
 * the module is promising something the data does not do.
 */

function toSearchResult(row: SeedComplaint): SearchResult {
  return {
    id: row.id,
    publicId: row.publicId,
    title: row.title,
    // `SeedComplaintStatus` and `ComplaintStatus` are the same ten-value
    // vocabulary kept in two files for the reason `seed.types.ts` documents —
    // the literal unions are structurally identical, so this is not a cast.
    status: row.status,
    registeredAtBs: row.registeredAt?.bs ?? null,
    registeredAtAd: row.registeredAt?.ad ?? null,
  };
}

/**
 * Stands in for the endpoint. `q` empty returns nothing — the real API would
 * reject an empty query rather than return the whole registry, and a hook that
 * never sends one (see `search.hooks.ts`) makes that a formality, not a guard
 * this file has to lean on.
 *
 * **Public ID and title only.** Never `description`, never `staffSummary`,
 * and never anything under `identityMode` — a complainant's name, phone, or
 * email is not read here even though the seed carries `SEED_PEOPLE`
 * alongside these rows. That omission is the scope rule, not an oversight.
 */
export function searchComplaintsFixture(q: string): SearchResult[] {
  const query = q.trim().toLowerCase();
  if (!query) return [];

  return SEED_COMPLAINTS.filter(
    (row) =>
      row.title.toLowerCase().includes(query) ||
      (row.publicId?.toLowerCase().includes(query) ?? false),
  ).map(toSearchResult);
}
