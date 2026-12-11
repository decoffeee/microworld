import Link from "next/link";

import {
  StatusBadge,
  dateColumn,
  rowActionsColumn,
  type DataTableShellColumn,
  type RowAction,
} from "@peppermint/admin";
import { Group, Stack, Text } from "@peppermint/ui";
import {
  ArrowSquareOutIcon,
  ArticleIcon,
  CalendarBlankIcon,
  CheckCircleIcon,
  EyeSlashIcon,
  ImageIcon,
  PulseIcon,
  TrashIcon,
  UserIcon,
} from "@peppermint/ui/icons";

import { AuthedImage } from "@/components";
import { formatGregorian } from "@/lib/bs";

import { BLOG_BASE_PATH, BLOG_STATE_TONES } from "./blog.constants";
import type { BlogAdminRow } from "./blog.types";
import { blogState } from "./blog.utils";

/**
 * The list columns: cover, post (title + address), author, state, edited, menu.
 *
 * Built as a function so the row menu's handlers are injected; `ModuleBlog`
 * memoises the result.
 */
export function buildBlogColumns(actions: {
  onPublish: (row: BlogAdminRow) => void;
  onUnpublish: (row: BlogAdminRow) => void;
  onDelete: (row: BlogAdminRow) => void;
}): DataTableShellColumn<BlogAdminRow>[] {
  const rowActions: RowAction<BlogAdminRow>[] = [
    {
      key: "open",
      label: "Open",
      icon: <ArrowSquareOutIcon size={14} />,
      href: (row) => `${BLOG_BASE_PATH}/${row.id}`,
    },
    {
      key: "publish",
      label: "Publish",
      icon: <CheckCircleIcon size={14} />,
      hidden: (row) => row.is_published,
      onClick: actions.onPublish,
    },
    {
      key: "unpublish",
      label: "Unpublish…",
      icon: <EyeSlashIcon size={14} />,
      hidden: (row) => !row.is_published,
      onClick: actions.onUnpublish,
    },
    {
      key: "delete",
      label: "Delete…",
      icon: <TrashIcon size={14} />,
      destructive: true,
      onClick: actions.onDelete,
    },
  ];

  return [
    {
      accessor: "cover_image_url",
      title: "Cover",
      key: "cover",
      icon: ImageIcon,
      width: 88,
      sortable: false,
      render: (row) =>
        row.cover_image_url ? (
          <AuthedImage
            alt={`Cover image for ${row.title}`}
            fit="cover"
            height={36}
            src={row.cover_image_url}
            width={64}
          />
        ) : (
          <Text c="dimmed" size="xs">
            —
          </Text>
        ),
    },
    {
      accessor: "title",
      title: "Post",
      icon: ArticleIcon,
      sortable: false,
      render: (row) => (
        <Stack gap={0}>
          <Text fw={500} lineClamp={1} size="sm">
            {row.title}
          </Text>
          <Text c="dimmed" ff="var(--font-mono)" lineClamp={1} size="xs">
            {`/blog/${row.slug}`}
          </Text>
        </Stack>
      ),
    },
    {
      accessor: "author_name",
      title: "Author",
      icon: UserIcon,
      sortable: false,
      render: (row) => (
        <Text size="sm">{row.author_name ? row.author_name : "—"}</Text>
      ),
    },
    {
      accessor: "is_published",
      title: "State",
      key: "state",
      icon: PulseIcon,
      sortable: false,
      render: (row) => (
        <Group gap="xs" wrap="nowrap">
          <StatusBadge tones={BLOG_STATE_TONES} value={blogState(row)} />
          {row.is_published && row.published_at ? (
            <Text c="dimmed" size="xs">
              {row.published_at_bs?.display ??
                formatGregorian(row.published_at)}
            </Text>
          ) : null}
        </Group>
      ),
    },
    {
      ...dateColumn<BlogAdminRow>({
        accessor: "updated_at",
        title: "Edited",
        width: 140,
        format: (value) => formatGregorian(String(value)),
      }),
      icon: CalendarBlankIcon,
    },
    rowActionsColumn<BlogAdminRow>({
      actions: rowActions,
      linkComponent: Link,
    }),
  ];
}
