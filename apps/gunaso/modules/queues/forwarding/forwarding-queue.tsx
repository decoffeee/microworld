"use client";

import Link from "next/link";
import { useMemo } from "react";

import { DataTableShell, ModuleErrorBoundary } from "@peppermint/admin";
import type { DataTableShellTab } from "@peppermint/admin";
import { Box } from "@peppermint/ui";

// The table engine's stylesheet is opt-in — see registry.tsx for the same
// note. Without it the table renders unstyled.
import "@peppermint/ui/styles/datatable.css";

import { forwardingQueueColumns } from "./forwarding-queue.columns";
import {
  SEARCH_PLACEHOLDER,
  SEARCH_SCOPE_LABEL,
  VIEW_LABELS,
  VIEW_ORDER,
} from "./forwarding-queue.constants";
import {
  fetchForwardingEventsPage,
  forwardingQueueKeys,
} from "./forwarding-queue.hooks";
import type { ForwardingEvent } from "./forwarding-queue.types";

/**
 * The forwarding queue — everything in flight, and everything that did not
 * get there (UC-011).
 *
 * **The question:** what needs a decision right now, and what is simply still
 * working?
 *
 * A `ContainedModule` on `DataTableShell` — the table is the page's only
 * region and fills it, the same shape `registry.tsx` uses.
 *
 * **Four tabs, not the seven raw states.** Each carries a `filter` (`view`),
 * not a `forceFilter`, so switching tabs is a server request and the count and
 * pagination stay honest — the same choice `registry.tsx` makes and for the
 * same reason. `Needs attention` and `In flight` are kept strictly apart: a
 * retry is automatic and needs nothing from the operator, while a row that
 * gave up needs a decision this table cannot make for them (UC-011).
 *
 * **No bulk operation, no per-row retry.** `disableActions` removes selection
 * entirely — there is nothing here an operator acts on in bulk. And there is
 * no "Try again" button anywhere on this page: retrying is an administrator
 * act performed elsewhere, so the control is **absent** from this table, not
 * present-and-disabled (see `forwarding-queue.columns.tsx`).
 *
 * Output contract: loading, empty, no-results, and request-failed are owned by
 * `DataTableShell`/`DataTableWrapper`. Permission-denied is **N/A** — gunaso
 * has no auth yet (see `dashboard.tsx` for the same note); it becomes real the
 * day `lib/api.ts` gains its auth callbacks. Archived is a **tab**, not a
 * distinct page state — an archived row renders through the same columns,
 * read-only, same as every other row on this read-only table. Conflicting
 * edits is **N/A**: nothing on this page writes anything.
 */
export function ModuleQueueForwarding() {
  /**
   * Tabs are `view`s, sent to the server as a query parameter rather than a
   * client-side narrowing of an already-paged response — see
   * `forwarding-queue.hooks.ts`. Order matches `VIEW_ORDER`, which is the
   * operator's priority order: what needs a decision first, then what is
   * still working, then the two settled views.
   */
  const tabs = useMemo<DataTableShellTab<ForwardingEvent>[]>(
    () =>
      VIEW_ORDER.map((view) => ({
        label: VIEW_LABELS[view],
        filter: { view },
      })),
    [],
  );

  return (
    <ModuleErrorBoundary moduleName="forwarding-queue">
      {/* A bounded flex column, not `height: 100%` — the shell needs an
          ancestor with a real height to fill (see DataTableShell.md's
          "container with a height" gotcha), and `height: 100%` has nothing
          definite to resolve against on AdminShell.Main. The table is the
          only region on this page, so it takes all of it. */}
      <Box
        display="flex"
        style={{ flex: 1, flexDirection: "column", minHeight: 0 }}
      >
        <DataTableShell<ForwardingEvent>
          columns={forwardingQueueColumns}
          disableActions
          enableServerQuery
          idAccessor="eventId"
          linkComponent={Link}
          moduleInfo={{
            name: "forwarding-queue",
            label: "Forwarding",
            description:
              "Everything in flight, and everything that did not get there.",
          }}
          queryGetFn={fetchForwardingEventsPage}
          queryKey={forwardingQueueKeys.lists()}
          searchPlaceholder={SEARCH_PLACEHOLDER}
          searchScopeLabel={SEARCH_SCOPE_LABEL}
          tabs={tabs}
        />
      </Box>
    </ModuleErrorBoundary>
  );
}

export default ModuleQueueForwarding;
