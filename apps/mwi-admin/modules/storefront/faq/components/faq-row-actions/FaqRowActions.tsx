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
  TrashIcon,
} from "@peppermint/ui/icons";

import { FAQ_STOREFRONT_LAG } from "../../faq.constants";
import { useDeleteFaq, usePublishFaq } from "../../faq.hooks";
import type { FaqAdmin } from "../../faq.types";

import type { FaqRowActionsProps } from "./FaqRowActions.types";

/**
 * Edit · Publish / Unpublish · Delete — the row's menu.
 *
 * Built here rather than with `rowActionsColumn` because Edit needs the shell's
 * modal context and the other two need mutations, and a column array at module
 * scope has no hooks. Publish and Unpublish are two actions, one hidden per
 * state, so the menu never offers the act the row is already in. Delete asks
 * first and is the only destructive item.
 */
export function FaqRowActions({ row }: FaqRowActionsProps) {
  const { openEditModal } = useModalTableShellContext<FaqAdmin>();
  const publish = usePublishFaq();
  const remove = useDeleteFaq();

  const actions: RowAction<FaqAdmin>[] = [
    {
      key: "edit",
      label: "Edit",
      icon: <PencilSimpleIcon size={14} />,
      onClick: (record) => openEditModal(record),
    },
    {
      key: "publish",
      label: "Publish",
      icon: <EyeIcon size={14} />,
      hidden: (record) => record.is_published,
      onClick: (record) =>
        publish.mutate({ id: record.id, is_published: true }),
    },
    {
      key: "unpublish",
      label: "Unpublish",
      icon: <EyeSlashIcon size={14} />,
      hidden: (record) => !record.is_published,
      onClick: (record) =>
        publish.mutate({ id: record.id, is_published: false }),
    },
    {
      key: "delete",
      label: "Delete…",
      icon: <TrashIcon size={14} />,
      destructive: true,
      onClick: (record) =>
        confirmDelete(record, () => remove.mutate(record.id)),
    },
  ];

  return (
    <RowActionsMenu
      actions={actions}
      ariaLabel={`Actions for “${row.question}”`}
      record={row}
    />
  );
}

function confirmDelete(record: FaqAdmin, onConfirm: () => void) {
  modals.openConfirmModal({
    title: "Delete this question?",
    children: (
      <Text size="sm">
        “{record.question}” is deleted for good. {FAQ_STOREFRONT_LAG}
      </Text>
    ),
    labels: { confirm: "Delete question", cancel: "Cancel" },
    confirmProps: { color: "red", size: "xs" },
    cancelProps: { size: "xs" },
    onConfirm,
    // The shared theme zeroes modal body padding — restored on `inner`, the
    // documented seam for `openConfirmModal` (CLAUDE.md → Modals).
    styles: { inner: { padding: "var(--mantine-spacing-md)" } },
  });
}
