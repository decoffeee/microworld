"use client";

import Link from "next/link";
import { useMemo } from "react";

import { DataTableShell, ModuleErrorBoundary } from "@peppermint/admin";
import type { DataTableShellTab } from "@peppermint/admin";

// The table engine's stylesheet is opt-in: AppWrapper loads the core Mantine
// sheets, but not this one, so a route rendering a DataTableShell has to bring
// it. Without it the table renders unstyled.
import "@peppermint/ui/styles/datatable.css";

import { registryColumns } from "./registry.columns";
import {
  SEARCH_PLACEHOLDER,
  SEARCH_SCOPE_LABEL,
  STATUS_LABELS,
  TAB_STATUSES,
} from "./registry.constants";
import { fetchComplaintsPage, registryKeys } from "./registry.hooks";
import type { Complaint } from "./registry.types";

/**
 * The registry — every complaint, newest first.
 *
 * **The question:** which complaint am I looking for, and what state is it in?
 *
 * A `ContainedModule` on `DataTableShell`. The page is one work region, so the
 * table is the anchor and everything around it is control system: status tabs
 * for the five working states, the other four filters in the shell's filter
 * menu, and a search that carries its own scope.
 *
 * Nothing on this page mutates anything. Registering happens on its own route
 * and every row leads to the workspace, which is why row selection is off — see
 * `disableActions` below.
 */
export function ModuleRegistry() {
  /**
   * Status tabs. Each carries a `filter`, so switching one is a query parameter
   * rather than a client-side narrowing of an already-paged response — the count
   * and pagination stay true. The first tab carries no filter, which is what
   * makes it "All".
   */
  const tabs = useMemo<DataTableShellTab<Complaint>[]>(
    () => [
      { label: "All" },
      ...TAB_STATUSES.map((status) => ({
        label: STATUS_LABELS[status],
        filter: { status },
      })),
    ],
    [],
  );

  return (
    <ModuleErrorBoundary>
      <DataTableShell<Complaint>
        columns={registryColumns}
        // No bulk operation exists on a complaint — UC-003 defines none, and
        // UC-009 is explicit that nothing is ever merged or deleted. A checkbox
        // column leading to no bulk action is a lever that does nothing, so
        // selection and the bulk bar are off and the row itself is the target.
        disableActions
        enableServerQuery
        linkComponent={Link}
        moduleInfo={{
          name: "registry",
          label: "Registry",
          description: "Every complaint, newest first.",
        }}
        newButtonHref="/registry/new"
        queryGetFn={fetchComplaintsPage}
        queryKey={registryKeys.lists()}
        searchPlaceholder={SEARCH_PLACEHOLDER}
        searchScopeLabel={SEARCH_SCOPE_LABEL}
        tabs={tabs}
      />
    </ModuleErrorBoundary>
  );
}
