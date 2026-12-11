/**
 * Stock, typed from `docs/api-contracts/inventory.md` §4 (models) and §8
 * (the stock endpoints) at contract 1.16.1 — the only authority on the shape.
 * Mirrors `taxonomy.types.ts`'s and `products.types.ts`'s structure.
 *
 * `VariantAdmin` carries `product_id`/`product_name` on every read since
 * 1.3.0, and `GET /variants/<id>/` exists, so both stock screens read the
 * contract's own variant shape — nothing here is invented.
 */

export type Availability = "in_stock" | "low_stock" | "out_of_stock";

/**
 * Six values on the wire; the HTTP write API accepts four.
 *
 * `sale` and `cancellation_return` are order-driven and rejected by
 * `POST .../stock-movements/` (`inventory` §8) — never offered in the
 * movement form. All six are valid as the ledger's `?reason=` filter.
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
  /**
   * Stock on hand right after this row — correct on any page and under any
   * filter. Rendered as a column; never computed client-side.
   */
  balance_after: number;
  reason: StockReason;
  reference: string;
  note: string;
  /** `null` on an order-driven (system) row. Render "System", never blank. */
  created_by_username: string | null;
  created_at: string;
}

/** `inventory` §4 `VariantCoordinate` — the read shape of a variant's axes. */
export interface StockVariantCoordinate {
  attribute_id: string;
  attribute_name: string;
  value_id: string;
  value: string;
}

/**
 * `inventory` §4 `VariantAdmin`, verbatim. The low-stock queue, the ledger
 * header and `GET /variants/<id>/` all return this one shape.
 */
export interface StockVariant {
  id: string;
  product_id: string;
  product_name: string;
  sku: string;
  name_suffix: string;
  /** Decimal string. */
  price: string;
  compare_at_price: string | null;
  cost_price: string | null;
  /** Derived. Starts at 0; changes only through a stock movement. */
  stock_cached: number;
  low_stock_threshold: number;
  /** Derived from `stock_cached` vs `low_stock_threshold`. Never in a form. */
  availability: Availability;
  is_default: boolean;
  is_active: boolean;
  barcode: string;
  weight_grams: number | null;
  coordinates: StockVariantCoordinate[];
  created_at: string;
  updated_at: string;
}

/**
 * Kept as the module's public name (the overview and the barrel import it);
 * it is `VariantAdmin` — the queue returns the same shape as any variant read.
 */
export type LowStockVariant = StockVariant;

/** What `POST /variants/<id>/stock-movements/` actually receives. */
export interface StockMovementPayload {
  quantity: number;
  reason: WritableStockReason;
  reference: string;
  note: string;
}

/**
 * The ledger's filter controls' own state. Dates are `YYYY-MM-DD` Gregorian
 * strings naming **Nepal-time calendar days**, `""` when unset.
 */
export interface StockLedgerFilterState {
  reason: StockReason | "";
  dateFrom: string;
  dateTo: string;
}

/**
 * The params `GET .../stock-movements/` accepts, once a filter is set. A
 * `type`, not an `interface`, so it is assignable to `PageRequest.filters`'s
 * `Record<string, unknown>`.
 */
export type StockMovementQueryFilters = {
  reason?: StockReason;
  date_from?: string;
  date_to?: string;
};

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
