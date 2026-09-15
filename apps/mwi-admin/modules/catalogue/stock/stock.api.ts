import { api } from "@/lib/api";
import type { ApiResponse } from "@/lib/api";
import { isPageOutOfRange, listParams, toQuery } from "@/lib/pagination";

import { stockErrorStatus } from "./stock.constants";
import * as fixtures from "./stock.fixtures";
import { signedQuantity } from "./stock.utils";
import type {
  LowStockVariant,
  StockMovement,
  StockMovementFormValues,
} from "./stock.types";

/**
 * The stock module's API layer — and its integration seam.
 *
 * Real signatures, real calls against `@/lib/api`, same shape as
 * `taxonomy.api.ts` and `products.api.ts`. `stock.fixtures.ts` survived the
 * cutover for one reason only — the next section.
 *
 * ## `getVariantSummary` has no real endpoint behind it
 *
 * `inventory` §8 lists exactly three stock endpoints, and none of them is a
 * single-variant GET. The ledger route (`/catalogue/stock/<variantId>`) is a
 * confirmed deep-link surface (`decisions.md` §2 — *"the thing one operator
 * sends another"*) that has to render its header — product, suffix, sku, on
 * hand, threshold, availability — from nothing but the id in the URL. The
 * low-stock queue is not a safe source for that: a variant leaves it the
 * moment a movement brings stock back above threshold, which is exactly the
 * case a shared link is most likely to be opened for. This function is that
 * gap made explicit rather than hidden behind a plausible-looking call — see
 * `docs/AI.md`, risk 1. It needs either a real endpoint or a different data
 * path; it cannot be "whatever `listLowStockVariants` already fetched",
 * because that set does not contain the variant most of the time this route
 * is opened. **The cutover left it fixture-backed** — open question 43 is
 * still open, and inventing a plausible path here would have hidden that.
 * It is the one call in this file that does not reach the network, and
 * `stock.fixtures.ts` is kept on disk for it alone.
 *
 * ## The out-of-range page, translated here and only here
 *
 * `inventory` §9: an out-of-range `?page=` is a plain `NOT_FOUND` (404) —
 * DRF paginator behaviour, not a real error. `lib/pagination.ts`'s
 * `isPageOutOfRange` is the one place that knows the rule (a 404 on a page
 * above 1); both paginated fetches below apply it so `DataTableShell` never
 * has to render a failure screen over a list that has merely gotten shorter
 * than a stale bookmark or a colleague's edit remembered it being.
 */

/**
 * `GET /inventory/variants/low-stock/` — paginated, **lowest stock first**,
 * server-ordered with no param. Active variants of published products only.
 */
export async function listLowStockVariants(input: {
  page?: number;
  pageSize?: number;
}): Promise<{ rows: LowStockVariant[]; total: number }> {
  try {
    const response = (await api.get<LowStockVariant[]>(
      "/inventory/variants/low-stock/",
      { params: toQuery(listParams(input)) },
    )) as ApiResponse<LowStockVariant[]>;
    const rows = response.data ?? [];
    return { rows, total: response.meta?.count ?? rows.length };
  } catch (error) {
    if (isPageOutOfRange(stockErrorStatus(error), input.page)) {
      return { rows: [], total: 0 };
    }
    throw error;
  }
}

/**
 * No documented endpoint — see the module docblock above. Resolves `null`
 * for an unknown id rather than rejecting, so a bad or stale link renders a
 * not-found state instead of a thrown error.
 */
export async function getVariantSummary(
  variantId: string,
): Promise<LowStockVariant | null> {
  return fixtures.getVariantSummary(variantId);
}

/**
 * `GET /inventory/variants/<id>/stock-movements/` — paginated, **newest
 * first**. No filters, no ordering param (`inventory` §8).
 */
export async function listStockMovements(
  variantId: string,
  input: { page?: number; pageSize?: number },
): Promise<{ rows: StockMovement[]; total: number }> {
  try {
    const response = (await api.get<StockMovement[]>(
      `/inventory/variants/${variantId}/stock-movements/`,
      { params: toQuery(listParams(input)) },
    )) as ApiResponse<StockMovement[]>;
    const rows = response.data ?? [];
    return { rows, total: response.meta?.count ?? rows.length };
  } catch (error) {
    if (isPageOutOfRange(stockErrorStatus(error), input.page)) {
      return { rows: [], total: 0 };
    }
    throw error;
  }
}

/**
 * `POST /inventory/variants/<id>/stock-movements/` → **201**.
 *
 * `values.direction` never reaches the wire — it exists only to make the
 * sign an explicit choice in the form (`stock.constants.ts`'s
 * `reasonTakesDirection`). This layer is the one place `signedQuantity`
 * runs, so a bare `quantity` is always what the form's four fields actually
 * mean.
 */
export async function createStockMovement(
  variantId: string,
  values: StockMovementFormValues,
): Promise<StockMovement> {
  const { data } = await api.post<StockMovement>(
    `/inventory/variants/${variantId}/stock-movements/`,
    {
      quantity: signedQuantity(values),
      reason: values.reason,
      reference: values.reference,
      note: values.note,
    },
  );
  return data;
}
