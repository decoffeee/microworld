"use client";

import Link from "next/link";
import { useMemo } from "react";

import { DataTableShell, ModuleErrorBoundary } from "@peppermint/admin";

// The table engine's stylesheet is opt-in: AppWrapper loads the core Mantine
// sheets, but not this one, so a route rendering a DataTableShell has to bring
// it. Without it the table renders unstyled.
import "@peppermint/ui/styles/datatable.css";

import {
  unclassifiedActionColumn,
  unclassifiedColumns,
} from "./unclassified.columns";
import {
  describeQueue,
  PAGE_LABEL,
  SEARCH_PLACEHOLDER,
  SEARCH_SCOPE_LABEL,
} from "./unclassified.constants";
import {
  fetchUnclassifiedPage,
  unclassifiedKeys,
  useUnclassifiedTotal,
} from "./unclassified.hooks";
import type { UnclassifiedComplaint } from "./unclassified.types";

/**
 * The unclassified queue — every registered complaint with no classification
 * yet, oldest first.
 *
 * **The question:** which complaint has waited longest for someone to decide
 * what it is?
 *
 * A `ContainedModule` on `DataTableShell`, and the first of four queues
 * (UC-004). Unlike the registry, which is every complaint newest-first, this
 * page is a work list: it exists to be worked from the top down, so the sort
 * is the opposite of the registry's and there are no status tabs — a queue
 * with a status filter would let the operator quietly skip the oldest item.
 *
 * **What this page deliberately does not show.** Only the Complaint ID,
 * title, and registration date leave the registrar's desk here — never the
 * narrative, never the complainant. Classifying a complaint means reading the
 * account, and that full account is one click away in the workspace, sitting
 * beside the classification form itself. A description column on a queue like
 * this would be the one leak that undoes every redaction rule the rest of the
 * app enforces.
 *
 * **What leaving the queue means.** A row disappears from this list the
 * instant it is classified, and classification cannot be undone — there is no
 * "send it back to the queue." That fact is carried by the classification form
 * itself; the page keeps the table as its only region so the work list fills
 * the route, exactly as `ModuleRegistry` does.
 *
 * No bulk operation exists on a complaint (mirrors `ModuleRegistry`), so
 * selection and the bulk bar are off; the row itself, via its title or the
 * Classify action, is the only way through.
 *
 * ## Output contract
 * - **Empty** — `DataTableShell`'s built-in empty state, reached when the
 *   queue has zero rows. Reads as the work being done, not as an absence to
 *   worry about (UC-004) — the shell's default copy is neutral rather than
 *   alarmed, and nothing here overrides it with warning color.
 * - **No results** — `DataTableShell`'s built-in no-results state, reached
 *   when a search matches nothing; it repeats `SEARCH_SCOPE_LABEL` so the
 *   operator knows why a phone number typed into the box found nothing.
 * - **Loading** — `DataTableShell`'s built-in skeleton rows, driven by the
 *   query's `isLoading`. The subtitle count (`useUnclassifiedTotal`) resolves
 *   independently and simply omits itself until it has an answer — see below.
 * - **Request-failed** — `DataTableShell`'s built-in error state; the query
 *   has no manual retry wired here beyond the shell's own reload action,
 *   because nothing on this page issues a follow-up request that could fail
 *   differently.
 * - **Permission-denied** — N/A. Route-level auth is handled above this
 *   module (`AdminShell`); this component assumes it is already inside a
 *   staff-only route, exactly as `ModuleRegistry` does.
 * - **Read-only** — N/A. The table itself never mutates; every action here
 *   navigates to the classification form, which owns its own read-only state.
 * - **Archived** — N/A. A complaint is never archived; closed and resolved
 *   rows are simply not members of this queue (they carry a
 *   `classificationId`).
 * - **Conflicting edits** — N/A. Nothing on this page is edited in place.
 */
export function ModuleQueueUnclassified() {
  const columns = useMemo(
    () => [...unclassifiedColumns, unclassifiedActionColumn],
    [],
  );

  // The subtitle names the live count ("6 registered complaints…", not the
  // wireframe's frozen "14") — see `useUnclassifiedTotal`. Before it resolves,
  // the description omits the count rather than flashing a wrong number.
  const totalQuery = useUnclassifiedTotal();
  const description =
    totalQuery.data === undefined ? undefined : describeQueue(totalQuery.data);

  return (
    <ModuleErrorBoundary>
      <DataTableShell<UnclassifiedComplaint>
        columns={columns}
        disableActions
        enableServerQuery
        linkComponent={Link}
        moduleInfo={{
          name: "unclassified",
          label: PAGE_LABEL,
          description,
        }}
        queryGetFn={fetchUnclassifiedPage}
        queryKey={unclassifiedKeys.lists()}
        searchPlaceholder={SEARCH_PLACEHOLDER}
        searchScopeLabel={SEARCH_SCOPE_LABEL}
      />
    </ModuleErrorBoundary>
  );
}
