import { Text, modals } from "@peppermint/ui";

import {
  BLOG_DELETE_CONSEQUENCE,
  BLOG_DELETE_CONSEQUENCE_PUBLISHED,
  BLOG_UNPUBLISH_CONSEQUENCE,
} from "./blog.constants";

/**
 * The three confirmations the blog asks for. Each names its consequence — a
 * confirm that only says "Are you sure?" teaches nothing.
 *
 * `openConfirmModal` restores its own padding through `styles.inner` (the
 * shared theme renders modal bodies edge to edge).
 */

const MODAL_STYLES = { inner: { padding: 16 } };

export function openUnpublishConfirm(onConfirm: () => void): void {
  modals.openConfirmModal({
    title: "Unpublish this post?",
    children: <Text size="sm">{BLOG_UNPUBLISH_CONSEQUENCE}</Text>,
    labels: { confirm: "Unpublish", cancel: "Cancel" },
    styles: MODAL_STYLES,
    onConfirm,
  });
}

export function openDeleteConfirm(input: {
  isPublished: boolean;
  onConfirm: () => void;
}): void {
  modals.openConfirmModal({
    title: "Delete this post?",
    children: (
      <Text size="sm">
        {input.isPublished
          ? BLOG_DELETE_CONSEQUENCE_PUBLISHED
          : BLOG_DELETE_CONSEQUENCE}
      </Text>
    ),
    labels: { confirm: "Delete post", cancel: "Cancel" },
    confirmProps: { color: "red" },
    styles: MODAL_STYLES,
    onConfirm: input.onConfirm,
  });
}

/**
 * Resolves `true` only on an explicit confirm. Closing the dialog any other way
 * (Cancel, the close button, Escape) resolves `false`, so a save is never
 * pushed through by dismissal.
 */
export function confirmSlugChange(input: {
  from: string;
  to: string;
}): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const settle = (value: boolean) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    modals.openConfirmModal({
      title: "Change the address of a live post?",
      children: (
        <Text size="sm">
          {`The old address /blog/${input.from} will stop working — anyone with the old link sees “not found”, and there is no redirect. The post will move to /blog/${input.to}.`}
        </Text>
      ),
      labels: { confirm: "Change address and save", cancel: "Keep editing" },
      styles: MODAL_STYLES,
      onConfirm: () => settle(true),
      onCancel: () => settle(false),
      onClose: () => settle(false),
    });
  });
}
