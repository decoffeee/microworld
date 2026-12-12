"use client";

import { StatusBadge, useFormControls } from "@peppermint/admin";
import { Button, Group, Text } from "@peppermint/ui";

import { openUnpublishConfirm } from "../../policy-pages.confirm";
import { PAGE_STATE_TONES } from "../../policy-pages.constants";
import { useSetPagePublished } from "../../policy-pages.hooks";
import { pageState } from "../../policy-pages.utils";
import type { PolicyPageStatusBarProps } from "./PolicyPageStatusBar.types";

/**
 * The page's state and its one lifecycle act. Publish is a `PATCH
 * { is_published }` of its own — secondary, because **Save** is the primary
 * act of the editor — and never carries the form's unsaved edits with it, so
 * Publish waits while there are any: it would put the *saved* text live, not
 * the text on screen (the blog editor's rule). Unpublishing confirms first: it
 * takes the page off the storefront at once.
 */
export function PolicyPageStatusBar({ page }: PolicyPageStatusBarProps) {
  const { mutate: setPublished, isPending } = useSetPagePublished(page.id);
  const { isDirty } = useFormControls();
  const publishBlocked = !page.is_published && isDirty;

  const handleClick = () => {
    if (page.is_published) {
      openUnpublishConfirm(page.title, () => setPublished(false));
    } else {
      setPublished(true);
    }
  };

  return (
    <Group gap="xs" wrap="nowrap">
      <StatusBadge tones={PAGE_STATE_TONES} value={pageState(page)} />
      {publishBlocked ? (
        <Text c="dimmed" size="xs">
          Save first — Publish uses the saved page.
        </Text>
      ) : null}
      <Button
        disabled={publishBlocked}
        loading={isPending}
        onClick={handleClick}
        size="xs"
        variant="default"
      >
        {page.is_published ? "Unpublish" : "Publish"}
      </Button>
    </Group>
  );
}
