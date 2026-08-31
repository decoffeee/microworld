"use client";

import { useParams, useRouter } from "next/navigation";
import {
  Box,
  Button,
  Center,
  Grid,
  Group,
  Loader,
  ManageHeader,
  ModalPaper,
  ModuleHeader,
  Stack,
  Text,
  notifications,
  useQuery,
} from "@peppermint/ui";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/csr/ArrowLeft";
import { DownloadSimpleIcon } from "@phosphor-icons/react/dist/csr/DownloadSimple";

import { StatusPill } from "@/components";
import { tokens } from "@/config/design";
import { useOrgContext } from "@/lib/orgContext";
import {
  CLASSIFICATION_LABEL,
  DOCUMENT_STATUS_LABEL,
  documentKeys,
  downloadDocument,
  fileAvailability,
  getDocument,
  getDocumentsErrorMessage,
  getDocumentsErrorUiState,
  scanPollInterval,
} from "@/lib/documents";
import { formatGregorian } from "@/lib/work";
import { ScanStateBadge } from "@/modules/cases/profile/components/ScanStateBadge";
import {
  AccessTrail,
  DocumentActions,
  HoldsPanel,
  RetentionCard,
  VersionHistory,
} from "./components";
import { useState } from "react";

/**
 * One document: what it is, whether it can be relied on, and what may be done
 * with it.
 *
 * A Detail page. The header answers identity and availability; the rail carries
 * the records-management facts — retention, holds, and the retrieval trail —
 * because those are standing state rather than actions, and the two lifecycle
 * actions that cannot be undone sit apart from everything else.
 */
export function ModuleDocumentDetail() {
  const params = useParams<{ documentId: string }>();
  const documentId = params?.documentId ?? "";
  const router = useRouter();
  const org = useOrgContext();
  const [startedAt] = useState(() => Date.now());
  const [downloading, setDownloading] = useState(false);

  const query = useQuery({
    queryKey: documentKeys.document(documentId),
    queryFn: () => getDocument(documentId),
    retry: false,
    refetchInterval: (q) => {
      const detail = q.state.data;
      if (!detail) return false;
      const state = fileAvailability(
        detail.current_version,
        detail.document_status,
      );
      return state.shouldPoll
        ? scanPollInterval(Date.now() - startedAt)
        : false;
    },
  });

  const shell = (children: React.ReactNode) => (
    <Box p="md">
      <ModalPaper>
        <ModuleHeader
          breadcrumbItems={[
            { label: "Documents", href: "/documents" },
            { label: "Document", href: `/documents/${documentId}` },
          ]}
          right={
            <Button
              variant="subtle"
              size="compact-xs"
              color="gray"
              leftSection={<ArrowLeftIcon size={13} aria-hidden />}
              onClick={() => router.push("/documents")}
            >
              Back to documents
            </Button>
          }
        />
        <Box p="md">{children}</Box>
      </ModalPaper>
    </Box>
  );

  if (query.isLoading) {
    return shell(
      <Center py="xl">
        <Loader size="sm" color="brand" />
      </Center>,
    );
  }

  if (query.isError) {
    const ui = getDocumentsErrorUiState(query.error);
    return shell(
      <Stack align="center" gap="sm" py="xl" maw={400} mx="auto">
        <Text fw={600}>
          {ui === "not_found"
            ? "That document isn't available"
            : "Couldn't load this document"}
        </Text>
        <Text size="sm" c="dimmed" ta="center">
          {ui === "not_found"
            ? "It may not exist, or it may be confidential — those are visible only to whoever added them."
            : getDocumentsErrorMessage(query.error)}
        </Text>
        <Button
          variant="light"
          color="brand"
          mt="xs"
          onClick={() => router.push("/documents")}
        >
          Back to documents
        </Button>
      </Stack>,
    );
  }

  const doc = query.data!;
  const availability = fileAvailability(
    doc.current_version,
    doc.document_status,
  );
  const title =
    doc.title_en || doc.title_np || doc.title_romanized || "Untitled";

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const blob = await downloadDocument(doc.id);
      const url = URL.createObjectURL(blob);
      const anchor = window.document.createElement("a");
      anchor.href = url;
      anchor.download = doc.current_version?.safe_filename || title;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      notifications.show({
        color: "red",
        message: getDocumentsErrorMessage(error),
      });
    } finally {
      setDownloading(false);
    }
  };

  return shell(
    <Stack gap="lg">
      <ManageHeader title={title} description={doc.description || undefined} />

      <Group gap="sm" wrap="wrap">
        <ScanStateBadge availability={availability} />
        <StatusPill>{CLASSIFICATION_LABEL[doc.classification]}</StatusPill>
        <StatusPill dot={doc.document_status !== "active"}>
          {DOCUMENT_STATUS_LABEL[doc.document_status]}
        </StatusPill>
        <Text size="xs" c={tokens.muted}>
          Added {formatGregorian(doc.created_at)}
        </Text>
        {availability.canDownload ? (
          <Button
            size="compact-xs"
            variant="light"
            color="brand"
            leftSection={<DownloadSimpleIcon size={13} aria-hidden />}
            loading={downloading}
            onClick={handleDownload}
          >
            Download
          </Button>
        ) : null}
      </Group>

      {!availability.canDownload ? (
        <Text size="sm" c="dimmed">
          {availability.description}
        </Text>
      ) : null}

      <Grid columns={13} gap={16}>
        <Grid.Col span={{ base: 13, lg: 8 }}>
          <Stack gap="md">
            <VersionHistory
              documentId={doc.id}
              title={title}
              documentStatus={doc.document_status}
            />
            <AccessTrail documentId={doc.id} />
          </Stack>
        </Grid.Col>
        <Grid.Col span={{ base: 13, lg: 5 }}>
          <Stack gap="md">
            <RetentionCard document={doc} organizationId={org.organizationId} />
            <HoldsPanel
              documentId={doc.id}
              organizationId={org.organizationId}
            />
            <DocumentActions
              document={doc}
              organizationId={org.organizationId}
            />
          </Stack>
        </Grid.Col>
      </Grid>
    </Stack>,
  );
}
