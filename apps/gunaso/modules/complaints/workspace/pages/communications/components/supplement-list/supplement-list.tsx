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

import { EMPTY_COPY } from "../../communications.constants";
import type { ModerationDecision } from "../../communications.types";
import type { SupplementListProps } from "./supplement-list.types";

const MODERATION_LABEL: Record<ModerationDecision, string> = {
  pending: "awaiting a moderation decision",
  visible: "moderated — visible",
  hidden: "moderated — hidden",
};

/**
 * Supplements — what the complainant added, always transcribed by a staff
 * member, because there is no complainant-facing portal in this release.
 *
 * Moderation (hide / reject / restore) is an administrator act. This list
 * only reads the decision; the controls for making one are deliberately
 * absent here, not disabled — see CLAUDE.md's hidden-beats-disabled rule.
 *
 * Output contract:
 * - loading — a small loader in place of the list
 * - request-failed — inline alert with retry
 * - empty — {@link EMPTY_COPY.supplements}
 * - success — rows, newest first
 */
export function SupplementList({
  complaintId,
  supplements,
  isLoading,
  isError,
  onRetry,
}: SupplementListProps) {
  return (
    <Paper p="md" radius="sm" withBorder>
      <Stack gap="sm">
        <Group align="center" gap="sm" justify="space-between" wrap="nowrap">
          <Stack gap={0} style={{ minWidth: 0 }}>
            <Text fw={700} size="sm">
              Supplements
            </Text>
            <Text c="dimmed" size="xs">
              what the complainant added, transcribed by staff
            </Text>
          </Stack>
          <Button
            component={Link}
            href={`/complaints/${complaintId}/communications/new`}
            leftSection={<PlusIcon size={14} />}
            size="xs"
            style={{ flexShrink: 0 }}
          >
            Record a supplement
          </Button>
        </Group>

        {isLoading ? (
          <Group justify="center" py="md">
            <Loader aria-label="Loading supplements" size="sm" />
          </Group>
        ) : isError ? (
          <Alert
            color="red"
            icon={<WarningIcon size={14} />}
            title="Couldn't load supplements"
            variant="light"
          >
            <Stack gap="xs">
              <Text size="xs">The request did not complete.</Text>
              <Button onClick={onRetry} size="xs" variant="light">
                Try again
              </Button>
            </Stack>
          </Alert>
        ) : !supplements || supplements.length === 0 ? (
          <Text c="dimmed" size="sm">
            {EMPTY_COPY.supplements}
          </Text>
        ) : (
          <Stack gap="xs">
            {supplements.map((supplement) => (
              <Paper key={supplement.id} p="sm" radius="sm" withBorder>
                <Stack gap={6}>
                  <Text fs="italic" size="sm">
                    “{supplement.quotedText}”
                  </Text>
                  <Group gap="xs" wrap="wrap">
                    <Text c="dimmed" size="xs">
                      Received {supplement.receivedAt} by{" "}
                      {supplement.receivedChannel} · typed {supplement.typedAt}{" "}
                      by {supplement.typedBy}
                    </Text>
                    <Badge
                      color={
                        supplement.moderationDecision === "hidden"
                          ? "red"
                          : "gray"
                      }
                      size="xs"
                      variant="light"
                    >
                      {MODERATION_LABEL[supplement.moderationDecision]}
                    </Badge>
                  </Group>
                </Stack>
              </Paper>
            ))}
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
