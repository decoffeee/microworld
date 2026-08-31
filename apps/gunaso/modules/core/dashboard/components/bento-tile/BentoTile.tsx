"use client";

import { Box, Button, Card, Group, Stack, Text } from "@peppermint/ui";
import { ArrowClockwiseIcon, WarningIcon } from "@peppermint/ui/icons";

import { toneColor } from "../../dashboard.utils";

// The page owns the loading choreography, not the tile — see the Motion section
// of `dashboard.module.css`. Imported rather than re-declared so all eleven
// cards stay on one wave.
import motion from "../../dashboard.module.css";

import classes from "./BentoTile.module.css";
import type { BentoTileProps } from "./BentoTile.types";

/**
 * The frame every bento cell renders inside.
 *
 * It exists so the output contract is written once. Loading, request-failed and
 * empty are properties of a tile, not of each chart — putting them here is what
 * stops the eighth tile from being the one that ships only its happy path.
 *
 * A failed tile degrades alone: the request behind it may have partially
 * succeeded, and blanking the whole board because one figure is missing costs
 * the operator the seven that arrived.
 *
 * The tile is also where the page's loading choreography lands: the frame rises
 * into place on its beat, its placeholder sweeps on that same beat, and whatever
 * replaces the placeholder rises in again. The beat comes from `--stagger`, set
 * on the grid-placement class the page hands down as `className` — the tile
 * never knows where on the board it sits.
 */
export function BentoTile({
  title,
  icon,
  className,
  hint,
  tone = "neutral",
  loading = false,
  error = null,
  onRetry,
  empty = false,
  emptyLabel = "Nothing recorded in this window.",
  children,
}: BentoTileProps) {
  const state = resolveState({ loading, error, empty });

  return (
    <Card
      className={[classes.tile, motion.reveal, className]
        .filter(Boolean)
        .join(" ")}
      component="section"
      padding="md"
      radius="md"
      withBorder
    >
      <Group gap="xs" justify="space-between" mb="sm" wrap="nowrap">
        <Group gap={6} wrap="nowrap">
          <Box c={toneColor(tone)} display="flex">
            {icon}
          </Box>
          <Text fw={600} lh={1.2} size="xs">
            {title}
          </Text>
        </Group>
        {hint ? (
          <Text c="dimmed" lh={1.2} size="xs" style={{ whiteSpace: "nowrap" }}>
            {hint}
          </Text>
        ) : null}
      </Group>

      {/*
        Keyed on the state, not on the data: React would otherwise reuse the
        element across the swap and the reveal would never re-run, so the board
        would flip from grey to figures in one frame. The key is what makes
        "loaded" a second wave rather than a flash.
      */}
      <Box className={[classes.body, motion.reveal].join(" ")} key={state}>
        <TileBody
          empty={empty}
          emptyLabel={emptyLabel}
          error={error}
          loading={loading}
          onRetry={onRetry}
        >
          {children}
        </TileBody>
      </Box>
    </Card>
  );
}

type TileState = "loading" | "error" | "empty" | "ready";

type TileStateInput = Pick<BentoTileProps, "loading" | "error" | "empty">;

/**
 * Which of the four the tile is showing.
 *
 * Order matters: a stale error must not paint over a refetch in flight, so
 * loading is checked first. `TileBody` below branches in the same order — this
 * exists only to name the branch for the reveal's key.
 */
function resolveState({ loading, error, empty }: TileStateInput): TileState {
  if (loading) return "loading";
  if (error) return "error";
  if (empty) return "empty";
  return "ready";
}

type TileBodyProps = Pick<
  BentoTileProps,
  "loading" | "error" | "onRetry" | "empty" | "emptyLabel" | "children"
>;

/**
 * State resolution, kept separate so the tile's chrome above reads as chrome.
 *
 * Order matters: a stale error must not paint over a refetch in flight, so
 * loading is checked first.
 */
function TileBody({
  loading,
  error,
  onRetry,
  empty,
  emptyLabel,
  children,
}: TileBodyProps) {
  if (loading) {
    // Two blocks, not one: a single rectangle the size of the tile is a grey
    // hole, where a wide short bar over a large one carries the shape of the
    // figure that is coming — the operator can start reading the board's layout
    // before any of it has arrived.
    return (
      <Stack className={motion.stack} gap="xs" style={{ flex: 1 }}>
        <Box className={motion.shimmer} h={14} w="45%" />
        <Box className={motion.shimmer} style={{ flex: 1 }} />
      </Stack>
    );
  }

  if (error) {
    return (
      <Stack align="flex-start" gap={6} justify="center" style={{ flex: 1 }}>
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

  if (empty) {
    return (
      <Stack justify="center" style={{ flex: 1 }}>
        <Text c="dimmed" size="xs">
          {emptyLabel}
        </Text>
      </Stack>
    );
  }

  return <>{children}</>;
}
