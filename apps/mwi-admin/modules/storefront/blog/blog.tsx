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
import { CheckCircleIcon, EyeSlashIcon, TrayIcon } from "@peppermint/ui/icons";

import * as api from "./blog.api";
import { buildBlogColumns } from "./blog.columns";
import {
  BLOG_BASE_PATH,
  BLOG_HEADING,
  BLOG_LEAD,
  BLOG_SEARCH_MAX,
} from "./blog.constants";
import { openDeleteConfirm, openUnpublishConfirm } from "./blog.dialogs";
import { useDeleteBlogPost, useSetBlogPublished } from "./blog.hooks";
import { blogKeys } from "./blog.keys";
import type { BlogAdminRow } from "./blog.types";

/**
 * Tabs filter **the page in hand**, on the client: the blog list takes no
 * `is_published` filter (`content.md` → List params). `forceFilter` runs after
 * paging, so the header count and the pager still describe the whole list —
 * the trade the contract leaves open.
 */
const BLOG_TABS: DataTableShellTab<BlogAdminRow>[] = [
  { label: "All", icon: TrayIcon },
  {
    label: "Published",
    icon: CheckCircleIcon,
    forceFilter: (rows) => rows.filter((row) => row.is_published),
  },
  {
    label: "Drafts",
    icon: EyeSlashIcon,
    forceFilter: (rows) => rows.filter((row) => !row.is_published),
  },
];

/**
 * `/storefront/blog` — the posts, drafts first.
 *
 * The server order is kept as it arrives: never-published drafts (newest
 * first), then published posts by their frozen publish date. No column sorts —
 * the endpoint accepts no `ordering`, and a sort arrow that does nothing is a
 * lever with no linkage.
 */
export function ModuleBlog() {
  const setPublished = useSetBlogPublished();
  const deletePost = useDeleteBlogPost();
  const publish = setPublished.mutate;
  const remove = deletePost.mutate;

  const columns = useMemo(
    () =>
      buildBlogColumns({
        onPublish: (row) => publish({ id: row.id, is_published: true }),
        onUnpublish: (row) =>
          openUnpublishConfirm(() =>
            publish({ id: row.id, is_published: false }),
          ),
        onDelete: (row) =>
          openDeleteConfirm({
            isPublished: row.is_published,
            onConfirm: () => remove(row.id),
          }),
      }),
    [publish, remove],
  );

  return (
    <ModuleErrorBoundary moduleName="Blog">
      <VisuallyHidden component="h1">{BLOG_HEADING}</VisuallyHidden>
      <DataTableShell<BlogAdminRow>
        enableServerQuery
        basePath={BLOG_BASE_PATH}
        columns={columns}
        dataKey="rows"
        // The row menu carries every act; a checkbox column with no bulk act
        // would be a lever that does nothing.
        disableActions
        linkComponent={Link}
        moduleInfo={{
          name: "blog",
          label: BLOG_HEADING,
          description: BLOG_LEAD,
        }}
        paginationKey="meta"
        queryGetFn={async (params) => {
          // `?q=` is the only filter, and over 100 characters is refused.
          const search = params?.search?.slice(0, BLOG_SEARCH_MAX);
          const { rows, total } = await api.listBlogPosts({
            page: params?.page,
            pageSize: params?.pageSize,
            filters: { q: search ? search : undefined },
          });
          return { rows, meta: { total } };
        }}
        queryKey={blogKeys.lists()}
        searchPlaceholder="Search by title or address…"
        searchScopeLabel="the post title and its address"
        tabs={BLOG_TABS}
      />
    </ModuleErrorBoundary>
  );
}

export default ModuleBlog;
