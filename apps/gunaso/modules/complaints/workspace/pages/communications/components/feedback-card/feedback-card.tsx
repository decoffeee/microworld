"use client";

import Link from "next/link";

import {
  Alert,
  Badge,
  Button,
  Group,
  Loader,
  Paper,
  Stack,
  Text,
} from "@peppermint/ui";
import { PlusIcon, WarningIcon } from "@peppermint/ui/icons";

import {
  EMPTY_COPY,
  FEEDBACK_STATUS_LABEL,
} from "../../communications.constants";
import type { FeedbackCardProps } from "./feedback-card.types";

/**
 * Feedback — one per complaint, permanently immutable once recorded.
 *
 * **The form is offered only when none exists yet.** A second attempt is
 * refused by the backend, not merged into the first, so the UI must not
 * even present the option once a record is on file — the button is absent,
 * not disabled, the moment `feedback` is non-null. See CLAUDE.md's
 * hidden-beats-disabled rule.
 *
 * Output contract:
 * - loading — a small loader in place of the card
 * - request-failed — inline alert with retry
 * - empty — {@link EMPTY_COPY.feedback}, with the form offered
 * - success (recorded) — read-only card, no edit affordance anywhere
 */
export function FeedbackCard({
  complaintId,
  feedback,
  isLoading,
  isError,
  onRetry,
}: FeedbackCardProps) {
  return (
    <Paper p="md" radius="sm" withBorder>
      <Stack gap="sm">
        <Group align="center" gap="sm" justify="space-between" wrap="nowrap">
          <Stack gap={0} style={{ minWidth: 0 }}>
            <Text fw={700} size="sm">
              Feedback
            </Text>
            <Text c="dimmed" size="xs">
              one per complaint, permanently immutable
            </Text>
          </Stack>
          {/* Absent, not disabled, once a record exists — there is nowhere for
              a second submission to go. */}
          {!isLoading && !isError && !feedback ? (
            <Button
              component={Link}
              href={`/complaints/${complaintId}/communications/new`}
              leftSection={<PlusIcon size={14} />}
              size="xs"
              style={{ flexShrink: 0 }}
            >
              Record feedback
            </Button>
          ) : null}
        </Group>

        {isLoading ? (
          <Group justify="center" py="md">
            <Loader aria-label="Loading feedback" size="sm" />
          </Group>
        ) : isError ? (
          <Alert
            color="red"
            icon={<WarningIcon size={14} />}
            title="Couldn't load feedback"
            variant="light"
          >
            <Stack gap="xs">
              <Text size="xs">The request did not complete.</Text>
              <Button onClick={onRetry} size="xs" variant="light">
                Try again
              </Button>
            </Stack>
          </Alert>
        ) : feedback ? (
          <Paper p="sm" radius="sm" withBorder>
            <Stack gap={6}>
              <Text size="sm">{feedback.body}</Text>
              <Group gap="xs" wrap="wrap">
                <Text c="dimmed" size="xs">
                  Submitted {feedback.submittedAt}
                </Text>
                <Badge color="blue" size="xs" variant="light">
                  {FEEDBACK_STATUS_LABEL[feedback.status]}
                </Badge>
              </Group>
            </Stack>
          </Paper>
        ) : (
          <Stack gap={4}>
            <Text c="dimmed" size="sm">
              {EMPTY_COPY.feedback}
            </Text>
            <Text c="dimmed" size="xs">
              Check before offering the form — a second attempt is refused, not
              merged.
            </Text>
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
