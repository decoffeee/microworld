"use client";

import { useState } from "react";
import {
  Button,
  Group,
  Skeleton,
  Stack,
  Text,
  notifications,
  useQuery,
} from "@peppermint/ui";
import { DownloadSimpleIcon } from "@phosphor-icons/react/dist/csr/DownloadSimple";

import { StatusPill } from "@/components";
import { tokens } from "@/config/design";
import {
  CLASSIFICATION_LABEL,
  documentKeys,
  fileAvailability,
  getDocument,
  scanPollInterval,
} from "@/lib/documents";
import {
  downloadAttachment,
  getWorkApiError,
  getWorkErrorMessage,
  isWorkDocumentNotRetrievable,
  type WorkAttachment,
} from "@/lib/work";
import { SURFACE_RADIUS_PX } from "../../../cases.styles";
import { ScanStateBadge } from "../ScanStateBadge";
import type { FilesPanelProps } from "./FilesPanel.types";

/**
 * One attached file: what it is, whether its bytes can be fetched, and a way
 * to get them.
 *
 * The attachment row and the file's availability come from two different
 * modules. `work` says the link exists and freezes a provenance snapshot at
 * association time; only `documents` knows whether the bytes are servable, and
 * only by being asked. So each row reads its document and polls while a scan is
 * outstanding — there is no completion signal to wait on instead.
 */
function AttachmentRow({ attachment }: { attachment: WorkAttachment }) {
  const [downloading, setDownloading] = useState(false);
  const [startedAt] = useState(() => Date.now());

  const document = useQuery({
    queryKey: documentKeys.document(attachment.document_id),
    queryFn: () => getDocument(attachment.document_id),
    retry: false,
    refetchInterval: (query) => {
      const detail = query.state.data;
      if (!detail) return false;
      const state = fileAvailability(
        detail.current_version,
        detail.document_status,
      );
      // Backs off as the wait lengthens and never stops entirely — an operator
      // can clear a stuck scan at any time.
      return state.shouldPoll
        ? scanPollInterval(Date.now() - startedAt)
        : false;
    },
  });

  const detail = document.data;
  const availability = fileAvailability(
    detail?.current_version,
    detail?.document_status,
  );
  const title = detail
    ? detail.title_en || detail.title_np || detail.title_romanized
    : "";

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const blob = await downloadAttachment(attachment.id);
      const url = URL.createObjectURL(blob);
      const anchor = window.document.createElement("a");
      anchor.href = url;
      anchor.download =
        detail?.current_version?.safe_filename || title || "attachment";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      // `WORK_DOCUMENT_NOT_RETRIEVABLE` is a catch-all — still scanning, no
      // download permission, withdrawn, infected — so the server's own message
      // is surfaced alongside ours rather than asserting which it was.
      const detailMessage = getWorkApiError(error).message;
      notifications.show({
        color: isWorkDocumentNotRetrievable(error) ? "orange" : "red",
        message: detailMessage || getWorkErrorMessage(error),
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Group
      justify="space-between"
      wrap="nowrap"
      px={14}
      py={12}
      style={{
        borderRadius: SURFACE_RADIUS_PX,
        border: `1px solid ${tokens.line}`,
        opacity: attachment.detached_at ? 0.55 : 1,
      }}
    >
      <Stack gap={4} style={{ minWidth: 0 }}>
        <Group gap={8} wrap="nowrap">
          {document.isLoading ? (
            <Skeleton height={14} width={160} radius="sm" />
          ) : (
            <Text fz="14px" fw={600} c={tokens.ink} truncate>
              {title || "Untitled document"}
            </Text>
          )}
          {detail ? (
            <ScanStateBadge availability={availability} compact />
          ) : null}
        </Group>
        <Group gap={6} wrap="wrap">
          <Text fz="11px" c={tokens.muted}>
            {attachment.attachment_role.replace(/_/g, " ")}
          </Text>
          {detail ? (
            <StatusPill fz="9px">
              {CLASSIFICATION_LABEL[detail.classification]}
            </StatusPill>
          ) : null}
          {attachment.detached_at ? (
            <Text fz="11px" c={tokens.muted}>
              Detached
            </Text>
          ) : null}
        </Group>
      </Stack>

      {availability.canDownload && !attachment.detached_at ? (
        <Button
          size="compact-xs"
          variant="subtle"
          color="brand"
          leftSection={<DownloadSimpleIcon size={13} aria-hidden />}
          loading={downloading}
          onClick={handleDownload}
        >
          Download
        </Button>
      ) : null}
    </Group>
  );
}

/**
 * The case's attached files.
 *
 * Live since the `work` document gate opened — this is what `docs/GAPS.md`
 * Gap 3 was holding.
 */
export function FilesPanel({
  attachments,
  isLoading,
  isError,
  onRetry,
}: FilesPanelProps) {
  if (isLoading) {
    return (
      <Stack gap={8}>
        <Skeleton height={58} radius={SURFACE_RADIUS_PX} />
        <Skeleton height={58} radius={SURFACE_RADIUS_PX} />
      </Stack>
    );
  }

  if (isError) {
    return (
      <Stack align="center" gap="xs" py="lg">
        <Text fz="sm" c="dimmed">
          Couldn&apos;t load this case&apos;s files.
        </Text>
        <Button size="compact-xs" variant="subtle" onClick={onRetry}>
          Try again
        </Button>
      </Stack>
    );
  }

  return (
    <Stack gap={12}>
      {attachments.length === 0 ? (
        <Text fz="sm" c="dimmed" ta="center" py="xl">
          No files attached to this case yet. Attach a scanned decision, a
          letter, or any document this case depends on.
        </Text>
      ) : (
        <Stack gap={8}>
          {attachments.map((attachment) => (
            <AttachmentRow key={attachment.id} attachment={attachment} />
          ))}
        </Stack>
      )}

      {attachments.length > 0 ? (
        <Text fz="11px" c={tokens.muted}>
          Being able to see a case doesn&apos;t always mean being able to open
          its files — each one carries its own access rule.
        </Text>
      ) : null}
    </Stack>
  );
}
