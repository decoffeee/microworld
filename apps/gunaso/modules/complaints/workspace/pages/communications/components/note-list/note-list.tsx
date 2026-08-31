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
import { NotePencilIcon, WarningIcon } from "@peppermint/ui/icons";

import { EMPTY_COPY, NOTE_STATUS_LABEL } from "../../communications.constants";
import type { NoteListProps } from "./note-list.types";

/**
 * Internal notes — staff only, never read by the complainant, at any status.
 *
 * Output contract:
 * - loading — a small loader in place of the list
 * - request-failed — inline alert with retry
 * - empty — {@link EMPTY_COPY.notes}, distinct from every other feed's empty copy
 * - success — rows, newest first, as the API returns them
 *
 * No "no-results" state: there is no filter on this list to produce one.
 */
export function NoteList({
  notes,
  isLoading,
  isError,
  onRetry,
  onWriteNote,
  onActivate,
  isActivating,
}: NoteListProps) {
  return (
    <Paper bg="var(--mantine-color-gray-0)" p="md" radius="sm" withBorder>
      <Stack gap="sm">
        {/* The act sits on the heading, not under the list. A button below a
            list that may be twenty rows long is a button the operator has to
            scroll to find, and its position moves with the data. */}
        <Group align="center" gap="sm" justify="space-between" wrap="nowrap">
          <Stack gap={0} style={{ minWidth: 0 }}>
            <Text fw={700} size="sm">
              Internal notes
            </Text>
            <Text c="dimmed" size="xs">
              Staff only. The complainant never sees these. No reason needed.
            </Text>
          </Stack>
          <Button
            leftSection={<NotePencilIcon size={14} />}
            size="xs"
            style={{ flexShrink: 0 }}
            onClick={onWriteNote}
          >
            Write a note
          </Button>
        </Group>

        {isLoading ? (
          <Group justify="center" py="md">
            <Loader aria-label="Loading internal notes" size="sm" />
          </Group>
        ) : isError ? (
          <Alert
            color="red"
            icon={<WarningIcon size={14} />}
            title="Couldn't load internal notes"
            variant="light"
          >
            <Stack gap="xs">
              <Text size="xs">The request did not complete.</Text>
              <Button onClick={onRetry} size="xs" variant="light">
                Try again
              </Button>
            </Stack>
          </Alert>
        ) : !notes || notes.length === 0 ? (
          <Text c="dimmed" size="sm">
            {EMPTY_COPY.notes}
          </Text>
        ) : (
          <Stack gap="xs">
            {notes.map((note) => (
              <Paper key={note.id} p="sm" radius="sm" withBorder>
                <Stack gap={6}>
                  <Text size="sm">{note.body}</Text>
                  <Group gap="xs" wrap="wrap">
                    <Text c="dimmed" size="xs">
                      {note.author} · {note.writtenAt}
                    </Text>
                    <Badge
                      color={note.status === "draft" ? "gray" : "blue"}
                      size="xs"
                      variant="light"
                    >
                      {NOTE_STATUS_LABEL[note.status]}
                    </Badge>
                    {note.revisionCount > 0 ? (
                      <Text c="dimmed" size="xs">
                        {note.revisionCount === 1
                          ? "revised once"
                          : `revised ${note.revisionCount} times`}
                      </Text>
                    ) : null}
                  </Group>
                  {note.status === "draft" ? (
                    <Group justify="flex-end">
                      <Button
                        loading={isActivating}
                        size="xs"
                        variant="subtle"
                        onClick={() => onActivate(note.id)}
                      >
                        Mark active
                      </Button>
                    </Group>
                  ) : null}
                </Stack>
              </Paper>
            ))}
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
