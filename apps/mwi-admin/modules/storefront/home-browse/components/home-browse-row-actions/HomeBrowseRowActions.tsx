"use client";

import {
  RowActionsMenu,
  useModalTableShellContext,
  type RowAction,
} from "@peppermint/admin";
import { modals, Text } from "@peppermint/ui";
import {
  EyeIcon,
  EyeSlashIcon,
  PencilSimpleIcon,
  LinkBreakIcon,
} from "@peppermint/ui/icons";

import {
  useRemoveHomeSection,
  useSetHomeSectionPublished,
} from "../../home-browse.hooks";
import type { HomeSectionAdmin } from "../../home-browse.types";
import type { HomeBrowseRowActionsProps } from "./HomeBrowseRowActions.types";

/**
 * Edit · Publish / Unpublish · Unpin for one section.
 *
 * A component rather than `rowActionsColumn`'s static array: Edit needs the
 * shell's modal context and the other two need mutations. Unpin is a confirm,
 * last and red; it is the only way a section leaves (the bulk bar is off).
 */
export function HomeBrowseRowActions({ row }: HomeBrowseRowActionsProps) {
  const { openEditModal } = useModalTableShellContext<HomeSectionAdmin>();
  const setPublished = useSetHomeSectionPublished();
  const remove = useRemoveHomeSection();

  const actions: RowAction<HomeSectionAdmin>[] = [
    {
      key: "edit",
      label: "Edit",
      icon: <PencilSimpleIcon size={14} />,
      onClick: (section) => void openEditModal(section),
    },
    {
      key: "publish",
      label: (section) => (section.is_published ? "Unpublish" : "Publish"),
      icon: row.is_published ? (
        <EyeSlashIcon size={14} />
      ) : (
        <EyeIcon size={14} />
      ),
      onClick: (section) =>
        setPublished.mutate({
          id: section.id,
          isPublished: !section.is_published,
        }),
    },
    {
      key: "unpin",
      label: "Unpin…",
      icon: <LinkBreakIcon size={14} />,
      destructive: true,
      onClick: (section) =>
        modals.openConfirmModal({
          title: `Unpin “${section.category.name}”?`,
          children: (
            <Text size="sm">
              It leaves the home tabs. The category and its products are not
              touched, and it can be pinned again.
            </Text>
          ),
          labels: { cancel: "Keep it", confirm: "Unpin" },
          confirmProps: { color: "red" },
          onConfirm: () => remove.mutate(section.id),
          // The shared theme zeroes modal body padding — restored on
          // `styles.inner`, the documented seam for `openConfirmModal`.
          styles: { inner: { padding: "var(--mantine-spacing-md)" } },
        }),
    },
  ];

  return (
    <RowActionsMenu<HomeSectionAdmin>
      actions={actions}
      ariaLabel={`Actions for the “${row.category.name}” tab`}
      record={row}
    />
  );
}
