"use client";

import { Group, Paper, Progress, Stack, Text } from "@peppermint/ui";
import { CheckCircleIcon } from "@phosphor-icons/react/dist/csr/CheckCircle";
import { CircleDashedIcon } from "@phosphor-icons/react/dist/csr/CircleDashed";

import { tokens } from "@/config/design";
import { describeMissingGroups } from "@/lib/profiles";
import type { CompletionCardProps } from "../../Profile.types";

/**
 * How complete the profile is, and — the part that matters — *what* is missing.
 *
 * Deliberately built on `toSubjectCompletion` rather than the raw
 * `completion_percentage`. The backend scores nine groups, one of which
 * (`review_status`) can only be satisfied by HR recording a review. A subject
 * who has filled in everything available to them therefore tops out at 89% on
 * the raw number, and showing that as "89%, one item left" with nothing to
 * click reads as a broken form. This scores the eight they can act on, and says
 * plainly when the remaining step is someone else's.
 *
 * A percentage alone is also close to useless here — "60% complete" doesn't
 * tell anyone what to do next, so the outstanding items are listed by name.
 */
export function CompletionCard({
  completion,
  awaitingReview,
}: CompletionCardProps) {
  const isDone = completion.missing.length === 0;
  const missingLabels = describeMissingGroups(completion.missing);

  return (
    <Paper withBorder radius="md" p="md">
      <Stack gap="sm">
        <Group justify="space-between" align="baseline">
          <Text fw={600} size="sm">
            Profile completeness
          </Text>
          <Text
            fw={700}
            size="sm"
            c={isDone ? tokens.green : tokens.ink}
            aria-label={`${completion.percentage} percent complete`}
          >
            {completion.percentage}%
          </Text>
        </Group>

        <Progress
          value={completion.percentage}
          size="sm"
          color={isDone ? "green" : "brand"}
        />

        {isDone ? (
          <Group gap={6} wrap="nowrap">
            <Text c={tokens.green} aria-hidden lh={1}>
              <CheckCircleIcon size={16} weight="fill" />
            </Text>
            <Text size="sm" c="dimmed">
              {awaitingReview
                ? "Everything you can fill in is done. HR still has to record a review — that part isn't yours to complete."
                : "Everything we ask for is filled in."}
            </Text>
          </Group>
        ) : (
          <Stack gap={6}>
            <Text size="xs" c="dimmed">
              Still to add
            </Text>
            {missingLabels.map((label) => (
              <Group key={label} gap={6} wrap="nowrap">
                <Text c={tokens.muted} aria-hidden lh={1}>
                  <CircleDashedIcon size={14} />
                </Text>
                <Text size="sm">{label}</Text>
              </Group>
            ))}
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
