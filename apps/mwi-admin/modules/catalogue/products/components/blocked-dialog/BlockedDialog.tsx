"use client";

import { Button, Group, Stack, Text, modals } from "@peppermint/ui";

import type { BlockedDialogInput } from "./BlockedDialog.types";

/**
 * The one shape a refusal the operator cannot retry-their-way-out-of takes —
 * `INVENTORY_PRODUCT_DELETE_BLOCKED`, `INVENTORY_VARIANT_DELETE_BLOCKED`, and
 * the "last image on a published product" read of
 * `INVENTORY_PRODUCT_PUBLISH_BLOCKED`. Same reasoning as taxonomy's
 * `openDeleteBlockedDialog`: a toast fades while the operator is still
 * reading, and this is structural, not transient.
 *
 * `actionLabel`/`onAction` render the **real** alternative in-dialog —
 * "Deactivate instead" for a blocked variant delete — so the operator is not
 * left with only "no".
 */
export function openBlockedDialog({
  title,
  message,
  note,
  actionLabel,
  onAction,
}: BlockedDialogInput): void {
  modals.open({
    title,
    children: (
      // The shared theme renders modal bodies edge-to-edge — restored here on
      // a wrapper, never via the modal's own `styles` (CLAUDE.md → Modals).
      <Stack gap="sm" p="md">
        {/* `message` may itself be a `Stack` of deep-link `Anchor`s (the
            publish-blocked dialog) — rendered directly rather than nested
            inside a `Text`, which would put a `div` inside a `<p>`. */}
        {typeof message === "string" ? (
          <Text size="sm">{message}</Text>
        ) : (
          message
        )}
        {note ? (
          <Text c="dimmed" size="xs">
            {note}
          </Text>
        ) : null}
        {actionLabel && onAction ? (
          <Group justify="flex-end">
            <Button
              onClick={() => {
                void onAction();
                modals.closeAll();
              }}
              size="xs"
            >
              {actionLabel}
            </Button>
          </Group>
        ) : null}
      </Stack>
    ),
  });
}
