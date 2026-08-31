"use client";

import { useState } from "react";

import { openReasonConfirmModal } from "@peppermint/admin";
import {
  Button,
  Card,
  Collapse,
  Loader,
  Stack,
  Text,
  Title,
} from "@peppermint/ui";
import {
  ArchiveIcon,
  DownloadSimpleIcon,
  EyeIcon,
  LinkSimpleIcon,
} from "@peppermint/ui/icons";

import {
  useArchiveAttachment,
  useAttachmentUsage,
  useMintDownloadToken,
  useOpenPreviewToken,
} from "../../attachment-detail.hooks";
import type { ActionsPanelProps } from "./actions-panel.types";

/**
 * The action row — Preview, Download, "Where else this file is used", Archive.
 *
 * **The question:** what may I do with this file right now, and what is the
 * one act on this panel that cannot be undone?
 *
 * Preview and Download read `isPreviewable` / `isDownloadable` — never
 * `isCertifiedClean` — so a released-over-infected file (unsafe-to-call-
 * clean, safe-to-open) lights both buttons up exactly as intended. Archive
 * sits last and alone, spatially separated from the two reversible reads
 * above it, and is absent — not disabled — for anyone who is not an
 * administrator: the same hidden-beats-disabled rule the viewer's console
 * link follows.
 */
export function ActionsPanel({
  attachment,
  complaintId,
  isAdministrator,
}: ActionsPanelProps) {
  const [usageOpen, setUsageOpen] = useState(false);
  const usage = useAttachmentUsage(complaintId, attachment.id, usageOpen);
  const previewToken = useOpenPreviewToken(attachment.id);
  const downloadToken = useMintDownloadToken(attachment.id);
  const archive = useArchiveAttachment(attachment.id);

  const handlePreview = () => {
    // Opened in a new tab against a token minted for this click — the same
    // "render URL + query-param token" shape the inline viewer models, kept
    // separate from `usePreviewToken` because this open is user-initiated,
    // not the viewer's own declarative render.
    previewToken.mutate(undefined, {
      onSuccess: (token) => {
        window.open(
          `/api/v1/attachments/attachments/${attachment.id}/render/?token=${token.token}`,
          "_blank",
          "noreferrer",
        );
      },
    });
  };

  const handleDownload = () => {
    // A fresh token every click — never the previous one. The download token
    // is single-use and an aborted transfer spends it exactly like a
    // completed one, so there is no "retry with the same token" path to wire.
    downloadToken.mutate();
  };

  const handleArchive = () => {
    openReasonConfirmModal({
      title: "Archive this file",
      consequence:
        "The file is hidden from preview, download, and future handoffs. This cannot be undone from here — but the bytes are kept, not destroyed.",
      confirmLabel: "Archive the file",
      destructive: true,
      // The archive endpoint takes no reason today; the confirm dialogue still
      // demands one because the act is irreversible from this screen, and the
      // reason is worth having on record even before the API accepts it.
      onConfirm: () => archive.mutateAsync(),
    });
  };

  return (
    <Card padding="md" radius="md" withBorder>
      <Title mb="sm" order={3} size="xs" tt="uppercase" c="dimmed">
        Actions
      </Title>

      <Stack gap="xs">
        <Button
          disabled={!attachment.isPreviewable}
          justify="flex-start"
          leftSection={<EyeIcon size={14} />}
          loading={previewToken.isPending}
          size="xs"
          variant="default"
          onClick={handlePreview}
        >
          {attachment.isPreviewable
            ? "Preview"
            : `Preview — unavailable while ${attachment.isArchived ? "archived" : "held"}`}
        </Button>

        <Button
          disabled={!attachment.isDownloadable}
          justify="flex-start"
          leftSection={<DownloadSimpleIcon size={14} />}
          loading={downloadToken.isPending}
          size="xs"
          variant="default"
          onClick={handleDownload}
        >
          {attachment.isDownloadable
            ? "Download"
            : `Download — unavailable while ${attachment.isArchived ? "archived" : "held"}`}
        </Button>

        <Button
          justify="flex-start"
          leftSection={<LinkSimpleIcon size={14} />}
          size="xs"
          variant="subtle"
          onClick={() => setUsageOpen((open) => !open)}
        >
          Where else this file is used
        </Button>

        <Collapse expanded={usageOpen}>
          <UsageList
            entries={usage.data}
            isError={usage.isError}
            isLoading={usage.isLoading}
          />
        </Collapse>

        {isAdministrator && !attachment.isArchived ? (
          <Button
            color="red"
            justify="flex-start"
            leftSection={<ArchiveIcon size={14} />}
            loading={archive.isPending}
            mt="sm"
            size="xs"
            variant="light"
            onClick={handleArchive}
          >
            Archive
          </Button>
        ) : null}
      </Stack>

      <Text c="dimmed" mt="sm" size="xs">
        Deleting is an administrator action and is permanent in the sense that
        there is no restore — the bytes are kept.
      </Text>
    </Card>
  );
}

function UsageList({
  entries,
  isLoading,
  isError,
}: {
  entries: { complaintId: string; label: string }[] | undefined;
  isLoading: boolean;
  isError: boolean;
}) {
  if (isLoading) return <Loader size="xs" />;
  if (isError) {
    return (
      <Text c="red" size="xs">
        Could not load where this file is used.
      </Text>
    );
  }
  if (!entries || entries.length === 0) {
    return (
      <Text c="dimmed" size="xs">
        Used only on this complaint.
      </Text>
    );
  }
  return (
    <Stack gap={2}>
      {entries.map((entry) => (
        <Text key={entry.complaintId} size="xs">
          {entry.label}
        </Text>
      ))}
    </Stack>
  );
}
