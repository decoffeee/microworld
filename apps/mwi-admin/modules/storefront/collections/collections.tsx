"use client";

import { useMemo } from "react";

import Link from "next/link";

import {
  DataTableShell,
  ModuleErrorBoundary,
  type DataTableShellTab,
} from "@peppermint/admin";
import { VisuallyHidden } from "@peppermint/ui";
import "@peppermint/ui/styles/datatable.css";
import { NotePencilIcon, PulseIcon, TrayIcon } from "@peppermint/ui/icons";

import { useRefetchAtWindowEdges } from "@/components";

import { listCollections } from "./collections.api";
import { buildCollectionColumns } from "./collections.columns";
import {
  COLLECTIONS_BASE_PATH,
  COLLECTIONS_HEADING,
  COLLECTIONS_LEAD,
} from "./collections.constants";
import {
  useAllCollections,
  useDeleteCollection,
  useMoveCollection,
  useSetCollectionPublished,
} from "./collections.hooks";
import { collectionKeys } from "./collections.keys";
import { openDeleteCollectionModal } from "./collections.modals";
import type { CollectionRow } from "./collections.types";
import { draftsOnly, liveOnly } from "./collections.utils";

/**
 * The API has no status filter, so the tabs filter the rows already fetched.
 * (`forceFilter` runs after paging; with at most a page or two of collections
 * that is exact enough, and nothing on the server could do better.)
 */
const TABS: DataTableShellTab<CollectionRow>[] = [
  { label: "All", icon: TrayIcon },
  { label: "Live", icon: PulseIcon, forceFilter: liveOnly },
  { label: "Drafts", icon: NotePencilIcon, forceFilter: draftsOnly },
];

/**
 * `/storefront/collections` — the home page's cards, in the order shoppers see
 * them.
 *
 * ## Two reads of the same list
 *
 * The table is server-mode so the search box lands on `?q=`. The ↑/↓ buttons
 * need the **complete** list in server order — a move swaps positions with the
 * real neighbour — so a second query (`useAllCollections`) feeds them, and they
 * lock while a search or a tab is narrowing the table.
 */
export function ModuleCollections() {
  const { data: all } = useAllCollections();
  const allRows = useMemo(() => all?.rows ?? [], [all]);
  const orderedIds = useMemo(() => allRows.map((row) => row.id), [allRows]);
  // Every collection's window, so the shell's pages refresh at each edge too.
  useRefetchAtWindowEdges(allRows, collectionKeys.lists());

  const { mutate: moveRow, isPending: movePending } =
    useMoveCollection(allRows);
  const { mutate: setPublished } = useSetCollectionPublished();
  const { mutateAsync: removeRow } = useDeleteCollection();

  const columns = useMemo(
    () =>
      buildCollectionColumns({
        orderedIds,
        movePending,
        onMove: (id, direction) => moveRow({ id, direction }),
        onTogglePublished: (row) =>
          setPublished({ id: row.id, is_published: !row.is_published }),
        onDelete: (row) =>
          openDeleteCollectionModal({
            name: row.card_title,
            onConfirm: async () => {
              try {
                await removeRow(row.id);
              } catch {
                // `useAppMutation` has already shown the failure.
              }
            },
          }),
      }),
    [orderedIds, movePending, moveRow, setPublished, removeRow],
  );

  return (
    <ModuleErrorBoundary moduleName="Collections">
      <VisuallyHidden component="h1">{COLLECTIONS_HEADING}</VisuallyHidden>
      <DataTableShell<CollectionRow>
        enableServerQuery
        basePath={COLLECTIONS_BASE_PATH}
        columns={columns}
        dataKey="rows"
        // The row menu carries every act; a checkbox column with no bulk act
        // would be a lever that does nothing.
        disableActions
        defaultPageSize={100}
        linkComponent={Link}
        moduleInfo={{
          name: "collection",
          label: COLLECTIONS_HEADING,
          description: COLLECTIONS_LEAD,
        }}
        newButtonHref={`${COLLECTIONS_BASE_PATH}/new`}
        pageSizes={[50, 100]}
        paginationKey="meta"
        queryGetFn={async (params) => {
          // `?q=` is this API's search param, not the framework's `search`.
          const { rows, total } = await listCollections({
            page: params?.page,
            pageSize: params?.pageSize,
            q: params?.search,
          });
          return { rows, meta: { total } };
        }}
        queryKey={collectionKeys.lists()}
        searchPlaceholder="Search by title, label or slug…"
        searchScopeLabel="the card title, label and slug"
        tabs={TABS}
      />
    </ModuleErrorBoundary>
  );
}

export default ModuleCollections;
