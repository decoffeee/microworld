"use client";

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
import { MegaphoneSimpleIcon, WarningIcon } from "@peppermint/ui/icons";

import { EMPTY_COPY, RESPONSE_ACTIONS } from "../../communications.constants";
import type { PublicResponse } from "../../communications.types";
import type { ResponseListProps } from "./response-list.types";

/**
 * Public responses — what the complainant may read.
 *
 * **The visibility chip is bound to `isPubliclyVisible`, never `status`.**
 * A response can be `status: "published"` and still read "withdrawn — not
 * visible" here, because an administrator took it out of view after
 * publication; this tab has no control that can put it back — that act
 * belongs to moderation, elsewhere.
 *
 * Output contract:
 * - loading — a small loader in place of the list
 * - request-failed — inline alert with retry
 * - empty — {@link EMPTY_COPY.responses}
 * - success — rows, newest first
 */
export function ResponseList({
  responses,
  isLoading,
  isError,
  onRetry,
  onCompose,
  onCorrect,
  onReady,
  onPublish,
  onReturnToDraft,
  onArchive,
  pendingResponseId,
}: ResponseListProps) {
  return (
    <Paper bg="var(--mantine-color-blue-0)" p="md" radius="sm" withBorder>
      <Stack gap="sm">
        <Group align="center" gap="sm" justify="space-between" wrap="nowrap">
          <Stack gap={0} style={{ minWidth: 0 }}>
            <Text fw={700} size="sm">
              Public responses
            </Text>
            <Text c="dimmed" size="xs">
              The complainant may read these.
            </Text>
          </Stack>
          <Button
            leftSection={<MegaphoneSimpleIcon size={14} />}
            size="xs"
            style={{ flexShrink: 0 }}
            onClick={onCompose}
          >
            Compose a response
          </Button>
        </Group>

        {isLoading ? (
          <Group justify="center" py="md">
            <Loader aria-label="Loading public responses" size="sm" />
          </Group>
        ) : isError ? (
          <Alert
            color="red"
            icon={<WarningIcon size={14} />}
            title="Couldn't load public responses"
            variant="light"
          >
            <Stack gap="xs">
              <Text size="xs">The request did not complete.</Text>
              <Button onClick={onRetry} size="xs" variant="light">
                Try again
              </Button>
            </Stack>
          </Alert>
        ) : !responses || responses.length === 0 ? (
          <Text c="dimmed" size="sm">
            {EMPTY_COPY.responses}
          </Text>
        ) : (
          <Stack gap="xs">
            {responses.map((response) => (
              <ResponseRow
                key={response.id}
                isPending={pendingResponseId === response.id}
                response={response}
                onArchive={onArchive}
                onCorrect={onCorrect}
                onPublish={onPublish}
                onReady={onReady}
                onReturnToDraft={onReturnToDraft}
              />
            ))}
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}

interface ResponseRowProps {
  response: PublicResponse;
  isPending: boolean;
  onCorrect: (response: PublicResponse) => void;
  onReady: (responseId: string) => void;
  onPublish: (responseId: string) => void;
  onReturnToDraft: (responseId: string) => void;
  onArchive: (responseId: string) => void;
}

function ResponseRow({
  response,
  isPending,
  onCorrect,
  onReady,
  onPublish,
  onReturnToDraft,
  onArchive,
}: ResponseRowProps) {
  const { color, label } = visibilityChip(response);
  const actions = RESPONSE_ACTIONS[response.status];

  return (
    <Paper p="sm" radius="sm" withBorder>
      <Stack gap={6}>
        <Text fw={600} size="sm">
          {response.title}
        </Text>
        <Text size="sm">{response.body}</Text>
        <Group gap="xs" wrap="wrap">
          <Text c="dimmed" size="xs">
            {response.publishedAt
              ? `Published by ${response.author} · ${response.publishedAt}`
              : response.author}
          </Text>
          <Badge color={color} size="xs" variant="light">
            {label}
          </Badge>
        </Group>

        {actions.length > 0 ? (
          <Group gap="xs" justify="flex-end">
            {actions.includes("ready") ? (
              <Button
                loading={isPending}
                size="xs"
                variant="subtle"
                onClick={() => onReady(response.id)}
              >
                Mark ready to publish
              </Button>
            ) : null}
            {actions.includes("returnToDraft") ? (
              <Button
                loading={isPending}
                size="xs"
                variant="default"
                onClick={() => onReturnToDraft(response.id)}
              >
                Return to draft
              </Button>
            ) : null}
            {actions.includes("publish") ? (
              <Button
                loading={isPending}
                size="xs"
                onClick={() => onPublish(response.id)}
              >
                Publish
              </Button>
            ) : null}
            {actions.includes("correct") ? (
              <Button
                loading={isPending}
                size="xs"
                variant="subtle"
                onClick={() => onCorrect(response)}
              >
                Correct the wording
              </Button>
            ) : null}
            {actions.includes("archive") ? (
              <Button
                color="gray"
                loading={isPending}
                size="xs"
                variant="default"
                onClick={() => onArchive(response.id)}
              >
                Archive
              </Button>
            ) : null}
          </Group>
        ) : null}
      </Stack>
    </Paper>
  );
}

/**
 * The chip's only source of truth. A response that has never once been
 * published (still `draft` or `pending_publish`) reads as a draft chip — it
 * was never visible, so "withdrawn" would be a lie in the other direction.
 * Once it has been published at least once, the chip reads
 * `isPubliclyVisible` and nothing else, including while `archived`.
 */
function visibilityChip(response: PublicResponse): {
  color: string;
  label: string;
} {
  if (!response.publishedAt) {
    return response.status === "pending_publish"
      ? { color: "gray", label: "awaiting publish" }
      : { color: "gray", label: "draft" };
  }
  return response.isPubliclyVisible
    ? { color: "green", label: "visible to the complainant" }
    : { color: "red", label: "withdrawn — not visible" };
}
