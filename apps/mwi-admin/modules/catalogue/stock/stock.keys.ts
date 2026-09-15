import { createQueryKeys } from "@peppermint/admin";

/**
 * Two factories — array form only, same reasoning as `taxonomy.keys.ts`.
 *
 * They invalidate independently in every direction except one: recording a
 * movement changes `stock_cached` in the same transaction (`inventory`
 * §8), so a successful write has to invalidate **both** — the ledger just
 * grew a row, and the variant may have just left or entered the low-stock
 * queue. `stock.hooks.ts`'s `useCreateStockMovement` does exactly that.
 */
export const lowStockKeys = createQueryKeys("low-stock-variants");
export const stockMovementKeys = createQueryKeys("stock-movements");
