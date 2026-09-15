import type { BsDate } from "@/lib/types";

/**
 * The `orders` staff surface, typed from `docs/api-contracts/orders.md` §4 —
 * which is `orders/INTEGRATION.md` §4, the only authority on a payload shape.
 *
 * **This is a system of record, not a payment system.** No gateway, no online
 * capture, no webhooks. Money is tracked as facts a human types in.
 */

/** Eight values — these are the queue's tabs. */
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "return_requested"
  | "returned";

/**
 * Four values, **derived server-side from the payment facts. Never sent.**
 *
 * The derivation, in order (§5): net ≤ 0 with prior payments on a
 * cancelled/returned order → `refunded`; net ≤ 0 otherwise → `unpaid`; net <
 * `grand_total` → `partial`; else `paid`.
 *
 * The third rule is the one that surprises people: **adding a delivery fee
 * after full payment flips `paid` back to `partial`**, because `grand_total`
 * grew.
 */
export type PaymentStatus = "unpaid" | "partial" | "paid" | "refunded";

/** `online` only via checkout; `phone`/`walk_in` only via staff placement. */
export type OrderChannel = "online" | "phone" | "walk_in";

export type PaymentMethod = "cash" | "bank_transfer" | "cod" | "other";

/** `system` is **reserved with no producer yet** (v1.0.1). Render it defensively. */
export type TimelineActorType = "customer" | "staff" | "system";

/** A frozen snapshot taken at placement. Catalogue edits never touch it. */
export interface OrderItem {
  id: string;
  /** Still links to the live inventory variant. */
  variant: string;
  product_name: string;
  variant_suffix: string;
  sku: string;
  unit_price: string;
  quantity: number;
  line_total: string;
}

/**
 * One row of the customer-visible tracking timeline. **Oldest first.**
 *
 * Two rows are not what they look like:
 * - the **opening** row has an empty `from_status`;
 * - a row where **`from_status === to_status` is a delivery-fee change**, not a
 *   bogus transition.
 */
export interface TimelineEntry {
  from_status: OrderStatus | "";
  to_status: OrderStatus;
  actor_type: TimelineActorType;
  /** The username for a staff actor; the email for a customer. */
  actor_label: string;
  /** Carries transition reasons — **customer-visible**. */
  note: string;
  created_at: string;
  created_at_bs: BsDate | null;
}

export interface OrderAddress {
  label: string;
  recipient_name: string;
  phone: string;
  street: string;
  city: string;
  district: string;
  landmark: string;
}

/** Append-only. **A negative `amount` is a refund.** */
export interface PaymentRecord {
  id: string;
  amount: string;
  method: PaymentMethod;
  reference: string;
  recorded_by_username: string | null;
  created_at: string;
}

export interface OrderAdminRow {
  id: string;
  /** `MW-<year>-<six digits>`. **A search term, not an address** (§9). */
  order_number: string;
  status: OrderStatus;
  payment_status: PaymentStatus;
  grand_total: string;
  item_count: number;
  placed_at: string;
  placed_at_bs: BsDate;
  customer: string;
  customer_email: string;
  customer_name: string;
  channel: OrderChannel;
}

export interface OrderAdminDetail extends OrderAdminRow {
  /** The placement-time snapshot. */
  shipping_address: OrderAddress;
  /** **Always null today** — "same as shipping" (§9). */
  billing_address: OrderAddress | null;
  subtotal: string;
  /**
   * The extracted **13/113 share of `subtotal`** — an informational invoice
   * line, **not tax accounting**, and **not added to `grand_total`**.
   */
  vat_amount: string;
  delivery_fee: string;
  customer_note: string;
  delivered_at: string | null;
  delivered_at_bs: BsDate | null;
  /**
   * Stamped on entering `cancelled` or `returned`.
   *
   * **Absent from the §4 model list** even though v1.0.1's Change History added
   * it and §7's transition side effects stamp it. Present in the response;
   * reported as open question 39.
   */
  closed_at: string | null;
  closed_at_bs: BsDate | null;
  items: OrderItem[];
  timeline: TimelineEntry[];
  /** The net sum of payment facts, as a decimal string. */
  amount_paid: string;
  /** Serializes here but has **no API write path** (§9). Read-only. */
  staff_note: string;
  /** **null for online (customer-placed) orders** → render "Customer". */
  placed_by_username: string | null;
  /** **Oldest first** — the right order for a ledger. */
  payments: PaymentRecord[];
}

// ─── Inputs ──────────────────────────────────────────────────────────────────

export interface TransitionInput {
  to_status: OrderStatus;
  /** ≤ 255, and **customer-visible**. */
  note?: string;
}

export interface FeeInput {
  /** ≥ 0, a decimal string. */
  delivery_fee: string;
  /** ≤ 255, and **customer-visible**. */
  note?: string;
}

export interface PaymentInput {
  /** ≠ 0. **Negative is a refund.** A decimal string. */
  amount: string;
  method: PaymentMethod;
  /** ≤ 100 — a deposit slip number and the like. */
  reference?: string;
}

/** An inline snapshot staff type. The address book is **not** consulted. */
export interface AddressPayload {
  recipient_name: string;
  phone: string;
  street: string;
  city: string;
  district: string;
  label?: string;
  landmark?: string;
}

export interface PlaceInput {
  customer: string;
  /** **`online` is rejected** — checkout-only. */
  channel: "phone" | "walk_in";
  items: { variant: string; quantity: number }[];
  shipping_address: AddressPayload;
  customer_note?: string;
}

/** What the queue filters by. Both status params are **validated** server-side. */
export interface OrderQueueFilters {
  status?: OrderStatus;
  payment_status?: PaymentStatus;
  q?: string;
}

// ─── Form value shapes ───────────────────────────────────────────────────────

/** One chosen line on the placement form, with enough to render it back. */
export interface DraftItem {
  variant: string;
  product_name: string;
  variant_suffix: string;
  sku: string;
  unit_price: string;
  /** 1–20 (§7). The stepper clamps. */
  quantity: number;
}

export interface PlaceFormValues extends Record<string, unknown> {
  customer: string;
  channel: "phone" | "walk_in";
  items: DraftItem[];
  recipient_name: string;
  phone: string;
  street: string;
  city: string;
  district: string;
  landmark: string;
  label: string;
  customer_note: string;
}

export interface TransitionFormValues extends Record<string, unknown> {
  note: string;
}

export interface FeeFormValues extends Record<string, unknown> {
  delivery_fee: number | "";
  note: string;
}

export interface PaymentFormValues extends Record<string, unknown> {
  /** Always a positive magnitude. `direction` decides the sign on submit. */
  amount: number | "";
  direction: "in" | "out";
  method: PaymentMethod;
  reference: string;
}

/** A customer, as the placement form's picker needs them. */
export interface CustomerOption {
  id: string;
  name: string;
  email: string;
  phone: string;
}

/** A variant, as the add-item modal needs it. */
export interface VariantOption {
  variant: string;
  product_name: string;
  variant_suffix: string;
  sku: string;
  unit_price: string;
  stock_cached: number;
}
