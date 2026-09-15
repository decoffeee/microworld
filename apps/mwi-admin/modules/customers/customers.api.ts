import { isPageOutOfRange, listParams } from "@/lib/pagination";

import { customersErrorCode } from "./customers.constants";
import * as fixtures from "./customers.fixtures";
import type {
  ActivityEventAdmin,
  BlockInput,
  CustomerAdminDetail,
  CustomerAdminRow,
  CustomerListFilters,
  RestoreInput,
} from "./customers.types";

/**
 * The customers module's API layer — and its integration seam.
 *
 * Real signatures, stubbed bodies, same shape as `orders.api.ts` and
 * `stock.api.ts`. **Delete `customers.fixtures.ts` in the same commit that
 * swaps these bodies** (Phase 10).
 *
 * ## Two out-of-range 404s are translated here, not at the call site
 *
 * Both `listCustomers` and `listActivity` are paginated, and both share the
 * same DRF paginator quirk every other list in this app hits: an
 * out-of-range `?page=` is a plain `NOT_FOUND`, not an empty page
 * (`inventory` §9). Translating it *here* — the way `stock.api.ts` does,
 * rather than in a wrapping hook the way `orders.hooks.ts` does — means
 * `customers.tsx` and the profile's activity table can pass their
 * `queryGetFn` straight through to these functions with no extra layer, and
 * the out-of-range case looks to `DataTableShell` exactly like a page that
 * came back short.
 */

function statusOf(error: unknown): number | undefined {
  const shape = error as { response?: { status?: number } } | null | undefined;
  if (shape?.response?.status) return shape.response.status;
  return customersErrorCode(error) === "NOT_FOUND" ? 404 : undefined;
}

/**
 * `GET /customers/admin/` — paginated. §7: newest? is unspecified, so this
 * is treated as **server order** and no column here is ever `sortable`.
 *
 * ```ts
 * const response = (await api.get<CustomerAdminList[]>("/customers/admin/", {
 *   params: toQuery(listParams({ page, pageSize, filters })),
 * })) as ApiResponse<CustomerAdminList[]>;
 * return { rows: response.data ?? [], total: response.meta?.count ?? 0 };
 * ```
 *
 * `filters.status` must be exactly `"active"` or `"blocked"`, or omitted —
 * §7/§9: any other value **fails open into "all"**, which is why
 * `CustomerAccessFilter` has no third option and nothing upstream can widen
 * it to a free-text field.
 */
export async function listCustomers(
  page: number,
  pageSize: number,
  filters: CustomerListFilters,
): Promise<{ rows: CustomerAdminRow[]; total: number }> {
  try {
    const params = listParams({ page, pageSize, filters: { ...filters } });
    return await fixtures.listCustomers(params);
  } catch (error) {
    if (isPageOutOfRange(statusOf(error), page)) return { rows: [], total: 0 };
    throw error;
  }
}

/**
 * `GET /customers/admin/<id>/`
 *
 * ```ts
 * const { data } = await api.get<CustomerAdminDetail>(
 *   `/customers/admin/${id}/`,
 * );
 * return data;
 * ```
 */
export async function getCustomer(id: string): Promise<CustomerAdminDetail> {
  return fixtures.getCustomer(id);
}

/**
 * `POST /customers/admin/<id>/block/` → **the full refreshed
 * `CustomerAdminDetail`** — re-render from the response, no follow-up GET
 * (§7). `reason` is **required**, ≤ 255.
 *
 * ```ts
 * const { data } = await api.post<CustomerAdminDetail>(
 *   `/customers/admin/${id}/block/`,
 *   input,
 * );
 * return data;
 * ```
 *
 * §7's side effects, stated on screen before the press
 * (`customers.constants.ts`'s `BLOCK_CONSEQUENCE`): every live session is
 * revoked within seconds, and the reason is stored.
 * `CUSTOMERS_CUSTOMER_ALREADY_BLOCKED` means someone already moved this
 * record — refresh, don't retry.
 */
export async function blockCustomer(
  id: string,
  input: BlockInput,
): Promise<CustomerAdminDetail> {
  return fixtures.blockCustomer(id, input);
}

/**
 * `POST /customers/admin/<id>/restore/` → **the full refreshed
 * `CustomerAdminDetail`** (§7). `reason` is **optional** here — unlike
 * block, restore is not symmetrical.
 *
 * ```ts
 * const { data } = await api.post<CustomerAdminDetail>(
 *   `/customers/admin/${id}/restore/`,
 *   input,
 * );
 * return data;
 * ```
 *
 * §7's side effects (`RESTORE_CONSEQUENCE`): clears the block reason *and*
 * any login-lockout state, but does **not** resurrect sessions — the
 * customer signs in fresh. `CUSTOMERS_CUSTOMER_NOT_BLOCKED` means the same
 * "someone already moved this" refresh as the block side.
 */
export async function restoreCustomer(
  id: string,
  input: RestoreInput,
): Promise<CustomerAdminDetail> {
  return fixtures.restoreCustomer(id, input);
}

/**
 * `GET /customers/admin/<id>/activity/` — paginated, **newest first**, no
 * filters (§7).
 *
 * ```ts
 * const response = (await api.get<ActivityEventAdmin[]>(
 *   `/customers/admin/${id}/activity/`,
 *   { params: toQuery(listParams({ page, pageSize })) },
 * )) as ApiResponse<ActivityEventAdmin[]>;
 * return { rows: response.data ?? [], total: response.meta?.count ?? 0 };
 * ```
 */
export async function listActivity(
  id: string,
  page: number,
  pageSize: number,
): Promise<{ rows: ActivityEventAdmin[]; total: number }> {
  try {
    const params = listParams({ page, pageSize });
    return await fixtures.listActivity(id, params);
  } catch (error) {
    if (isPageOutOfRange(statusOf(error), page)) return { rows: [], total: 0 };
    throw error;
  }
}
