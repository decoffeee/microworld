/**
 * The `customers` staff surface, typed from `docs/api-contracts/customers.md`
 * §4 (models) and §5 (enums) — the only authority on the shape.
 *
 * **Read-only oversight, plus block/restore.** §9: *"There is no admin edit
 * of a customer profile, and no admin view of a customer's wishlist or
 * reviews."* Nothing here models an update payload for the profile, a
 * wishlist row, or a review row — those types simply do not exist in this
 * module, on purpose.
 */

export type Gender = "male" | "female" | "other" | "unspecified";

export type PreferredChannel = "email" | "sms" | "phone";

/**
 * Eight values (§5). Only `product_viewed` and `product_searched` may be
 * *sent* by a client — the rest are recorded server-side, and this admin
 * surface never sends any of them; it only reads the timeline.
 * `order_placed` was reserved when this app shipped and is now emitted by
 * `orders`.
 */
export type ActivityEventType =
  | "product_viewed"
  | "product_searched"
  | "wishlist_added"
  | "wishlist_removed"
  | "review_submitted"
  | "consent_changed"
  | "login"
  | "order_placed";

/**
 * Not a wire value from the contract — this admin surface's own filter, and
 * the only two values `GET /customers/admin/?status=` actually validates.
 * §7/§9: any other value, and an omitted one, silently mean "all", so the
 * control offers exactly these two and nothing else ever reaches the wire.
 */
export type CustomerAccessFilter = "active" | "blocked";

export interface CustomerAdminRow {
  id: string;
  email: string;
  name: string;
  phone: string;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
}

/** Embedded on the detail — §4: "no separate admin address endpoint." */
export interface Address {
  id: string;
  label: string;
  recipient_name: string;
  phone: string;
  street: string;
  city: string;
  district: string;
  landmark: string;
  is_default_shipping: boolean;
  is_default_billing: boolean;
  created_at: string;
  updated_at: string;
}

export interface CustomerAdminDetail extends CustomerAdminRow {
  gender: Gender;
  /** Plain `YYYY-MM-DD`, not a timestamp (§4). */
  date_of_birth: string | null;
  newsletter_opt_in: boolean;
  marketing_opt_in: boolean;
  preferred_channel: PreferredChannel;
  /** Empty string when not blocked. There is no `blocked_at` (§4). */
  blocked_reason: string;
  addresses: Address[];
}

/**
 * One row of the activity timeline. Paginated, newest first, no filters
 * (§7). `metadata` is an open bag — see `customers.utils.ts`'s
 * `consentChangesFrom` for the one documented shape.
 */
export interface ActivityEventAdmin {
  id: string;
  event_type: ActivityEventType;
  product: string | null;
  product_name: string | null;
  search_query: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

// ─── Inputs ──────────────────────────────────────────────────────────────────

/** What the queue filters by. `?q=` covers name, email and phone — typo-tolerant on the name (§7). */
export interface CustomerListFilters {
  status?: CustomerAccessFilter;
  q?: string;
}

/** `reason` is required here and optional on restore — the pair is not symmetrical (§7). */
export interface BlockInput {
  reason: string;
}

export interface RestoreInput {
  reason?: string;
}
