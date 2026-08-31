"use client";

import { useState } from "react";
import {
  Button,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
  notifications,
  useQuery,
} from "@peppermint/ui";
import { DownloadSimpleIcon } from "@phosphor-icons/react/dist/csr/DownloadSimple";

import { tokens } from "@/config/design";
import {
  documentKeys,
  downloadDocumentVersion,
  fileAvailability,
  formatFileSize,
  getDocumentsErrorMessage,
  listDocumentVersions,
} from "@/lib/documents";
import { formatGregorian } from "@/lib/work";
import { ScanStateBadge } from "@/modules/cases/profile/components/ScanStateBadge";
import type { VersionHistoryProps } from "../../DocumentDetail.types";

/**
 * Every version of this document, newest first.
 *
 * Versions are added, never edited — correcting a document produces a new one
 * and the previous survives. Worth noting on screen: there is currently no
 * endpoint that adds a version to an existing document, so in practice this
 * list has one entry and a correction means a new document.
 *
 * Availability is judged with the DOCUMENT's status, not the version's fields
 * alone — see `documentStatus` on the props for why.
 */
export function VersionHistory({
  documentId,
  title,
  documentStatus,
}: VersionHistoryProps) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: documentKeys.versions(documentId),
    queryFn: () => listDocumentVersions(documentId),
    retry: false,
  });

  const handleDownload = async (versionId: string, filename: string) => {
    setBusyId(versionId);
    try {
      const blob = await downloadDocumentVersion(documentId, versionId);
      const url = URL.createObjectURL(blob);
      const anchor = window.document.createElement("a");
      anchor.href = url;
      anchor.download = filename || title;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      notifications.show({
        color: "red",
        message: getDocumentsErrorMessage(error),
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Paper withBorder radius="md" p="md">
      <Stack gap="sm">
        <Text fw={600} size="sm">
          Versions
        </Text>

        {query.isLoading ? (
          <Skeleton height={40} radius="sm" />
        ) : query.isError ? (
          <Group gap="sm">
            <Text size="sm" c="dimmed">
              Couldn&apos;t load the version history.
            </Text>
            <Button
              size="compact-xs"
              variant="subtle"
              onClick={() => void query.refetch()}
            >
              Try again
            </Button>
          </Group>
        ) : (query.data?.items.length ?? 0) === 0 ? (
          <Text size="sm" c="dimmed">
            This document has no stored file.
          </Text>
        ) : (
          <Stack gap={0}>
            {query.data?.items.map((version, index) => {
              // The document's state, not just the version's: a withdrawn
              // document keeps a released, clean, unpurged version.
              const availability = fileAvailability(version, documentStatus);
              return (
                <Group
                  key={version.id}
                  justify="space-between"
                  wrap="nowrap"
                  py={10}
                  style={{
                    borderTop:
                      index === 0 ? undefined : `1px solid ${tokens.line}`,
                  }}
                >
                  <Stack gap={2} style={{ minWidth: 0 }}>
                    <Group gap={8} wrap="nowrap">
                      <Text size="sm" fw={500}>
                        Version {version.version_number}
                      </Text>
                      <ScanStateBadge availability={availability} compact />
                    </Group>
                    <Text size="xs" c="dimmed" truncate>
                      {version.original_filename} ·{" "}
                      {formatFileSize(version.size_bytes)} ·{" "}
                      {formatGregorian(version.created_at)}
                    </Text>
                  </Stack>
                  {availability.canDownload ? (
                    <Button
                      size="compact-xs"
                      variant="subtle"
                      color="brand"
                      leftSection={<DownloadSimpleIcon size={13} aria-hidden />}
                      loading={busyId === version.id}
                      onClick={() =>
                        handleDownload(version.id, version.safe_filename)
                      }
                    >
                      Download
                    </Button>
                  ) : null}
                </Group>
              );
            })}
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
