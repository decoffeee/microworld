"use client";

import { useParams } from "next/navigation";

import { Button, Center, Group, Skeleton, Stack, Text } from "@peppermint/ui";
import { WarningIcon } from "@peppermint/ui/icons";

import { FileRow, QuotaHeader, UploadZone } from "./components";
import {
  useArchiveAttachment,
  useAttachmentPolicy,
  useAttachments,
  useDownloadAttachment,
  useOpenPreview,
  useUploadAttachment,
} from "./attachments.hooks";
import type { Attachment } from "./attachments.types";
import { computeQuotaUsage } from "./attachments.utils";

/**
 * Workspace → Attachments (UC-006 / UC-020).
 *
 * **The question:** what evidence is attached to this complaint, and which of
 * it can actually be used right now?
 *
 * Rendered inside `WorkspaceShell`'s tab outlet — the complaint itself is
 * already loaded and its own not-found/failed states already handled there,
 * so this component owns only the states for *its* two queries (the
 * attachment list and the live policy) and for the upload/preview/download/
 * archive mutations.
 *
 * ## Output contract
 * - **Loading** — skeleton rows while both queries are in flight.
 * - **Request-failed** — alert with retry; neither query result is trusted
 *   until both succeed, because the quota header needs both at once.
 * - **Empty** — "No attachments yet", picker still offered.
 * - **No-results** — N/A; this list has no filter/search to empty into.
 * - **Permission-denied** — N/A; the workspace shell gates staff access
 *   before this tab ever mounts.
 * - **Read-only** — N/A; every complaint state still accepts new evidence.
 * - **Archived** — modelled per-row (`FileRow`), not for the whole tab.
 * - **Conflicting edits** — N/A; uploads are additive, and archiving one row
 *   cannot collide with another operator's.
 * - **Long-running job** — the upload mutation's `isPending` drives the
 *   picker's inline spinner; there is no background job beyond it.
 */
export function WorkspaceAttachments() {
  const params = useParams<{ id: string }>();
  const complaintId = params.id;

  const attachmentsQuery = useAttachments(complaintId);
  const policyQuery = useAttachmentPolicy();

  const upload = useUploadAttachment(complaintId);
  const archive = useArchiveAttachment(complaintId);
  const preview = useOpenPreview();
  const download = useDownloadAttachment();

  const isLoading = attachmentsQuery.isLoading || policyQuery.isLoading;
  const isError = attachmentsQuery.isError || policyQuery.isError;

  if (isLoading) {
    return (
      <Stack gap="sm">
        <Skeleton height={72} />
        <Skeleton height={64} />
        <Skeleton height={56} />
        <Skeleton height={56} />
      </Stack>
    );
  }

  if (isError || !attachmentsQuery.data || !policyQuery.data) {
    return (
      <Center mih={160}>
        <Stack align="center" gap="xs" maw={420}>
          <WarningIcon
            aria-hidden
            color="var(--mantine-color-red-6)"
            size={28}
          />
          <Text size="sm" ta="center">
            Could not load the attachments.
          </Text>
          <Button
            onClick={() => {
              void attachmentsQuery.refetch();
              void policyQuery.refetch();
            }}
            size="xs"
          >
            Try again
          </Button>
        </Stack>
      </Center>
    );
  }

  const attachments = attachmentsQuery.data;
  const policy = policyQuery.data;
  const usage = computeQuotaUsage(policy, attachments);

  const handlePreview = (attachment: Attachment) =>
    preview.mutate({ attachmentId: attachment.id });

  const handleDownload = (attachment: Attachment) =>
    download.mutate({
      attachmentId: attachment.id,
      filename: attachment.originalFilename,
    });

  const handleArchive = (attachment: Attachment) =>
    archive.mutate(attachment.id);

  return (
    <Stack gap="md">
      <QuotaHeader policy={policy} usage={usage} />

      <UploadZone
        isOverBudget={usage.isOverBudget}
        isUploading={upload.isPending}
        onUpload={(file) => upload.mutate(file)}
      />

      {attachments.length === 0 ? (
        <Center mih={120}>
          <Text c="dimmed" size="sm">
            No attachments yet.
          </Text>
        </Center>
      ) : (
        <Stack gap="xs">
          {attachments.map((attachment) => (
            <FileRow
              key={attachment.id}
              attachment={attachment}
              isArchiving={
                archive.isPending && archive.variables === attachment.id
              }
              isDownloading={
                download.isPending &&
                download.variables?.attachmentId === attachment.id
              }
              isPreviewing={
                preview.isPending &&
                preview.variables?.attachmentId === attachment.id
              }
              onArchive={handleArchive}
              onDownload={handleDownload}
              onPreview={handlePreview}
            />
          ))}
        </Stack>
      )}

      <Group justify="flex-end">
        <Text c="dimmed" size="xs">
          Three reasons a control can be missing: awaiting inspection, not
          previewable, or held. Archived files stay downloadable.
        </Text>
      </Group>
    </Stack>
  );
}
