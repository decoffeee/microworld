"use client";

import { StatusBadge } from "@peppermint/admin";
import { Button, Group } from "@peppermint/ui";

import { openUnpublishConfirm } from "../../policy-pages.confirm";
import { PAGE_STATE_TONES } from "../../policy-pages.constants";
import { useSetPagePublished } from "../../policy-pages.hooks";
import { pageState } from "../../policy-pages.utils";
import type { PolicyPageStatusBarProps } from "./PolicyPageStatusBar.types";

/**
 * The page's state and its one lifecycle act. Publish is a `PATCH
 * { is_published }` of its own — secondary, because **Save** is the primary
 * act of the editor — and never carries the form's unsaved edits with it.
 * Unpublishing confirms first: it takes the page off the storefront at once.
 */
export function PolicyPageStatusBar({ page }: PolicyPageStatusBarProps) {
  const { mutate: setPublished, isPending } = useSetPagePublished(page.id);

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
      <Button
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
