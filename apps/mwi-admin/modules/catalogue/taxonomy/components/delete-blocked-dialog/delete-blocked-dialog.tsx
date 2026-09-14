"use client";

import { modals, Stack, Text } from "@peppermint/ui";

import type { DeleteBlockedInput } from "./delete-blocked-dialog.types";

/**
 * What a `*_IN_USE` 409 looks like on screen.
 *
 * ## Why a dialogue and not a notification
 *
 * `inventory` returns 409 with a `*_IN_USE` code when a taxonomy row still has
 * dependents. The operator's next step is **not** to retry — it is to go and
 * detach something, possibly on another tab, possibly on a screen that does not
 * exist yet.
 *
 * A toast is the wrong shape for that: it fades while they are still reading,
 * it cannot hold two sentences comfortably, and it implies a transient problem
 * where this one is structural. `/design-decisions` calls for a blocking dialog
 * naming what still references the row, and this is it.
 *
 * ## It names the blocker, not the code
 *
 * Six `*_IN_USE` codes mean six different things — categories in a department,
 * children of a category, products on a brand, three separate things for a
 * product type. `IN_USE_BLOCKERS` maps each code to its own clause so the
 * sentence says *what to go and find*, which is the only actionable part.
 *
 * A single confirm button, and nothing destructive: there is nothing to confirm.
 * The dialogue exists to be read.
 */
export function openDeleteBlockedDialog({
  resource,
  name,
  blocker,
}: DeleteBlockedInput): void {
  modals.open({
    title: `${resource} is still in use`,
    children: (
      // The shared theme renders modal bodies edge-to-edge, so the padding is
      // restored on a wrapper here — never via the modal's own `styles`
      // (CLAUDE.md → Styling → Modals).
      <Stack gap="sm" p="md">
        <Text size="sm">
          <strong>{name}</strong> cannot be deleted while {blocker}.
        </Text>
        <Text c="dimmed" size="xs">
          Move or delete those first, then try again. Nothing has changed.
        </Text>
      </Stack>
    ),
  });
}
