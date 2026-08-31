"use client";

import { Box, Button, Card, Group, Stack, Text } from "@peppermint/ui";
import {
  ArrowClockwiseIcon,
  StackIcon,
  WarningIcon,
} from "@peppermint/ui/icons";

import { formatCount } from "../../dashboard.utils";

// The page owns the loading choreography — see `dashboard.module.css`, Motion.
import motion from "../../dashboard.module.css";

import type { RegistryTotalsCardProps } from "./RegistryTotalsCard.types";

const ICON_SIZE = 14;

/**
 * The figures that are not the complaint lifecycle itself.
 *
 * **The question:** how much has this office accumulated, outside the queue of
 * work in front of it?
 *
 * Duplicates, published responses, feedback and the evidence vault. None of it
 * is urgent, which is why it sits below the queue depths and renders as plain
 * text rather than as tiles — a figure that never needs acting on should not
 * look like one that does.
 *
 * Every number here is the count behind a list this portal can open, computed
 * from the same query as that list. That is deliberate and it is why the
 * figures and the screens always agree.
 *
 * **Mean satisfaction is an em dash when nothing has been recorded, never a
 * zero.** Zero is a score — the worst one — and "no feedback yet" is a
 * different statement entirely.
 */
export function RegistryTotalsCard({
  totals,
  loading = false,
  error = null,
  onRetry,
}: RegistryTotalsCardProps) {
  // Names the branch below so the reveal can key on it — see `BentoTile`.
  const state = loading ? "loading" : totals && !error ? "ready" : "failed";

  return (
    <Card
      className={motion.reveal}
      component="section"
      padding="md"
      radius="md"
      withBorder
    >
      <Group gap={6} mb="sm">
        <StackIcon aria-label="Across the registry" size={ICON_SIZE} />
        <Text fw={600} size="xs">
          Across the registry
        </Text>
      </Group>

      <Box className={motion.reveal} key={state}>
        {loading ? (
          <Stack className={motion.stack} gap={8}>
            {[0, 1, 2, 3].map((key) => (
              <Box className={motion.shimmer} h={16} key={key} />
            ))}
          </Stack>
        ) : error || !totals ? (
          <Stack align="flex-start" gap={6}>
            <Group c="red" gap={6} wrap="nowrap">
              <WarningIcon aria-label="Failed" size={ICON_SIZE} />
              <Text size="xs">Couldn&apos;t load these figures.</Text>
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
        ) : (
          <Stack gap={8}>
            <Row
              label="Duplicate groups"
              value={formatCount(totals.duplicateGroups)}
              hint={`${formatCount(totals.duplicateLinkedComplaints)} complaints linked`}
            />
            <Row
              label="Responses published"
              value={formatCount(totals.responsesPublished)}
            />
            <Row
              label="Mean satisfaction"
              value={
                totals.meanSatisfaction === null
                  ? "—"
                  : totals.meanSatisfaction.toFixed(1)
              }
              hint={
                totals.meanSatisfaction === null
                  ? "no feedback recorded yet"
                  : "out of 5"
              }
            />
            <Row
              label="Evidence files"
              value={formatCount(totals.evidenceFiles)}
              hint={
                totals.evidenceReleasedOverVerdict > 0
                  ? `${formatCount(totals.evidenceReleasedOverVerdict)} released over a verdict`
                  : undefined
              }
            />
          </Stack>
        )}
      </Box>
    </Card>
  );
}

function Row({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <Group align="baseline" gap={8} wrap="nowrap">
      <Stack gap={0} style={{ flex: 1, minWidth: 0 }}>
        <Text c="dimmed" size="xs" truncate>
          {label}
        </Text>
        {hint ? (
          <Text c="dimmed" fz={10}>
            {hint}
          </Text>
        ) : null}
      </Stack>
      <Text fw={700} size="sm">
        {value}
      </Text>
    </Group>
  );
}
