"use client";

import { ActionIcon, Group } from "@peppermint/ui";
import { ArrowDownIcon, ArrowUpIcon } from "@peppermint/ui/icons";

import type { MoveButtonsProps } from "./MoveButtons.types";

/**
 * ↑ / ↓ for a positioned list (owner decision, 2026-12-10: buttons, not drag).
 *
 * The content API moves one row per request, so a move is a swap of two
 * positions — two requests, predictable, keyboard-reachable, and a failure
 * leaves at most one pair out of order. While any move is in flight every
 * button waits, so two swaps can never interleave.
 */
export function MoveButtons({
  itemLabel,
  onUp,
  onDown,
  disableUp,
  disableDown,
  pending,
}: MoveButtonsProps) {
  return (
    <Group gap={2} wrap="nowrap">
      <ActionIcon
        aria-label={`Move “${itemLabel}” up`}
        color="gray"
        disabled={disableUp || pending}
        onClick={onUp}
        size="sm"
        variant="subtle"
      >
        <ArrowUpIcon size={14} />
      </ActionIcon>
      <ActionIcon
        aria-label={`Move “${itemLabel}” down`}
        color="gray"
        disabled={disableDown || pending}
        onClick={onDown}
        size="sm"
        variant="subtle"
      >
        <ArrowDownIcon size={14} />
      </ActionIcon>
    </Group>
  );
}
