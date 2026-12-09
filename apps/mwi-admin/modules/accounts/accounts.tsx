"use client";

import { useMemo, useState } from "react";

import { DataTableShell, ModuleErrorBoundary } from "@peppermint/admin";
import { Button, VisuallyHidden } from "@peppermint/ui";
import { PlusIcon } from "@peppermint/ui/icons";
import "@peppermint/ui/styles/datatable.css";

import { DEFAULT_PAGE_SIZE } from "@/lib/pagination";
import { useIsSuperadmin } from "@/lib/superadmin";
import { useAuthStore } from "@/stores/authStore";

import * as api from "./accounts.api";
import { buildAccountColumns } from "./accounts.columns";
import { ACCOUNTS_HEADING, ACCOUNTS_LEAD } from "./accounts.constants";
import { accountKeys } from "./accounts.keys";
import { AccountsRefusal } from "./components/accounts-refusal";
import { CreateAccountModal } from "./components/create-account-modal";
import type { AccountAdmin } from "./accounts.types";

/**
 * `/accounts` — every staff account, superadmin only.
 *
 * **The question:** who works here, and who needs their access fixed?
 *
 * ## The gate comes before the shell
 *
 * `authenticate` §7: eleven endpoints, all refused to an `admin` with 403 —
 * "an admin-portal client should not render account management at all for an
 * admin session." `useIsSuperadmin()` is checked here, once, before anything
 * that would fetch: an `admin` who reaches this route directly (a bookmark, a
 * stale link, a typed URL) gets `AccountsRefusal`, never a table that then
 * fails, and never the momentary flash of one. The nav row itself is the
 * orchestrator's own gate on the rail.
 *
 * ## No tabs, no filters, no bulk actions
 *
 * The requirements doc is explicit: the list endpoint takes none of the
 * three, so none is offered — a filter control that cannot reach the wire is
 * worse than no control. `disableActions` removes the checkbox column: there
 * is no bulk act on a staff roster, and a checkbox column that selects
 * nothing to do is a lever with nothing behind it.
 *
 * ## `hideToolbar`, and a hand-built Add button
 *
 * `authenticate` §3: no search param on this list, at all. `hideToolbar`
 * removes the search box along with the rest of the toolbar rather than
 * leaving a box that silently searches nothing — the same call
 * `catalogue/stock`'s queue makes for the same reason ("do not build filter
 * UI that cannot be wired"). That also removes the shell's own Add button, so
 * `headerRight` carries a replacement — it renders inside the same
 * `DataTableWrapper` context as the table, which is how `stock.tsx`'s
 * `QueueStatus` extension point works too.
 *
 * ## Create is a modal, not a route
 *
 * The requirements doc fixes exactly two routes — `/accounts` and
 * `/accounts/[id]` — so there is no `/accounts/new`. The Add button opens
 * `CreateAccountModal` in place, which is also where the one-time password
 * reveal lives; see that component's own docblock for why the reveal cannot
 * simply navigate to the new record.
 *
 * ### Output contract
 *
 * Loading, empty, request-failed, and paging are the shell's own.
 * Permission-denied is the whole module, above. Pending-mutation belongs to
 * `CreateAccountModal`. No-results is N/A — there are no filters to narrow
 * the set into nothing.
 */
export function ModuleAccounts() {
  const isSuperadmin = useIsSuperadmin();
  // The signed-in account's own id, so its row is not offered as a link either:
  // §3's refusal covers "is yourself" alongside "outside your tier".
  const selfId = useAuthStore((state) => state.user?.id);
  const columns = useMemo(() => buildAccountColumns(selfId), [selfId]);
  const [createOpen, setCreateOpen] = useState(false);

  if (!isSuperadmin) {
    return (
      <ModuleErrorBoundary moduleName="Accounts">
        <VisuallyHidden component="h1">Accounts</VisuallyHidden>
        <AccountsRefusal />
      </ModuleErrorBoundary>
    );
  }

  return (
    <ModuleErrorBoundary moduleName="Accounts">
      <VisuallyHidden component="h1">Accounts</VisuallyHidden>
      <DataTableShell<AccountAdmin>
        columns={columns}
        dataKey="rows"
        defaultPageSize={DEFAULT_PAGE_SIZE}
        disableActions
        enableServerQuery
        headerRight={
          <Button
            onClick={() => setCreateOpen(true)}
            rightSection={<PlusIcon size={13} weight="bold" />}
            size="xs"
          >
            Add account
          </Button>
        }
        hideToolbar
        moduleInfo={{
          name: "accounts",
          label: ACCOUNTS_HEADING,
          description: ACCOUNTS_LEAD,
        }}
        paginationKey="meta"
        queryGetFn={async (params) => {
          const { rows, total } = await api.listAccounts(
            params?.page ?? 1,
            params?.pageSize ?? DEFAULT_PAGE_SIZE,
          );
          return { rows, meta: { total } };
        }}
        queryKey={accountKeys.lists()}
      />

      <CreateAccountModal
        onClose={() => setCreateOpen(false)}
        opened={createOpen}
      />
    </ModuleErrorBoundary>
  );
}

export default ModuleAccounts;
