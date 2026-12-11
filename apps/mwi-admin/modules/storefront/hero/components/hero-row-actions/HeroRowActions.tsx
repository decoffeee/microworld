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

import { useDeleteHeroSlide, useSetHeroPublished } from "../../hero.hooks";
import type { HeroSlideAdmin } from "../../hero.types";
import type { HeroRowActionsProps } from "./HeroRowActions.types";

/**
 * Edit · Publish / Unpublish · Delete for one slide.
 *
 * A component rather than `rowActionsColumn`'s static array: Edit needs the
 * shell's modal context and the other two need mutations, and hooks cannot be
 * called from an action's `onClick`. Delete is a confirm, last and red.
 *
 * Delete lives here and not on the shell's bulk bar (`disableActions` removes
 * selection), so a slide is removed in exactly one way.
 */
export function HeroRowActions({ row }: HeroRowActionsProps) {
  const { openEditModal } = useModalTableShellContext<HeroSlideAdmin>();
  const setPublished = useSetHeroPublished();
  const remove = useDeleteHeroSlide();

  const actions: RowAction<HeroSlideAdmin>[] = [
    {
      key: "edit",
      label: "Edit",
      icon: <PencilSimpleIcon size={14} />,
      onClick: (slide) => void openEditModal(slide),
    },
    {
      key: "publish",
      label: (slide) => (slide.is_published ? "Unpublish" : "Publish"),
      icon: row.is_published ? (
        <EyeSlashIcon size={14} />
      ) : (
        <EyeIcon size={14} />
      ),
      onClick: (slide) =>
        setPublished.mutate({
          id: slide.id,
          isPublished: !slide.is_published,
        }),
    },
    {
      key: "delete",
      label: "Delete…",
      icon: <TrashIcon size={14} />,
      destructive: true,
      onClick: (slide) =>
        modals.openConfirmModal({
          title: "Delete this slide?",
          children: (
            <Text size="sm">
              “{slide.product.name}” leaves the home page for good. The product
              itself is not touched. This cannot be undone.
            </Text>
          ),
          labels: { cancel: "Keep it", confirm: "Delete slide" },
          confirmProps: { color: "red" },
          onConfirm: () => remove.mutate(slide.id),
          // The shared theme zeroes modal body padding — restored on
          // `styles.inner`, the documented seam for `openConfirmModal`.
          styles: { inner: { padding: "var(--mantine-spacing-md)" } },
        }),
    },
  ];

  return (
    <RowActionsMenu<HeroSlideAdmin>
      actions={actions}
      ariaLabel={`Actions for the “${row.product.name}” slide`}
      record={row}
    />
  );
}
