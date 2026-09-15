"use client";

import { DataTableShell } from "@peppermint/admin";
import "@peppermint/ui/styles/datatable.css";

import { DEFAULT_PAGE_SIZE } from "@/lib/pagination";

import * as api from "../../policy.api";
import { CHANGELOG_COLUMNS } from "../../policy.columns";
import { policyChangelogKeys } from "../../policy.keys";
import type { PolicyChangeLog } from "../../policy.types";

import type { ChangeLogTabProps } from "./change-log-tab.types";

/**
 * `GET /policy/endpoints/<key>/changelog/` — the Change log tab, and the
 * **only** paginated sub-resource on the whole endpoint-detail page
 * (`policy_engine` §"Versions and the changelog"). That is what makes
 * `DataTableShell` the right fit here and nowhere else in this module — a
 * tree and a two-section dependency panel are not tables, but an
 * append-only, paginated log is exactly what the shell already owns.
 *
 * `disableActions` — nothing here is selectable or actionable; the log is a
 * read surface, and a checkbox column that leads nowhere is a lever that does
 * nothing (`contained-multi-page.md`'s own phrase for this).
 *
 * ### Output contract
 *
 * The shell owns loading (skeleton rows), empty ("no entries"), request-failed
 * (inline + retry) and the out-of-range-page fallback to page 1 — the same
 * `isPageOutOfRange` pattern `customers.api.ts` uses, applied by
 * `policy.api.ts`'s `getEndpointChangelog`. Permission-denied is N/A.
 * Read-only throughout — there is no row action.
 */
export function ChangeLogTab({ permissionKey }: ChangeLogTabProps) {
  return (
    <DataTableShell<PolicyChangeLog>
      columns={CHANGELOG_COLUMNS}
      dataKey="rows"
      defaultPageSize={DEFAULT_PAGE_SIZE}
      disableActions
      enableServerQuery
      hideToolbar
      moduleInfo={{ name: "policy-changelog", label: "Change log" }}
      paginationKey="meta"
      queryGetFn={async (queryParams) => {
        const { rows, total } = await api.getEndpointChangelog(
          permissionKey,
          queryParams?.page ?? 1,
          queryParams?.pageSize ?? DEFAULT_PAGE_SIZE,
        );
        return { rows, meta: { total } };
      }}
      // Flat array, not `.detail(permissionKey)` — `DataTableShellProps.queryKey`
      // is `string | readonly string[]`, the same constraint `customers.tsx`'s
      // activity table and `catalogue/stock`'s ledger both work around.
      queryKey={[...policyChangelogKeys.lists(), permissionKey]}
    />
  );
}
