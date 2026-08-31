import type { StatusToneMap } from "@peppermint/admin";

import type { ScanState } from "./scanning-queue.types";

/**
 * The scan-queue vocabulary. One value today — `pending` — because nothing on
 * this screen ever certifies or quarantines a file; that verdict is recorded
 * on the attachment's own page, by an administrator. Kept as a
 * `StatusToneMap` (rather than a single hard-coded badge) so a second stage
 * this endpoint grows later is one entry here, not a new component.
 */
export const SCAN_STATE_TONES = {
  pending: {
    label: "Awaiting inspection",
    color: "orange",
    description:
      "Held until an administrator records an inspection verdict. Nothing is wrong with this file.",
  },
} satisfies StatusToneMap<ScanState>;

/**
 * What the search box covers, as a phrase completing "Searches …" — the same
 * pattern `registry.constants.ts` and `unclassified` use, so the operator
 * never has to guess why a typed term found nothing.
 */
export const SEARCH_SCOPE_LABEL = "the file name and the complaint ID only";

export const SEARCH_PLACEHOLDER = "File name or GN-2083-…";

/** "today" / "1 day" / "N days" — the same wording rule as the Waiting column. */
export function formatWaiting(days: number): string {
  if (days <= 0) return "today";
  if (days === 1) return "1 day";
  return `${days} days`;
}
