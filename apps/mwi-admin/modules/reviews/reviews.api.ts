import { api } from "@/lib/api";
import type { ApiResponse } from "@/lib/api";
import { isPageOutOfRange, listParams, toQuery } from "@/lib/pagination";

import { reviewsErrorStatus } from "./reviews.constants";
import type {
  ModerateReviewInput,
  ReviewModeration,
  ReviewStatus,
} from "./reviews.types";

/**
 * The reviews module's API layer.
 *
 * Real signatures over real requests, the same shape as
 * `catalogue/stock/stock.api.ts` and `orders/orders.api.ts`.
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
 * one on the caller's behalf. `toQuery` drops the key entirely when it is
 * unset, because `?status=` is itself a value to DRF.
 */
export async function listReviews(input: {
  page?: number;
  pageSize?: number;
  status?: ReviewStatus;
}): Promise<{ rows: ReviewModeration[]; total: number }> {
  try {
    const params = listParams({
      page: input.page,
      pageSize: input.pageSize,
      filters: { status: input.status },
    });
    const response = (await api.get<ReviewModeration[]>(
      "/customers/admin/reviews/",
      { params: toQuery(params) },
    )) as ApiResponse<ReviewModeration[]>;
    return { rows: response.data ?? [], total: response.meta?.count ?? 0 };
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
 */
export async function moderateReview(
  reviewId: string,
  input: ModerateReviewInput,
): Promise<ReviewModeration> {
  const { data } = await api.post<ReviewModeration>(
    `/customers/admin/reviews/${reviewId}/moderate/`,
    { approve: input.approve, note: input.note || undefined },
  );
  return data;
}
