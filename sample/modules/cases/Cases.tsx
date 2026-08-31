"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AccessMenu,
  Box,
  Button,
  Group,
  Loader,
  ManageHeader,
  Menu,
  ModalPaper,
  ModuleHeader,
  ScrollArea,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
  useDebouncedValue,
  useDisclosure,
} from "@peppermint/ui";
import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/csr/MagnifyingGlass";
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";
import { UploadSimpleIcon } from "@phosphor-icons/react/dist/csr/UploadSimple";
import { SortAscendingIcon } from "@phosphor-icons/react/dist/csr/SortAscending";
import { SquaresFourIcon } from "@phosphor-icons/react/dist/csr/SquaresFour";
import { RowsIcon } from "@phosphor-icons/react/dist/csr/Rows";

import type { WorkItem } from "@/lib/work";
import { BlockView } from "./block-view";
import { CreateCaseModal } from "./components/CreateCaseModal";
import { ListView } from "./list-view";
import {
  SORT_KEYS,
  STATUS_TABS,
  sortLabel,
  useFilteredCases,
  useInfiniteScroll,
  useWorkItems,
} from "./Cases.hooks";
import type { SortKey, StatusFilter } from "./Cases.hooks";
import classes from "./Cases.module.css";

type CasesView = "block" | "list";

const VIEW_SEGMENTS = [
  {
    value: "block" satisfies CasesView,
    label: (
      <Group gap={6} wrap="nowrap" align="center">
        <SquaresFourIcon size={13} weight="fill" />
      </Group>
    ),
  },
  {
    value: "list" satisfies CasesView,
    label: (
      <Group gap={6} wrap="nowrap" align="center">
        <RowsIcon size={13} weight="fill" />
      </Group>
    ),
  },
];

const STATUS_SEGMENTS = STATUS_TABS.map((t) => ({
  value: t.value,
  label: t.label,
}));

const BREADCRUMB = [{ label: "Cases", href: "/cases" }];
const CASES_SUBHEADING =
  "Track and act on the matters before the Ministry of Home Affairs — status, priority, owner, and responsible unit at a glance.";

export function ModuleCases() {
  const [view, setView] = useState<CasesView>("block");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortKey>("recent");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch] = useDebouncedValue(searchInput, 300);
  const [createOpened, { open: openCreate, close: closeCreate }] =
    useDisclosure(false);
  const router = useRouter();

  // The ScrollArea viewport is both the scroll container and the intersection
  // root for the infinite-scroll sentinel.
  const viewportRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const {
    items,
    total,
    isLoading,
    isError,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useWorkItems(status);

  useInfiniteScroll({
    rootRef: viewportRef,
    sentinelRef,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  });

  // A new tab starts a new page stack, so it starts at the top too — otherwise
  // the old scroll offset survives into a shorter list.
  useEffect(() => {
    viewportRef.current?.scrollTo({ top: 0 });
  }, [status]);

  const filteredCases = useFilteredCases(items, debouncedSearch, sort);

  const openCase = useCallback(
    (c: WorkItem) => router.push(`/cases/${c.id}`),
    [router],
  );
  const clearFilters = useCallback(() => {
    setSearchInput("");
    setStatus("all");
  }, []);

  const isFiltered = debouncedSearch !== "" || status !== "all";
  // `status` is a server-side filter; only search narrows the loaded slice.
  const isSearching = debouncedSearch !== "";

  return (
    <>
      <ModuleHeader
        breadcrumbItems={BREADCRUMB}
        right={
          <Group gap="xs" mr="sm">
            <AccessMenu data={{ accounts: [], roles: [] }} />

            <Button
              size="xs"
              leftSection={<PlusIcon size={16} aria-label="New case" />}
              onClick={openCreate}
            >
              New Case
            </Button>
          </Group>
        }
      />

      <ModalPaper withBorder>
        <Stack gap={0} h="100%" style={{ overflow: "hidden" }}>
          <Box px="md">
            <ManageHeader
              title="Cases"
              // The server's total for the tab (`status` filters server-side),
              // not the slice loaded so far. Search is client-side over the
              // loaded pages, so while searching it counts matches instead.
              count={
                isLoading
                  ? undefined
                  : isSearching
                    ? filteredCases.length
                    : total
              }
              description={CASES_SUBHEADING}
            />
          </Box>

          {/* Status tabs + tools */}
          <Group justify="space-between" px="md" gap="xs" wrap="nowrap">
            <SegmentedControl
              withItemsBorders={false}
              value={status}
              onChange={(v) => setStatus(v as StatusFilter)}
              data={STATUS_SEGMENTS}
              size="md"
              color="brand"
              autoContrast
              styles={{
                label: {
                  fontSize: "var(--mantine-font-size-xs)",
                },
              }}
            />

            <Group gap={6} wrap="nowrap">
              <SegmentedControl
                value={view}
                onChange={(v) => setView(v as CasesView)}
                data={VIEW_SEGMENTS}
                size="lg"
                styles={{
                  label: {
                    paddingInline: 10,
                    fontSize: "var(--mantine-font-size-xs)",
                  },
                }}
              />

              <Menu shadow="sm" width={160} position="bottom-end">
                <Menu.Target>
                  <Button
                    variant="subtle"
                    color="gray"
                    size="xs"
                    leftSection={
                      <SortAscendingIcon size={13} weight="duotone" />
                    }
                    styles={{ root: { fontWeight: 500 } }}
                  >
                    Sort: {sortLabel(sort)}
                  </Button>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Label>Sort by</Menu.Label>
                  {SORT_KEYS.map((key) => (
                    <Menu.Item
                      key={key}
                      fw={key === sort ? 600 : 400}
                      onClick={() => setSort(key)}
                    >
                      {sortLabel(key)}
                    </Menu.Item>
                  ))}
                </Menu.Dropdown>
              </Menu>

              <TextInput
                miw={210}
                leftSection={<MagnifyingGlassIcon size={13} />}
                size="xs"
                placeholder="Search cases…"
                value={searchInput}
                onChange={(e) => setSearchInput(e.currentTarget.value)}
              />
            </Group>
          </Group>

          <ScrollArea
            viewportRef={viewportRef}
            style={{ flex: 1, minHeight: 0 }}
          >
            {isLoading ? (
              // One centred spinner in a fixed-height box — the skeleton stack
              // it replaced changed the scroll height on every tab switch.
              <div className={classes.loading}>
                <Loader size="sm" color="brand" aria-label="Loading cases" />
              </div>
            ) : (
              // Re-keyed per tab / view so every switch fades its result in.
              <div key={`${status}-${view}`} className={classes.fadeIn}>
                {isError ? (
                  <Stack align="center" justify="center" h={320} gap="xs">
                    <Text c="dimmed" size="sm">
                      Couldn&apos;t load cases.
                    </Text>
                    <Button
                      variant="light"
                      color="gray"
                      size="compact-xs"
                      onClick={() => refetch()}
                    >
                      Retry
                    </Button>
                  </Stack>
                ) : filteredCases.length === 0 ? (
                  <Stack align="center" justify="center" h={320} gap="xs">
                    <Text c="dimmed" size="sm">
                      {isFiltered
                        ? "No cases match your filters"
                        : "No cases yet"}
                    </Text>
                    {/* Search runs over the loaded pages only, so an empty
                        result isn't proof the case doesn't exist. Say so, and
                        offer the next page rather than implying "none". */}
                    {isSearching && hasNextPage && (
                      <Text c="dimmed" size="xs" ta="center" maw={340}>
                        Searched the {items.length} cases loaded so far of{" "}
                        {total}.
                      </Text>
                    )}
                    <Group gap="xs">
                      {isSearching && hasNextPage && (
                        <Button
                          variant="light"
                          color="gray"
                          size="compact-xs"
                          loading={isFetchingNextPage}
                          onClick={() => fetchNextPage()}
                        >
                          Load more
                        </Button>
                      )}
                      {isFiltered && (
                        <Button
                          variant="transparent"
                          color="brand"
                          size="compact-xs"
                          onClick={clearFilters}
                        >
                          Clear filters
                        </Button>
                      )}
                    </Group>
                  </Stack>
                ) : (
                  <>
                    {view === "block" ? (
                      <BlockView cases={filteredCases} onOpenCase={openCase} />
                    ) : (
                      <ListView cases={filteredCases} onOpenCase={openCase} />
                    )}

                    {/* Trips the next page as it nears the viewport. */}
                    {hasNextPage && (
                      <div ref={sentinelRef} className={classes.sentinel} />
                    )}
                    {isFetchingNextPage && (
                      <div className={classes.pageLoader}>
                        <Loader
                          size="xs"
                          color="brand"
                          aria-label="Loading more cases"
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </ScrollArea>
        </Stack>
      </ModalPaper>

      <CreateCaseModal opened={createOpened} onClose={closeCreate} />
    </>
  );
}
