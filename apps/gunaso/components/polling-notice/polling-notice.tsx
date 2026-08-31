"use client";

import { Group, Loader, Text } from "@peppermint/ui";

import type { PollingNoticeProps } from "./polling-notice.types";

/**
 * "We are still watching this, and there is nothing for you to do."
 *
 * **The question:** should I sit here and wait?
 *
 * The answer is always no, and the copy says so. A scheduled worker sends queued
 * messages; nothing on the screen the operator is looking at makes that happen
 * sooner, and a spinner with no sentence beside it invites them to watch it.
 *
 * Deliberately quiet — dimmed text at the size of a caption, never an alert,
 * never a colour. Waiting is the normal case here, not a fault, and a badge or a
 * banner would make an ordinary queue look like an incident. The in-flight
 * indicator is a small loader and nothing else; a progress bar would imply a
 * completion this system cannot predict.
 *
 * Renders nothing at a terminal state. The record has settled and the sentence
 * would be a lie.
 */
export function PollingNotice({ isPolling, isFetching }: PollingNoticeProps) {
  if (!isPolling) return null;

  return (
    <Group gap={8} wrap="nowrap">
      {isFetching ? <Loader size={12} type="dots" /> : null}
      <Text c="dimmed" size="xs">
        Checking again automatically, less often as time passes. There is
        nothing to wait on this screen for.
      </Text>
    </Group>
  );
}
