"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  DataTableShell,
  ModuleErrorBoundary,
  openReasonConfirmModal,
} from "@peppermint/admin";
import type { DataTableShellTab } from "@peppermint/admin";
import { VisuallyHidden } from "@peppermint/ui";

// The table engine's stylesheet is opt-in: AppWrapper loads the core Mantine
// sheets, but not this one, so a route rendering a DataTableShell has to bring
// it. Without it the table renders unstyled.
import "@peppermint/ui/styles/datatable.css";

import { buildWatchColumns } from "./watches.columns";
import {
  SEARCH_PLACEHOLDER,
  SEARCH_SCOPE_LABEL,
  TAB_STATUSES,
  WATCH_TONES,
} from "./watches.constants";
import {
  fetchWatchesPage,
  useArchiveWatch,
  useDuplicateWatch,
  usePauseWatch,
  useRestoreWatch,
  useResumeWatch,
  watchKeys,
} from "./watches.hooks";
import type { Watch } from "./watches.types";
import { archiveConsequence } from "./watches.utils";

/**
 * Watches — what the collector runs on.
 *
 * **The question:** what are we watching, is each watch still collecting, and
 * what depends on it?
 *
 * The list is the anchor and everything around it is control system: four tabs
 * for the three states a watch can be in plus All, a search that carries its own
 * scope, and a row menu holding the five acts. Nothing on this page is a bulk
 * operation — pausing three watches at once is three decisions, not one — so
 * selection and the bulk bar are off and the row itself is the target.
 *
 * ### Output contract
 *
 * Loading, empty, no-results and request-failed are the shell's, wrapped in
 * `ModuleErrorBoundary` for a render error. Archived is a tab rather than a
 * hidden state: a watch nobody can find is a watch nobody can restore.
 * Permission-denied is **N/A** — the app has no roles, and the route sits behind
 * the auth gate in `admin-layout`.
 */
export function ModuleWatches() {
  const pause = usePauseWatch();
  const resume = useResumeWatch();
  const duplicate = useDuplicateWatch();
  const archive = useArchiveWatch();
  const restore = useRestoreWatch();

  const columns = useMemo(
    () =>
      buildWatchColumns({
        onPause: (watch) => pause.mutate(watch.id),
        onResume: (watch) => resume.mutate(watch.id),
        onDuplicate: (watch) => duplicate.mutate(watch.id),
        onRestore: (watch) => restore.mutate(watch.id),
        // Archive asks for a reason and states the consequence in the same
        // breath, naming what stops updating. Reversibility is said out loud —
        // a confirmation that only threatens is one people learn to click past.
        onArchive: (watch) =>
          openReasonConfirmModal({
            title: `Archive ${watch.name}?`,
            consequence: archiveConsequence(watch.usage),
            confirmLabel: "Archive the watch",
            reasonLabel: "Why is it being archived?",
            reasonPlaceholder: "The window closed and the coverage stopped.",
            onConfirm: (reason) =>
              archive.mutateAsync({ id: watch.id, reason }),
          }),
      }),
    [archive, duplicate, pause, restore, resume],
  );

  /**
   * One tab per state, plus All. Each carries a `filter`, so switching is a
   * query parameter rather than a client-side narrowing of an already-paged
   * response — the count and the pagination stay true.
   */
  const tabs = useMemo<DataTableShellTab<Watch>[]>(
    () => [
      { label: "All" },
      ...TAB_STATUSES.map((status) => ({
        label: WATCH_TONES[status].label,
        filter: { status },
      })),
    ],
    [],
  );

  return (
    <ModuleErrorBoundary moduleName="watches">
      {/* Neither shell in this package emits a heading element — the module
          header is a `Text`. A page with no `h1` is a hole in the tree for
          anyone navigating by headings, and it has to be there in every state,
          so it sits outside the shell rather than inside one of its branches. */}
      <VisuallyHidden component="h1">Watches</VisuallyHidden>
      <DataTableShell<Watch>
        columns={columns}
        dataKey="rows"
        // No bulk operation exists on a watch. Pausing three at once is three
        // decisions; archiving three at once asks for one reason to cover three
        // different stories. A checkbox column leading to no bulk act is a lever
        // that does nothing.
        disableActions
        enableServerQuery
        linkComponent={Link}
        moduleInfo={{
          name: "watches",
          label: "Watches",
          description:
            "What the collector runs on. Every brief, story and signal is about one of these.",
        }}
        newButtonHref="/watches/new"
        paginationKey="meta"
        queryGetFn={async (params) => {
          const { rows, total } = await fetchWatchesPage(params);
          // `dataKey` and `paginationKey` are dot paths into whatever this returns.
          return { rows, meta: { total } };
        }}
        queryKey={watchKeys.lists()}
        searchPlaceholder={SEARCH_PLACEHOLDER}
        searchScopeLabel={SEARCH_SCOPE_LABEL}
        tabs={tabs}
      />
    </ModuleErrorBoundary>
  );
}

export default ModuleWatches;
