"use client";

import { Fragment, useState, useMemo, useCallback, useEffect } from "react";

import { Box, ModuleHeader, Paper } from "@peppermint/ui";

import {
  DataTableWrapper,
  useTableData,
  useTableStore,
} from "../../wrappers/DataTableWrapper/index.js";
import { DataTableShellContext } from "./DataTableShell.context.js";
import {
  DataTableShellActiveFilters,
  DataTableShellModuleHeaderRight,
  DataTableShellTable,
  DataTableShellTableActions,
  DataTableShellToolbar,
} from "./components/index.js";
import type {
  DataTableShellProps,
  DataTableShellInnerProps,
  DataTableShellTab,
} from "./DataTableShell.types.js";

/**
 * Floor for the table surface, in px.
 *
 * The shell sizes itself from its container. When that container has no height
 * of its own — a plain `<div>` rather than an `AppShell.Main` — a `flex: 1`
 * table would collapse to its pagination bar. This is the floor that keeps a
 * usable number of rows on screen in that case; it is not the normal path.
 */
const TABLE_MIN_HEIGHT = 320;

// ── Tab sync — applies tab.filter to store on activeTab change ────────────────
// Lives inside DataTableWrapper so it can call useTableStore()

interface DataTableShellTabSyncProps {
  activeTab: number;
  tabs: Pick<DataTableShellTab, "filter">[];
}

function DataTableShellTabSync({
  activeTab,
  tabs,
}: DataTableShellTabSyncProps) {
  const useTable = useTableStore();
  const reset = useTable((s) => s.reset);
  const setFilters = useTable((s) => s.setFilters);

  useEffect(() => {
    reset();
    const tabFilter = tabs[activeTab]?.filter;
    if (tabFilter && Object.keys(tabFilter).length > 0) {
      setFilters(tabFilter);
    }
    // reset/setFilters are stable store actions — safe to omit from deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  return null;
}

// ── Inner component — lives inside DataTableWrapper so it can use wrapper hooks ──

function DataTableShellInner<T extends object>({
  columns,
  moduleInfo,
  idAccessor = "id",
  basePath,
  tabs = [],
  newButtonHref,
  onNewClick,
  disableCreateButton,
  onEditClick,
  onDeleteClick,
  onReviewClick,
  disableEditButton,
  disableDeleteButton,
  disableReviewButton,
  pageSizes = [10, 20, 50, 100],
  forceFilter,
  rowStyle,
  rowExpansion,
  hideToolbar = false,
  disableActions = false,
  sustained = false,
  activeTab,
  onTabChange,
  activeTabForceFilter,
  bookmarkId,
  headerRight,
  linkComponent = "a",
  moduleAccess,
  onModuleAccessChange,
  lastEditedAt,
  shareUrl,
  hideAccessMenu,
  mainComponent,
  mainComponentProps,
  searchScopeLabel,
  searchPlaceholder,
}: DataTableShellInnerProps<T>) {
  const { rows, total } = useTableData<T>();
  const useTable = useTableStore();
  const selection = useTable((s) => s.selection);

  const visibleRows = useMemo<T[]>(() => {
    let result = rows;
    if (activeTabForceFilter) result = activeTabForceFilter(result);
    if (forceFilter) result = forceFilter(result);
    return result;
  }, [rows, activeTabForceFilter, forceFilter]);

  const activeTabFilterKeys = useMemo(
    () => Object.keys(tabs[activeTab]?.filter ?? {}),
    [tabs, activeTab],
  );

  // Derive selectedRecords from rows + store selection — no duplicate state
  const selectedRecords = useMemo<T[]>(
    () =>
      visibleRows.filter((r) =>
        selection.has(
          (r as Record<string, unknown>)[idAccessor] as string | number,
        ),
      ),
    [visibleRows, selection, idAccessor],
  );

  const contextValue = useMemo(
    () => ({ activeTab, setActiveTab: onTabChange, selectedRecords }),
    [activeTab, onTabChange, selectedRecords],
  );

  const rowsUpdatedAt = useMemo(() => {
    let latest: string | undefined;
    for (const row of rows) {
      const value = (row as Record<string, unknown>).updatedAt;
      if (typeof value === "string" && (!latest || value > latest)) {
        latest = value;
      }
    }
    return latest;
  }, [rows]);

  const MainComponent = mainComponent ?? Fragment;
  const mainProps = mainComponent ? mainComponentProps : undefined;
  const displayLabel = moduleInfo.label ?? moduleInfo.name;

  return (
    <DataTableShellContext.Provider value={contextValue}>
      <MainComponent {...mainProps}>
        {/*
          The shell is a flex column that fills whatever height its container
          gives it, so the table — and only the table — takes the slack. The
          header, toolbar and filter bar keep their natural height; the table
          region carries `minHeight: 0` so it may shrink below its content and
          scroll internally instead of pushing the pagination bar off-screen.

          `flex: 1` rather than `height: 100%`: AppShell.Main is a flex column
          with a min-height, and a percentage height has nothing definite to
          resolve against there. In a non-flex parent this falls back to content
          height, which TABLE_MIN_HEIGHT floors.
        */}
        <Box
          style={{
            display: "flex",
            flex: 1,
            flexDirection: "column",
            minHeight: 0,
          }}
        >
          {/* Page header — entity, record count, the page's question, actions. */}
          <ModuleHeader
            count={total}
            countLabel={`${total.toLocaleString()} ${displayLabel}`}
            description={moduleInfo.description}
            right={
              <DataTableShellModuleHeaderRight
                basePath={basePath}
                bookmarkId={bookmarkId}
                headerRight={headerRight}
                hideAccessMenu={hideAccessMenu}
                lastEditedAt={lastEditedAt}
                moduleAccess={moduleAccess}
                moduleInfo={moduleInfo}
                rowsUpdatedAt={rowsUpdatedAt}
                shareUrl={shareUrl}
                onModuleAccessChange={onModuleAccessChange}
              />
            }
            title={displayLabel}
          />

          {/* Toolbar — tabs, filter, search, density, columns (+ mobile drawer) */}
          {!hideToolbar && (
            <Box px="md" style={{ flexShrink: 0 }}>
              <DataTableShellToolbar
                basePath={basePath}
                columns={columns}
                disableCreateButton={disableCreateButton}
                linkComponent={linkComponent}
                moduleInfo={moduleInfo}
                newButtonHref={newButtonHref}
                searchPlaceholder={searchPlaceholder}
                searchScopeLabel={searchScopeLabel}
                sustained={sustained}
                tabs={tabs}
                onNewClick={onNewClick}
              />
            </Box>
          )}

          {/* Work area — active filters bar + data table + bulk action bar */}
          <Box
            p="md"
            pos="relative"
            style={{ display: "flex", flex: 1, minHeight: 0 }}
          >
            <Paper
              withBorder
              style={{
                display: "flex",
                flex: 1,
                flexDirection: "column",
                minHeight: TABLE_MIN_HEIGHT,
                overflow: "hidden",
              }}
            >
              <DataTableShellActiveFilters
                columns={columns}
                hiddenKeys={activeTabFilterKeys}
              />
              <Box
                style={{
                  display: "flex",
                  flex: 1,
                  flexDirection: "column",
                  minHeight: 0,
                }}
              >
                <DataTableShellTable
                  columns={columns}
                  disableActions={disableActions}
                  idAccessor={idAccessor}
                  pageSizes={pageSizes}
                  records={visibleRows}
                  rowExpansion={rowExpansion}
                  searchScopeLabel={searchScopeLabel}
                  rowStyle={rowStyle}
                />
              </Box>
            </Paper>

            {!disableActions && (
              <DataTableShellTableActions
                basePath={basePath}
                disableDeleteButton={disableDeleteButton}
                disableEditButton={disableEditButton}
                disableReviewButton={disableReviewButton}
                idAccessor={idAccessor}
                linkComponent={linkComponent}
                sustained={sustained}
                onDeleteClick={onDeleteClick}
                onEditClick={onEditClick}
                onReviewClick={onReviewClick}
              />
            )}
          </Box>
        </Box>
      </MainComponent>
    </DataTableShellContext.Provider>
  );
}

// ── Public shell component — owns activeTab and wraps DataTableWrapper ────────

export function DataTableShell<T extends object = Record<string, unknown>>({
  // DataTableWrapper props — consumed here, not forwarded to the inner shell.
  queryKey,
  queryGetFn,
  dataKey,
  paginationKey,
  enableServerQuery,
  initialSearch,
  defaultPageSize,
  staleTime,
  debounceMs,
  forceFilters,
  onError,
  // Read here too; the rest spread straight into the inner shell.
  moduleInfo,
  tabs = [],
  ...shellProps
}: DataTableShellProps<T>) {
  const [activeTab, setActiveTab] = useState(0);

  const handleTabChange = useCallback((index: number) => {
    setActiveTab(index);
  }, []);

  const activeTabForceFilter = tabs[activeTab]?.forceFilter as
    ((rows: T[]) => T[]) | undefined;

  return (
    <DataTableWrapper<T>
      queryKey={queryKey}
      queryGetFn={queryGetFn}
      dataKey={dataKey}
      paginationKey={paginationKey}
      enableServerQuery={enableServerQuery}
      initialSearch={initialSearch}
      defaultPageSize={defaultPageSize}
      staleTime={staleTime}
      debounceMs={debounceMs}
      forceFilters={forceFilters}
      onError={onError}
      persistence={{ storageKey: moduleInfo.name }}
    >
      <DataTableShellTabSync activeTab={activeTab} tabs={tabs} />
      <DataTableShellInner<T>
        {...shellProps}
        moduleInfo={moduleInfo}
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        activeTabForceFilter={activeTabForceFilter}
      />
    </DataTableWrapper>
  );
}
