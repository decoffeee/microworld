"use client";

import { useMemo } from "react";

import Link from "next/link";

import { DataTableShell, ModuleErrorBoundary } from "@peppermint/admin";
import { VisuallyHidden } from "@peppermint/ui";
import "@peppermint/ui/styles/datatable.css";

import * as api from "./policy-pages.api";
import { buildPolicyPageColumns } from "./policy-pages.columns";
import {
  PAGE_SEARCH_MAX,
  POLICY_PAGES_HEADING,
  POLICY_PAGES_LEAD,
  POLICY_PAGE_TABS,
} from "./policy-pages.constants";
import {
  openDeleteConfirm,
  openUnpublishConfirm,
} from "./policy-pages.confirm";
import { useDeletePage, usePublishPageRow } from "./policy-pages.hooks";
import { policyPageKeys } from "./policy-pages.keys";

/**
 * `/storefront/pages` — the pages shoppers read before they buy.
 *
 * ## Server mode, fixed order, client-side tabs
 *
 * The API orders by title → slug and takes only `?q=` — no status filter, no
 * `ordering`. So columns are not sortable, and the Published / Drafts tabs
 * filter the **current page** client-side (`forceFilter`), which cannot correct
 * the header count. There are rarely more than a page of policy pages.
 *
 * `disableActions`: every act lives in the row menu; a checkbox column with no
 * bulk act would be a lever that does nothing.
 */
export function ModulePolicyPages() {
  const { mutate: setPublished } = usePublishPageRow();
  const { mutate: removePage } = useDeletePage();

  const columns = useMemo(
    () =>
      buildPolicyPageColumns({
        onTogglePublish: (row) => {
          if (row.is_published) {
            openUnpublishConfirm(row.title, () =>
              setPublished({ id: row.id, publish: false }),
            );
          } else {
            setPublished({ id: row.id, publish: true });
          }
        },
        onDelete: (row) =>
          openDeleteConfirm(row.title, () => removePage(row.id)),
      }),
    [setPublished, removePage],
  );

  return (
    <ModuleErrorBoundary moduleName="Policy pages">
      <VisuallyHidden component="h1">{POLICY_PAGES_HEADING}</VisuallyHidden>
      <DataTableShell
        enableServerQuery
        basePath="/storefront/pages"
        columns={columns}
        dataKey="rows"
        disableActions
        linkComponent={Link}
        moduleInfo={{
          name: "policy-pages",
          label: POLICY_PAGES_HEADING,
          description: POLICY_PAGES_LEAD,
        }}
        paginationKey="meta"
        queryGetFn={async (params) => {
          // This backend has no generic `?search=` — the box lands on `?q=`
          // (title and slug), capped at 100 characters.
          const { rows, total } = await api.listPages({
            page: params?.page,
            pageSize: params?.pageSize,
            filters: {
              q: params?.search?.trim().slice(0, PAGE_SEARCH_MAX) || undefined,
            },
          });
          return { rows, meta: { total } };
        }}
        queryKey={policyPageKeys.lists()}
        searchPlaceholder="Search by title or address…"
        searchScopeLabel="the page title or its address"
        tabs={POLICY_PAGE_TABS}
      />
    </ModuleErrorBoundary>
  );
}

export default ModulePolicyPages;
