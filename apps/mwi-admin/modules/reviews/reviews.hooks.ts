"use client";

import { useAppMutation } from "@peppermint/admin";

import * as api from "./reviews.api";
import { reviewsRefusalFor } from "./reviews.constants";
import { reviewKeys } from "./reviews.keys";
import type { ModerateReviewInput } from "./reviews.types";

/**
 * The reviews module's data layer.
 *
 * The queue's own paginated read is not wrapped in a hook here — same
 * reasoning as `catalogue/stock/stock.hooks.ts`: `DataTableShell`'s own
 * `queryGetFn` already owns paging and the query key, so `reviews.tsx` calls
 * `reviews.api.ts` directly. What is here is the one mutation.
 */

/**
 * Records a verdict on one review.
 *
 * Invalidates `reviewKeys.lists()` on success — a prefix of every tab
 * `DataTableShell` queries under, so a moderated review leaves whichever tab
 * it was moderated from without a manual refresh, regardless of which tab
 * happens to be on screen (`reviews.keys.ts`).
 *
 * The `CUSTOMERS_REVIEW_STATUS_INVALID` case — someone else already
 * moderated this row — is **not** handled here. `errorMessage` still names
 * it (`reviewsRefusalFor`), but the "and refresh the queue" half of that
 * behaviour needs to close the modal too, which is a UI decision that
 * belongs to `components/verdict-modal`'s own call site, not this hook.
 */
export function useModerateReview(reviewId: string) {
  return useAppMutation({
    mutationFn: (input: ModerateReviewInput) =>
      api.moderateReview(reviewId, input),
    successMessage: (data) =>
      data.status === "published" ? "Review published." : "Review rejected.",
    errorMessage: reviewsRefusalFor,
    invalidateKeys: [reviewKeys.lists()],
  });
}
