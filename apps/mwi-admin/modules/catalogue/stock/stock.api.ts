import { api } from "@/lib/api";
import type { ApiResponse } from "@/lib/api";
import { isPageOutOfRange, listParams, toQuery } from "@/lib/pagination";

import { stockErrorStatus } from "./stock.constants";
import { signedQuantity } from "./stock.utils";
import type {
  LowStockVariant,
  StockMovement,
  StockMovementFormValues,
  StockMovementQueryFilters,
  StockVariant,
} from "./stock.types";

/**
 * The stock module's API layer — every function reaches the network, at
 * contract 1.16.1, through `@/lib/api`.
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
 * Rows are full `VariantAdmin`s.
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
 * `GET /inventory/variants/<id>/` — the ledger header's deep-link source
 * (`inventory` §8: a variant-scoped screen renders from the id alone).
 *
 * Resolves `null` on a 404 so a bad or stale link renders a not-found state
 * instead of a thrown error; every other failure still rejects.
 */
export async function getVariantSummary(
  variantId: string,
): Promise<StockVariant | null> {
  try {
    const { data } = await api.get<StockVariant>(
      `/inventory/variants/${variantId}/`,
    );
    return data;
  } catch (error) {
    if (stockErrorStatus(error) === 404) return null;
    throw error;
  }
}

/**
 * `GET /inventory/variants/<id>/stock-movements/` — paginated, **newest
 * first**, no ordering param. Filters (`inventory` §8): `reason` (any of the
 * six), `date_from` / `date_to` — `YYYY-MM-DD`, inclusive, **Nepal-time
 * days**, sent exactly as picked. An unknown reason, a bad date or an
 * inverted range is `VALIDATION_ERROR`; the filter bar prevents all three.
 */
export async function listStockMovements(
  variantId: string,
  input: {
    page?: number;
    pageSize?: number;
    filters?: StockMovementQueryFilters;
  },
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
