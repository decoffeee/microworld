"use client";

import { useRouter } from "next/navigation";
import {
  Box,
  Button,
  Center,
  Group,
  Loader,
  ManageHeader,
  ModalPaper,
  ModuleHeader,
  Pagination,
  Skeleton,
  Stack,
  Text,
  useDisclosure,
} from "@peppermint/ui";
import { UploadSimpleIcon } from "@phosphor-icons/react/dist/csr/UploadSimple";

import { OrgContextPicker } from "@/components";
import { useOrgContext } from "@/lib/orgContext";
import { DOCUMENTS_PAGE_SIZE, useDocuments } from "./Documents.hooks";
import { DocumentTable, DocumentToolbar, UploadModal } from "./components";

/**
 * The organization's document library.
 *
 * A List page over `documents` — the canonical file foundation. The one thing
 * the empty state must not say is "nothing has been uploaded": `confidential`
 * and `restricted` documents are visible only to their owner and to
 * superusers, so an empty result is far more often the visibility filter than
 * an empty organization, and telling someone otherwise sends them looking for
 * a problem that isn't there.
 */
export function ModuleDocuments() {
  const router = useRouter();
  const org = useOrgContext();
  const state = useDocuments();
  const [uploadOpened, uploadModal] = useDisclosure(false);

  const shell = (children: React.ReactNode) => (
    <Box p="md">
      <ModalPaper>
        <ModuleHeader
          breadcrumbItems={[{ label: "Documents", href: "/documents" }]}
          right={
            <Group gap="sm">
              {org.contexts.length > 1 ? (
                <OrgContextPicker
                  contexts={org.contexts}
                  active={org.active}
                  onSelect={org.setActive}
                />
              ) : null}
              <Button
                size="xs"
                variant="light"
                color="brand"
                leftSection={<UploadSimpleIcon size={14} aria-hidden />}
                onClick={uploadModal.open}
                disabled={!state.organizationId}
              >
                Add a document
              </Button>
              <Button
                size="xs"
                variant="subtle"
                color="gray"
                onClick={() => router.push("/documents/records")}
              >
                Records
              </Button>
            </Group>
          }
        />
        <Box p="md">{children}</Box>
      </ModalPaper>
      <UploadModal
        organizationId={state.organizationId}
        opened={uploadOpened}
        onClose={uploadModal.close}
      />
    </Box>
  );

  if (state.needsOrganization) {
    return shell(
      <OrgContextPicker
        contexts={org.contexts}
        active={org.active}
        onSelect={org.setActive}
        variant="blocking"
        description="Documents are scoped to one organization. Pick which one to work in."
      />,
    );
  }

  if (state.isDenied) {
    return shell(
      <Stack align="center" gap="sm" py="xl" maw={400} mx="auto">
        <Text fw={600}>You can&apos;t browse documents yet</Text>
        <Text size="sm" c="dimmed" ta="center">
          Your account needs permission to list your organization&apos;s
          documents. An administrator can grant it.
        </Text>
      </Stack>,
    );
  }

  if (org.isLoading) {
    return shell(
      <Center py="xl">
        <Loader size="sm" color="brand" />
      </Center>,
    );
  }

  const totalPages = state.results
    ? Math.max(1, Math.ceil(state.results.total / DOCUMENTS_PAGE_SIZE))
    : 1;

  const body = () => {
    if (state.isLoading) {
      return (
        <Stack gap={8}>
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} height={44} radius="sm" />
          ))}
        </Stack>
      );
    }

    if (state.isError) {
      return (
        <Stack align="center" gap="sm" py="xl">
          <Text fw={600}>Couldn&apos;t load documents</Text>
          <Button variant="light" color="brand" onClick={state.refetch} mt="xs">
            Try again
          </Button>
        </Stack>
      );
    }

    if (state.isNoResults) {
      return (
        <Stack align="center" gap="sm" py="xl" maw={420} mx="auto">
          <Text fw={600}>Nothing matched that</Text>
          <Text size="sm" c="dimmed" ta="center">
            Try a shorter search. Bear in mind that confidential and restricted
            documents are only visible to whoever added them.
          </Text>
          <Button
            variant="light"
            color="brand"
            onClick={state.clearFilters}
            mt="xs"
          >
            Clear search and filters
          </Button>
        </Stack>
      );
    }

    if (state.isEmpty) {
      return (
        <Stack align="center" gap="sm" py="xl" maw={440} mx="auto">
          <Text fw={600}>No documents you can see</Text>
          <Text size="sm" c="dimmed" ta="center">
            Either nothing has been added to this organization yet, or what has
            been added is confidential — those are visible only to the person
            who added them, whatever permissions you hold.
          </Text>
          <Button
            variant="light"
            color="brand"
            onClick={uploadModal.open}
            mt="xs"
          >
            Add the first document
          </Button>
        </Stack>
      );
    }

    return (
      <Stack gap="lg">
        <DocumentTable
          documents={state.results?.items ?? []}
          onOpen={(documentId) => router.push(`/documents/${documentId}`)}
        />
        {totalPages > 1 ? (
          <Group justify="center">
            <Pagination
              total={totalPages}
              value={state.page}
              onChange={state.setPage}
              color="brand"
              size="sm"
            />
          </Group>
        ) : null}
      </Stack>
    );
  };

  return shell(
    <Stack gap="lg">
      <ManageHeader
        title="Documents"
        count={state.results?.total}
        description="Every file the organization holds, with its version history, sensitivity and retrieval trail."
      />
      <DocumentToolbar
        filters={state.filters}
        onChange={state.setFilters}
        onClear={state.clearFilters}
        isFetching={state.isFetching && !state.isLoading}
        total={state.results?.total ?? null}
      />
      {body()}
    </Stack>,
  );
}
