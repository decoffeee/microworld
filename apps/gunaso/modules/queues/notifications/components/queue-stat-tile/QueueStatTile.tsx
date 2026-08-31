"use client";

import type { ReactNode } from "react";

import {
  Box,
  Button,
  Card,
  Group,
  Skeleton,
  Stack,
  Text,
} from "@peppermint/ui";
import { ArrowClockwiseIcon, WarningIcon } from "@peppermint/ui/icons";

import type { QueueStatTileProps } from "./QueueStatTile.types";

/**
 * One tile: a heading, then the figure.
 *
 * **The question:** how many messages are in this state right now?
 *
 * **One tile, one figure.** It used to take a list of metrics and render two
 * side by side in a single card, which meant one tile was twice as wide and
 * carried two answers while its neighbours carried one — the row could not be
 * scanned, because the eye had to work out how many numbers each card held
 * before reading any of them. Four figures are four tiles.
 *
 * **The heading is on top, the figure below it**, in that order and never the
 * reverse: `xs` label with its glyph beside it, then the value at `1.5rem`. The
 * label is the smallest type on the card and the value the largest, so a row of
 * tiles reads as four numbers with captions rather than four paragraphs. The
 * icon is `aria-hidden` and sits *in* the heading — a glyph floating beside a
 * number is a rebus, one next to its own word is a second cue.
 *
 * Deliberately plainer than the dashboard's `StatTile` — no delta, no
 * sparkline, because this queue has no trend endpoint behind it and a fake one
 * would be a UI making a claim the data cannot back. A queue tile reports "how
 * many, how long", not "how has this been moving".
 *
 * Never colour-codes a value by its size — a zero renders exactly like a four,
 * in the same neutral tone. A queue at zero is calm, not a red badge (UC-012);
 * colour here is reserved for a genuine request-failed state, never for "the
 * number I am showing you is large".
 */
export function QueueStatTile({
  icon,
  label,
  value,
  loading = false,
  error = null,
  onRetry,
}: QueueStatTileProps) {
  return (
    <Card padding="sm" radius="md" withBorder>
      <Group c="dimmed" gap={6} wrap="nowrap">
        <Box aria-hidden display="flex">
          {icon}
        </Box>
        <Text fz="xs" tt="uppercase">
          {label}
        </Text>
      </Group>

      <TileBody error={error} loading={loading} onRetry={onRetry}>
        <Text fw={700} fz="1.5rem" lh={1.1} mt={6} truncate>
          {value}
        </Text>
      </TileBody>
    </Card>
  );
}

interface TileBodyProps extends Pick<
  QueueStatTileProps,
  "loading" | "error" | "onRetry"
> {
  children: ReactNode;
}

/** State resolution, kept separate so the card's chrome above reads as chrome. */
function TileBody({ loading, error, onRetry, children }: TileBodyProps) {
  if (loading) {
    // Sized to the figure it replaces, so the tile does not change height when
    // the number lands.
    return <Skeleton height={26} mt={6} radius="sm" width={72} />;
  }

  if (error) {
    return (
      <Stack align="flex-start" gap={4} mt={6}>
        <Group c="red" gap={6} wrap="nowrap">
          <WarningIcon aria-label="Failed" size={14} />
          <Text size="xs">Couldn&apos;t load this figure.</Text>
        </Group>
        {onRetry ? (
          <Button
            leftSection={<ArrowClockwiseIcon size={12} />}
            onClick={onRetry}
            size="compact-xs"
            variant="subtle"
          >
            Try again
          </Button>
        ) : null}
      </Stack>
    );
  }

  return <>{children}</>;
}
