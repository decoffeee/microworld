"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { ModuleErrorBoundary } from "@peppermint/admin";
import {
  Alert,
  Anchor,
  Button,
  Card,
  Center,
  Grid,
  Group,
  Loader,
  Skeleton,
  Stack,
  Text,
  Title,
} from "@peppermint/ui";
import { ArrowLeftIcon, WarningIcon } from "@peppermint/ui/icons";

import { AppendOnlyTrail } from "@/components";
import { useSessionUser } from "@/modules/core/auth";

import { ActionsPanel, SafetyPanel, ViewerPanel } from "./components";
import {
  useAccessEvents,
  useAttachment,
  useAttachmentIntegrity,
} from "./attachment-detail.hooks";
import { formatByteSize, toTrailEntries } from "./attachment-detail.utils";

/**
 * The attachment detail page — one file, read from every angle that matters.
 *
 * **The question:** can this file be used right now, and by what evidence?
 *
 * This is the escalation path an urgent file's own page carries: whoever is
 * looking at a held or disputed file lands here, and if they are an
 * administrator, the console link is right there in the blocking panel —
 * they never have to go find the file again from a queue.
 *
 * ## Output contract
 *
 * - **Loading** — header skeleton, matching the workspace shell's pattern.
 * - **Request-failed** — retry in place.
 * - **Permission-denied / not-found** — same 404 shape; this route has no
 *   distinct "forbidden" response to model.
 * - **Held** — a real, first-class state: the blocking viewer panel, safety
 *   badges reading "no — held" / "no — never inspected", actions unavailable.
 * - **Archived** — a *different* real state, not a variant of held: distinct
 *   viewer copy, distinct action-unavailable reason, bytes-kept messaging.
 * - **Empty** — N/A, a single record page.
 * - **No-results** — N/A.
 * - **Conflicting edits** — N/A, nothing here is concurrently editable.
 * - **Read-only** — the whole page is read/act-only; there is no edit surface.
 */
export function ModuleAttachmentDetail() {
  const params = useParams<{ attachmentId: string }>();
  const id = params.attachmentId;
  const user = useSessionUser();

  const attachment = useAttachment(id);
  const integrity = useAttachmentIntegrity(id);
  const events = useAccessEvents(id);

  if (attachment.isLoading) {
    return (
      <Stack gap="lg" p="md">
        <Skeleton height={12} width={160} />
        <Stack gap="xs">
          <Skeleton height={22} width="40%" />
          <Skeleton height={12} width="30%" />
        </Stack>
        <Center mih={200}>
          <Loader aria-label="Loading the attachment" size="sm" />
        </Center>
      </Stack>
    );
  }

  if (attachment.isError || !attachment.data) {
    // Not-found and a genuine failure share the same shape as the workspace
    // shell's: a retry that could not possibly help a 404 is not offered.
    const isNotFound = attachment.error?.name === "AttachmentNotFoundError";

    return (
      <Stack gap="lg" maw={560} p="md">
        <Alert
          color={isNotFound ? "gray" : "red"}
          icon={<WarningIcon size={16} />}
          title={isNotFound ? "No such attachment" : "Could not load the file"}
          variant="light"
        >
          <Stack gap="sm">
            <Text size="sm">
              {isNotFound
                ? "Nothing here matches that file. It may have been archived, or the link is wrong."
                : "The request did not complete. Nothing has changed."}
            </Text>
            <Group gap="xs">
              {isNotFound ? null : (
                <Button onClick={() => void attachment.refetch()} size="xs">
                  Try again
                </Button>
              )}
            </Group>
          </Stack>
        </Alert>
      </Stack>
    );
  }

  const record = attachment.data;
  const isAdministrator = user?.isSuperuser ?? false;

  return (
    <ModuleErrorBoundary moduleName="Attachment detail" resetKeys={[id]}>
      <Stack gap="lg" p="md">
        <Group gap={6} wrap="nowrap">
          <Anchor
            c="dimmed"
            component={Link}
            href={`/complaints/${record.complaintId}/attachments`}
            size="xs"
          >
            <Group component="span" gap={4} wrap="nowrap">
              <ArrowLeftIcon size={12} />
              Attachments
            </Group>
          </Anchor>
          <Text c="dimmed" size="xs">
            ·
          </Text>
          <Text c="dimmed" ff="monospace" size="xs">
            {record.complaintPublicId ?? "Draft — not registered"}
          </Text>
        </Group>

        <Stack gap={2}>
          <Title order={1} size="h3">
            {record.filename}
          </Title>
          <Text c="dimmed" size="xs">
            Uploaded {record.uploadedAtLabel}, by {record.uploadedBy} ·{" "}
            {formatByteSize(record.sizeBytes)}
          </Text>
        </Stack>

        <Grid gap="md">
          <Grid.Col span={{ base: 12, md: 8 }}>
            <Stack gap="md">
              <ViewerPanel
                attachment={record}
                integrity={integrity.data}
                isAdministrator={isAdministrator}
              />

              <Card padding="md" radius="md" withBorder>
                <Title mb="sm" order={3} size="xs" tt="uppercase" c="dimmed">
                  Who has touched this file
                </Title>
                {events.isError ? (
                  <Text c="red" size="xs">
                    Could not load the access history.
                  </Text>
                ) : events.isLoading ? (
                  <Skeleton height={60} />
                ) : (
                  <AppendOnlyTrail
                    emptyLabel="No activity recorded on this file yet."
                    entries={toTrailEntries(events.data ?? [])}
                  />
                )}
                <Text c="dimmed" mt="sm" size="xs">
                  Append-only. Every preview and download appears here too,
                  including ones that failed halfway.
                </Text>
              </Card>
            </Stack>
          </Grid.Col>

          <Grid.Col span={{ base: 12, md: 4 }}>
            <Stack gap="md" maw={320}>
              <SafetyPanel
                attachment={record}
                integrity={integrity.data}
                integrityFailed={integrity.isError}
              />
              <ActionsPanel
                attachment={record}
                complaintId={record.complaintId}
                isAdministrator={isAdministrator}
              />
            </Stack>
          </Grid.Col>
        </Grid>
      </Stack>
    </ModuleErrorBoundary>
  );
}
