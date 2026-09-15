"use client";

import { useAppMutation } from "@peppermint/admin";
import { useQuery } from "@tanstack/react-query";

import * as api from "./stock.api";
import { stockRefusalFor } from "./stock.constants";
import { lowStockKeys, stockMovementKeys } from "./stock.keys";
import type { StockMovementFormValues } from "./stock.types";

/**
 * The stock module's data layer.
 *
 * ## Why the two paginated fetches are not wrapped in a hook here
 *
 * Unlike `taxonomy.hooks.ts`, most of this module's reads are paginated, and
 * `DataTableShell`'s own `queryGetFn` already owns paging, search-that-does-
 * not-exist, and the query key. Wrapping `listLowStockVariants` or
 * `listStockMovements` in a `useQuery` here would mean either duplicating
 * the shell's params or fighting its key — so the queue and the ledger call
 * `stock.api.ts` directly from their `queryGetFn`. What *is* here is the one
 * unpaginated read (`useVariantSummary`, for the ledger header) and every
 * mutation.
 */

/**
 * The variant a ledger route is about.
 *
 * See `stock.api.ts`'s docblock on `getVariantSummary` for why this has no
 * real endpoint behind it yet. `enabled` is off the id so a route still
 * mounting with an empty param never fires a lookup that would otherwise
 * read as "not found".
 */
export function useVariantSummary(variantId: string) {
  return useQuery({
    queryKey: lowStockKeys.detail(variantId),
    queryFn: () => api.getVariantSummary(variantId),
    enabled: Boolean(variantId),
  });
}

/**
 * Records one movement against one variant.
 *
 * Invalidates the ledger **and** the queue — `inventory` §8: `stock_cached`
 * updates in the same transaction as the movement, so a successful write may
 * move the variant across the low/out/in-stock boundary, and the queue has
 * to reflect that without a manual refresh.
 */
export function useCreateStockMovement(variantId: string) {
  return useAppMutation({
    mutationFn: (values: StockMovementFormValues) =>
      api.createStockMovement(variantId, values),
    successMessage: "Movement recorded.",
    errorMessage: stockRefusalFor,
    /*
      `lists()`, not `list({ variantId })`.

      React Query invalidates by **key prefix**, and the ledger's table is keyed
      `[...stockMovementKeys.lists(), variantId]` — a flat string segment,
      because `DataTableShell`'s `queryKey` only accepts strings. A params
      object at the same position is a *different* key, not a prefix of it, so
      invalidating `list({ variantId })` would match nothing and the ledger
      would keep showing the row it just added as absent.

      `lists()` is a prefix of every variant's ledger. Broader than strictly
      needed, and free: one ledger is mounted at a time.

      Both lists have to go. `stock_cached` changes in the same transaction as
      the movement (§7), so the variant may have just left the low-stock queue —
      and the queue is the screen the operator came from.
    */
    invalidateKeys: [
      stockMovementKeys.lists(),
      lowStockKeys.lists(),
      lowStockKeys.detail(variantId),
    ],
  });
}
