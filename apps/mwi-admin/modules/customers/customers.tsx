"use client";

import Link from "next/link";
import { useState } from "react";

import {
  DataTableShell,
  ModuleErrorBoundary,
  useTableStore,
} from "@peppermint/admin";
import { Select, VisuallyHidden } from "@peppermint/ui";
import "@peppermint/ui/styles/datatable.css";

import { DEFAULT_PAGE_SIZE } from "@/lib/pagination";

import * as api from "./customers.api";
import { CUSTOMER_COLUMNS } from "./customers.columns";
import {
  CUSTOMERS_HEADING,
  CUSTOMERS_LEAD,
  STATUS_FILTER_OPTIONS,
} from "./customers.constants";
import { customerKeys } from "./customers.keys";
import type {
  CustomerAccessFilter,
  CustomerAdminRow,
  CustomerListFilters,
} from "./customers.types";

/**
 * `/customers` — read-only oversight of every shopper account.
 *
 * **The question:** who is this shopper, and should they still be able to
 * buy?
 *
 * ## Read-only, so no `basePath`
 *
 * `customers` §9: no admin edit of a profile, no admin create. There is
 * nowhere for Add to go and nothing for a bulk Edit to open, so this shell
 * carries `disableActions` (no selection, no bulk bar) and
 * `disableCreateButton` rather than a `basePath` that would quietly wire an
 * Add button to a `/customers/new` route that does not exist. The one act
 * this list offers — opening a profile — is the `name` cell's own link,
 * same as `order_number` on `orders.columns.tsx`.
 *
 * ## The status filter is not a column filter, and not a tab strip
 *
 * `decisions.md` §6: `statusColumn`/`booleanColumn` send the accessor
 * verbatim as the query param, and this backend wants `?status=` —
 * `is_active` would ask for `?is_active=true`, which the server silently
 * ignores. So `Access` (`is_active`) stays a plain `booleanColumn` with no
 * filter, and a hand-built `Select` drives `forceFilters` instead.
 *
 * It offers **exactly two values.** §7/§9: `?status=` is not validated —
 * any other value, and an omitted one, silently mean "all". A free-text
 * search-style filter would fail open and read as broken, which is why this
 * is a closed `Select`, not a text filter and not a third "blocked-ish"
 * option.
 *
 * `StatusFilter` is rendered through `headerRight`, inside the shell's own
 * `DataTableWrapper` context (`DataTableShell.md`, "Context"), so it can
 * reach `useTableStore` and reset the page to 1 on every change — `forceFilters`
 * changing does bust the query cache (`DataTableWrapper` stringifies it into
 * the key), but nothing resets the table's own page number, and a filter
 * that narrows the result out from under page 3 would otherwise read as
 * broken rather than as a new view.
 *
 * ## No tabs, and no sort
 *
 * The requirements doc is explicit: no tab strip here, unlike `orders`. And
 * §7 leaves the list's order unspecified — treated as fixed server order, so
 * no column is `sortable`.
 *
 * ### Output contract
 *
 * Loading, empty, no-results, paging, search and request-failed are the
 * shell's. Permission-denied is N/A: any `is_staff` account reaches this
 * endpoint (`customers` §9, open question 6).
 */
export function ModuleCustomers() {
  const [status, setStatus] = useState<CustomerAccessFilter | "">("");

  return (
    <ModuleErrorBoundary moduleName="Customers">
      <VisuallyHidden component="h1">Customers</VisuallyHidden>
      <DataTableShell<CustomerAdminRow>
        columns={CUSTOMER_COLUMNS}
        dataKey="rows"
        defaultPageSize={DEFAULT_PAGE_SIZE}
        disableActions
        disableCreateButton
        enableServerQuery
        forceFilters={status ? { status } : undefined}
        headerRight={<StatusFilter onChange={setStatus} value={status} />}
        linkComponent={Link}
        moduleInfo={{
          name: "customers",
          label: CUSTOMERS_HEADING,
          description: CUSTOMERS_LEAD,
        }}
        paginationKey="meta"
        queryGetFn={async (params) => {
          const filters = (params?.filters ?? {}) as CustomerListFilters;
          const { rows, total } = await api.listCustomers(
            params?.page ?? 1,
            params?.pageSize ?? DEFAULT_PAGE_SIZE,
            {
              status: filters.status,
              q: params?.search?.trim() || undefined,
            },
          );
          return { rows, meta: { total } };
        }}
        queryKey={customerKeys.lists()}
        searchPlaceholder="Name, email or phone"
        // What `?q=` actually covers, and its one quirk: typo tolerance
        // applies to the name only, not the email or phone.
        searchScopeLabel="the customer's name (typo-tolerant), email and phone"
      />
    </ModuleErrorBoundary>
  );
}

function StatusFilter({
  onChange,
  value,
}: {
  onChange: (next: CustomerAccessFilter | "") => void;
  value: CustomerAccessFilter | "";
}) {
  const useTable = useTableStore();
  const setPage = useTable((state) => state.setPage);

  return (
    <Select
      aria-label="Filter by access"
      clearable
      data={STATUS_FILTER_OPTIONS}
      onChange={(next) => {
        onChange((next as CustomerAccessFilter | null) ?? "");
        setPage(1);
      }}
      placeholder="All customers"
      size="xs"
      value={value || null}
      w={160}
    />
  );
}

export default ModuleCustomers;
