/**
 * Stock, typed from `docs/api-contracts/inventory.md` §4 (models) and §8
 * (the stock endpoints) — the only authority on the shape. Mirrors
 * `taxonomy.types.ts`'s and `products.types.ts`'s structure.
 *
 * ## The one shape this file has to invent, and why
 *
 * `VariantAdmin` (§4) carries no product back-reference, and §8's three
 * stock endpoints do not include a single-variant GET. Both stock screens
 * need one anyway: the low-stock queue's Product column, and the ledger's
 * header (product · suffix · sku · on hand · threshold · availability),
 * which a standalone `/catalogue/stock/<variantId>` link has to render from
 * nothing but the id in the URL. `LowStockVariant` below is the shape both
 * screens are typed against — a documented assumption, not a fact read off
 * the contract. See `docs/AI.md`, risk 1, and `stock.api.ts`'s docblock on
 * `getVariantSummary`.
 */

export type Availability = "in_stock" | "low_stock" | "out_of_stock";

/**
 * Six values on the wire; the HTTP write API accepts four.
 *
 * `sale` and `cancellation_return` are order-driven and rejected by
 * `POST .../stock-movements/` (`inventory` §8) — never offered in the
 * movement form, only ever read on the ledger.
 */
export type StockReason =
  | "initial"
  | "goods_received"
  | "correction"
  | "damage"
  | "sale"
  | "cancellation_return";

/** The four reasons `POST .../stock-movements/` actually accepts. */
export type WritableStockReason = Extract<
  StockReason,
  "initial" | "goods_received" | "correction" | "damage"
>;

export interface StockMovement {
  id: string;
  /** SIGNED. Negative on a correction or damage that removed stock. Never 0. */
  quantity: number;
  reason: StockReason;
  reference: string;
  note: string;
  /** `null` on an order-driven (system) row. Render "System", never blank. */
  created_by_username: string | null;
  created_at: string;
}

/**
 * A variant as the low-stock queue and the ledger header need it — see the
 * module docblock above for why this is not `VariantAdmin` verbatim.
 */
export interface LowStockVariant {
  id: string;
  sku: string;
  name_suffix: string;
  /** Derived. Starts at 0; changes only through a stock movement. */
  stock_cached: number;
  low_stock_threshold: number;
  /** Derived from `stock_cached` vs `low_stock_threshold`. Never in a form. */
  availability: Availability;
  /**
   * Added by us, **not by the contract** — `inventory` §4's `VariantAdmin`
   * carries no product back-reference. Both stock screens need one: a queue of
   * bare suffixes and SKUs is unreadable, and the ledger header is about a
   * product somebody can name. Open question 44.
   */
  product_id: string;
  product_name: string;
}

/** What `POST /variants/<id>/stock-movements/` actually receives. */
export interface StockMovementPayload {
  quantity: number;
  reason: WritableStockReason;
  reference: string;
  note: string;
}

// ─── Form value shapes ───────────────────────────────────────────────────────
//
// Extends `Record<string, unknown>` — `FormWrapper`'s generic constraint,
// and the one place the repo's no-index-signature rule gives way, same as
// `taxonomy.types.ts` and `products.types.ts`.

/**
 * The movement modal's values.
 *
 * `direction` only matters for `correction`/`damage` — see
 * `stock.constants.ts`'s `reasonTakesDirection` for the control this drives.
 * `magnitude` is always a positive count; the sign is applied at the API
 * boundary (`stock.utils.ts`'s `signedQuantity`), never typed directly. A
 * bare signed field is how a stock-take becomes a write-off.
 */
export interface StockMovementFormValues extends Record<string, unknown> {
  reason: WritableStockReason;
  direction: "add" | "remove";
  magnitude: number | "";
  reference: string;
  note: string;
}
