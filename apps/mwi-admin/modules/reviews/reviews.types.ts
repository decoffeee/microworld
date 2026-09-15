/**
 * Reviews, typed from `docs/api-contracts/customers.md` — "Models" and
 * "Review moderation" — the only authority on this shape. Mirrors
 * `catalogue/stock/stock.types.ts`'s structure.
 */

export type ReviewStatus = "pending" | "published" | "rejected";

/**
 * The moderation queue's row.
 *
 * `customers` "Models": *"note: no `updated_at`, unlike the owner's view."*
 * `moderation_note` is the **read** field — the write field is `note`, and
 * it only ever reaches the customer on rejection (`customers`
 * "Review moderation" §9 cross-reference). See `ModerateReviewInput` below.
 */
export interface ReviewModeration {
  id: string;
  customer_email: string;
  customer_name: string;
  product: string;
  product_name: string;
  rating: number;
  title: string;
  body: string;
  status: ReviewStatus;
  is_edited: boolean;
  moderation_note: string;
  created_at: string;
}

/**
 * What the verdict modal sends, once the API layer maps it onto the wire
 * shape `customers` "Review moderation" documents: *"the write field is
 * `approve` + `note`, not `moderation_note`."*
 *
 * `approve` is not a value the operator types — it is which of the two peer
 * buttons was pressed (`components/verdict-modal`) — but it travels with the
 * note from here on, since both `reviews.api.ts` and `reviews.fixtures.ts`
 * need it as one payload.
 */
export interface ModerateReviewInput {
  approve: boolean;
  note: string;
}
