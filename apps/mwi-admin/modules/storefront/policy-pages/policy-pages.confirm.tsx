import { Text, modals } from "@peppermint/ui";

import {
  PAGE_DELETE_CONSEQUENCE,
  PAGE_UNPUBLISH_CONSEQUENCE,
  SLUG_CHANGE_CONFIRM,
} from "./policy-pages.constants";

/**
 * The module's three confirmations. The shared theme renders a modal body
 * edge-to-edge, and for `openConfirmModal` the padding is restored through
 * `styles.inner` (CLAUDE.md → Modals).
 */
const MODAL_STYLES = { inner: { padding: 16 } };

/** Unpublishing takes the page off the storefront at once — say so first. */
export function openUnpublishConfirm(title: string, onConfirm: () => void) {
  modals.openConfirmModal({
    title: `Unpublish “${title}”?`,
    children: <Text size="sm">{PAGE_UNPUBLISH_CONSEQUENCE}</Text>,
    labels: { confirm: "Unpublish", cancel: "Cancel" },
    styles: MODAL_STYLES,
    onConfirm,
  });
}

export function openDeleteConfirm(title: string, onConfirm: () => void) {
  modals.openConfirmModal({
    title: `Delete “${title}”?`,
    children: <Text size="sm">{PAGE_DELETE_CONSEQUENCE}</Text>,
    labels: { confirm: "Delete page", cancel: "Cancel" },
    confirmProps: { color: "red" },
    styles: MODAL_STYLES,
    onConfirm,
  });
}

/**
 * Saving a published page under a new slug moves its public URL with no
 * redirect. Resolves `true` only on an explicit confirm.
 */
export function confirmSlugChange(
  oldSlug: string,
  newSlug: string,
): Promise<boolean> {
  return new Promise((resolve) => {
    modals.openConfirmModal({
      title: "Change the address of a live page?",
      children: (
        <Text size="sm">
          {SLUG_CHANGE_CONFIRM} (/pages/{oldSlug} → /pages/{newSlug})
        </Text>
      ),
      labels: { confirm: "Change the address", cancel: "Keep editing" },
      confirmProps: { color: "red" },
      styles: MODAL_STYLES,
      onConfirm: () => resolve(true),
      onCancel: () => resolve(false),
    });
  });
}
