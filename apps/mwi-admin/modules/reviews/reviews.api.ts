import { isPageOutOfRange } from "@/lib/pagination";

import { reviewsErrorStatus } from "./reviews.constants";
import * as fixtures from "./reviews.fixtures";
import type {
  ModerateReviewInput,
  ReviewModeration,
  ReviewStatus,
} from "./reviews.types";

/**
 * The reviews module's API layer — and its integration seam.
 *
 * Real signatures, stubbed bodies, same shape as `catalogue/stock/stock.api.ts`
 * and `orders/orders.api.ts`. Delete `reviews.fixtures.ts` in the same commit
 * that swaps these bodies (Phase 10).
 *
 * ## The out-of-range page, translated here and only here
 *
 * `customers`'s digest does not restate the out-of-range-page rule itself,
 * but the paginator behind it is the one project-wide behaviour every
 * paginated admin list shares (cross-cutting requirements → Pagination;
 * documented explicitly at `inventory` §9): an out-of-range `?page=` is a
 * plain `NOT_FOUND` (404), not an empty page. `lib/pagination.ts`'s
 * `isPageOutOfRange` is the one place that knows the rule; `listReviews`
 * applies it so `DataTableShell` never renders a failure screen over a queue
 * that has merely gotten shorter than a stale bookmark remembered it being.
 * This is a documented assumption for this endpoint specifically — see
 * `docs/AI.md`.
 */

/**
 * `GET /customers/admin/reviews/?status=` — paginated, **oldest first**
 * (`customers` "Endpoints"). `status` is one of the three tab values;
 * `reviews.tsx`'s tab sync is the only source of it in this module, and an
 * omitted value gets the endpoint's own default (`pending`) rather than
 * being invented client-side — `customers` "The two `?status=` filters
 * behave differently" is explicit that a bad value here is a
 * `VALIDATION_ERROR`, not a silent fallback, so this layer never guesses
 * one on the caller's behalf.
 *
 * ```ts
 * const { data, meta } = await api.get<ReviewModeration[]>(
 *   "/customers/admin/reviews/",
 *   { params: listParams({ page, pageSize, filters: { status } }) },
 * );
 * return { rows: data, total: meta.count };
 * ```
 */
export async function listReviews(input: {
  page?: number;
  pageSize?: number;
  status?: ReviewStatus;
}): Promise<{ rows: ReviewModeration[]; total: number }> {
  try {
    return await fixtures.listReviews(input);
  } catch (error) {
    if (isPageOutOfRange(reviewsErrorStatus(error), input.page)) {
      return { rows: [], total: 0 };
    }
    throw error;
  }
}

/**
 * `POST /customers/admin/reviews/<id>/moderate/` → the row with its new
 * `status`.
 *
 * `customers` "Review moderation": *"the write field is `approve` + `note`,
 * not `moderation_note`."* `moderation_note` is the **read** field on the
 * row — posting it in place of `approve` is a missing-required-field
 * `VALIDATION_ERROR`, so this layer never sends it, and `note` is omitted
 * entirely when blank rather than sent as an empty string (a `Textarea`
 * left untouched should not read as "the operator explicitly wrote
 * nothing").
 *
 * ```ts
 * const { data } = await api.post<ReviewModeration>(
 *   `/customers/admin/reviews/${reviewId}/moderate/`,
 *   { approve: input.approve, note: input.note || undefined },
 * );
 * return data;
 * ```
 */
export async function moderateReview(
  reviewId: string,
  input: ModerateReviewInput,
): Promise<ReviewModeration> {
  return fixtures.moderateReview(reviewId, input);
}
