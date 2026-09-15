/**
 * The stock module's public surface.
 *
 * The products module (Phase 4, sibling build) links each variant row to
 * `/catalogue/stock/<variantId>` — a plain `href`, not an import — so this
 * barrel does not need to export anything for that link to work. What is
 * exported here is for this module's own two routes and for whatever a
 * later module (`orders`, on a stock-affecting refund) turns out to need.
 */

export { ModuleStock } from "./stock";
export { ModuleStockLedger } from "./pages/ledger";

export { useCreateStockMovement, useVariantSummary } from "./stock.hooks";

export { lowStockKeys, stockMovementKeys } from "./stock.keys";

export {
  AVAILABILITY_TONES,
  REASON_TONES,
  stockErrorCode,
  stockErrorDetails,
  stockRefusalFor,
} from "./stock.constants";

export type { StockErrorCode } from "./stock.constants";

/*
  `Availability` is deliberately **not** re-exported here.

  Both this module and `catalogue/products` type `inventory`'s derived
  `availability` enum, because both render it — and the parent barrel cannot
  export one name twice. `products` is the public owner: it owns `VariantAdmin`,
  which is where the field lives on the contract.

  Nothing outside this module needs the type, so the duplicate stays internal
  rather than becoming a cross-module import between two siblings that are
  otherwise independent.
*/
export type {
  LowStockVariant,
  StockMovement,
  StockMovementFormValues,
  StockMovementPayload,
  StockReason,
  WritableStockReason,
} from "./stock.types";

/** Exposed for `modules/overview`, which counts low-stock variants via `meta.count`. */
export { listLowStockVariants } from "./stock.api";
