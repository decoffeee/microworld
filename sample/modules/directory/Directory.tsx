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
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from "@peppermint/ui";

import { OrgContextPicker } from "@/components";
import { useOrgContext } from "@/lib/orgContext";
import { useDirectory } from "./Directory.hooks";
import { PAGE_SIZE } from "./directory.filters";
import { DirectoryGrid, DirectoryToolbar } from "./components";

/**
 * The staff directory — finding a colleague, or someone with a particular
 * skill, language or qualification.
 *
 * A List page. Search and filters live in the URL so a useful search can be
 * shared or returned to, and the three "nothing here" cases are kept distinct:
 * an empty directory, a search that matched nobody, and an account without
 * permission to search at all mean different things and imply different next
 * steps.
 */
export function ModuleDirectory() {
  const router = useRouter();
  const org = useOrgContext();
  const state = useDirectory();

  const shell = (children: React.ReactNode) => (
    <Box p="md">
      <ModalPaper>
        <ModuleHeader
          breadcrumbItems={[{ label: "Directory", href: "/directory" }]}
          right={
            org.contexts.length > 1 ? (
              <OrgContextPicker
                contexts={org.contexts}
                active={org.active}
                onSelect={org.setActive}
              />
            ) : undefined
          }
        />
        <Box p="md">{children}</Box>
      </ModalPaper>
    </Box>
  );

  if (state.needsOrganization) {
    return shell(
      <OrgContextPicker
        contexts={org.contexts}
        active={org.active}
        onSelect={org.setActive}
        variant="blocking"
        description="The directory is scoped to one organization. Pick which one to search."
      />,
    );
  }

  if (state.isDenied) {
    return shell(
      <Stack align="center" gap="sm" py="xl" maw={400} mx="auto">
        <Text fw={600}>You can&apos;t search the directory yet</Text>
        <Text size="sm" c="dimmed" ta="center">
          Your account needs permission to read your organization&apos;s staff
          directory. An administrator can grant it.
        </Text>
      </Stack>,
    );
  }

  const totalPages = state.results
    ? Math.max(1, Math.ceil(state.results.total / PAGE_SIZE))
    : 1;

  const body = () => {
    if (state.isLoading) {
      return (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} height={116} radius="md" />
          ))}
        </SimpleGrid>
      );
    }

    if (state.isError) {
      return (
        <Stack align="center" gap="sm" py="xl">
          <Text fw={600}>Couldn&apos;t load the directory</Text>
          <Button variant="light" color="brand" onClick={state.refetch} mt="xs">
            Try again
          </Button>
        </Stack>
      );
    }

    if (state.isNoResults) {
      return (
        <Stack align="center" gap="sm" py="xl" maw={400} mx="auto">
          <Text fw={600}>Nobody matched that</Text>
          <Text size="sm" c="dimmed" ta="center">
            Try a shorter search, or clear the filters. Remember that personal
            contacts aren&apos;t searched — only work ones.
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
        <Stack align="center" gap="sm" py="xl" maw={420} mx="auto">
          <Text fw={600}>Nobody is listed yet</Text>
          <Text size="sm" c="dimmed" ta="center">
            People appear here once they have a profile and it&apos;s been made
            visible in the directory. Profiles start hidden by default.
          </Text>
        </Stack>
      );
    }

    return (
      <Stack gap="lg">
        <DirectoryGrid
          people={state.results?.items ?? []}
          onOpen={(profileId) => router.push(`/directory/${profileId}`)}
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

  if (org.isLoading) {
    return shell(
      <Center py="xl">
        <Loader size="sm" color="brand" />
      </Center>,
    );
  }

  return shell(
    <Stack gap="lg">
      <ManageHeader
        title="Directory"
        count={state.results?.total}
        description="Find a colleague, or someone with a particular skill, language or qualification."
      />
      <DirectoryToolbar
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
