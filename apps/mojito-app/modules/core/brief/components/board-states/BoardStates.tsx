"use client";

import { Button, Group, Skeleton, Stack, Text } from "@peppermint/ui";
import { ArrowClockwiseIcon, WarningIcon } from "@peppermint/ui/icons";

import { BOARD_EMPTY, BOARD_FAILURE } from "../../brief.constants";

import board from "../../brief.module.css";
import classes from "./BoardStates.module.css";
import type { BoardFailureProps } from "./BoardStates.types";

const SPINE_COUNT = 6;

/**
 * The board's three unhappy states, each the shape of the board it stands in
 * for.
 *
 * One read feeds the whole page, so these are page-level: there is no figure
 * that could have arrived while another failed. The skeleton keeps the hero's
 * proportions — a wide short bar over a tall block on the left, a chart-sized
 * block on the right — so the operator can read the board's layout before any
 * of it has arrived.
 */
export function BoardSkeleton() {
  return (
    <Stack aria-busy aria-label="Compiling the brief" gap="xl" role="status">
      <Group gap="xs">
        <Skeleton height={28} radius="xl" width={140} />
        <Skeleton height={28} radius="xl" width={150} />
        <Skeleton height={28} radius="xl" width={56} />
      </Group>
      <div className={classes.hero}>
        <Stack gap="sm">
          <Skeleton height={10} width="55%" />
          <Skeleton height={96} width="70%" />
          <Skeleton height={12} width="85%" />
        </Stack>
        <Skeleton height={150} />
      </div>
      <div className={classes.signal}>
        <Stack gap="sm">
          <Skeleton height={10} width="30%" />
          <Skeleton height={28} width="90%" />
          <Skeleton height={28} width="60%" />
          <Skeleton height={12} width="80%" />
        </Stack>
        <Skeleton height={96} />
      </div>
      <div className={classes.spines}>
        {Array.from({ length: SPINE_COUNT }, (_, index) => (
          <Skeleton height={196} key={index} radius="lg" />
        ))}
      </div>
    </Stack>
  );
}

/** The request failed. One sentence and a way back. */
export function BoardFailure({ message, onRetry }: BoardFailureProps) {
  return (
    <Stack align="flex-start" className={classes.notice} gap="sm" role="alert">
      <Group gap="xs" wrap="nowrap">
        <WarningIcon aria-label="Failed" className={classes.warn} size={16} />
        <Text fw={500} size="sm">
          {BOARD_FAILURE}
        </Text>
      </Group>
      {message ? (
        <Text className={board.caption} size="xs">
          {message}
        </Text>
      ) : null}
      <Button
        leftSection={<ArrowClockwiseIcon aria-hidden size={12} />}
        onClick={onRetry}
        size="compact-sm"
        variant="outline"
      >
        Try again
      </Button>
    </Stack>
  );
}

/** The request succeeded and there is nothing to say yet. */
export function BoardEmpty() {
  return (
    <Stack className={classes.notice} gap="xs">
      <Text fw={500} size="sm">
        Nothing to brief.
      </Text>
      <Text className={board.caption}>{BOARD_EMPTY}</Text>
    </Stack>
  );
}
