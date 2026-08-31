"use client";

import { useCallback, useMemo, useRef } from "react";
import { Box } from "@peppermint/ui";
import { DataTable } from "@peppermint/ui/datatable";
import type { DataTableSortStatus } from "@peppermint/ui/datatable";
import {
  useTableData,
  useTableStore,
} from "../../../../wrappers/DataTableWrapper/index.js";
import { useDataTableShellContext } from "../../DataTableShell.context.js";
import { DataTableShellEmptyState } from "../DataTableShellEmptyState/index.js";
import type { DataTableShellTableProps } from "../../DataTableShell.types.js";
import type { DensitySize } from "../../../../wrappers/DataTableWrapper/index.js";
import { useElementHeight } from "../../hooks/useElementHeight.js";
import { mapShellColumnsToDataTableColumns } from "../../column.utils.js";
import { useHasActiveFilters } from "../../hooks/useHasActiveFilters.js";

const DENSITY_SPACING: Record<
  DensitySize,
  { verticalSpacing: number; horizontalSpacing: number; fz: string }
> = {
  xs: { verticalSpacing: 4, horizontalSpacing: 6, fz: "xs" },
  sm: { verticalSpacing: 6, horizontalSpacing: 8, fz: "xs" },
  md: { verticalSpacing: 6, horizontalSpacing: 8, fz: "xs" },
  lg: { verticalSpacing: 10, horizontalSpacing: 12, fz: "sm" },
  xl: { verticalSpacing: 12, horizontalSpacing: 14, fz: "sm" },
};

export function DataTableShellTable<T extends object>({
  columns,
  idAccessor,
  pageSizes,
  records,
  searchScopeLabel,
  rowStyle,
  rowExpansion,
  disableActions = false,
}: DataTableShellTableProps<T>) {
  const { isLoading, isFetching, isDebouncing, isError, paginationMeta } =
    useTableData<T>();
  const { selectedRecords } = useDataTableShellContext<T>();

  const useTable = useTableStore();
  const page = useTable((s) => s.page);
  const pageSize = useTable((s) => s.pageSize);
  const setPage = useTable((s) => s.setPage);
  const setPageSize = useTable((s) => s.setPageSize);
  const sort = useTable((s) => s.sort);
  const setSort = useTable((s) => s.setSort);
  const columnVisibility = useTable((s) => s.columnVisibility);
  const columnOrder = useTable((s) => s.columnOrder);
  const density = useTable((s) => s.density);
  const selection = useTable((s) => s.selection);
  const setSelection = useTable((s) => s.setSelection);
  const setFilters = useTable((s) => s.setFilters);
  const setSearch = useTable((s) => s.setSearch);

  // Distinguishes "nothing matched" from "nothing exists" for the empty state.
  const hasActiveFilters = useHasActiveFilters();

  const spacing = DENSITY_SPACING[density];
  const tableRef = useRef<HTMLDivElement>(null);
  const tableHeight = useElementHeight(tableRef);

  // Compute effective columns respecting columnVisibility store
  const effectiveColumns = useMemo(() => {
    const visible = columns.filter((col) => {
      const key = col.key ?? String(col.accessor);
      if (!(key in columnVisibility)) return col.defaultVisible !== false;
      return columnVisibility[key] !== false;
    });

    // `columnOrder` is persisted and rehydrated by the wrapper; honouring it
    // here is what makes that stored preference mean anything. Empty means
    // "declaration order", and any column missing from it sorts to the end so
    // a newly-added column appears rather than vanishing.
    if (columnOrder.length > 0) {
      const rank = new Map(columnOrder.map((key, index) => [key, index]));
      visible.sort(
        (a, b) =>
          (rank.get(a.key ?? String(a.accessor)) ?? Number.MAX_SAFE_INTEGER) -
          (rank.get(b.key ?? String(b.accessor)) ?? Number.MAX_SAFE_INTEGER),
      );
    }

    return [
      {
        accessor: "#" as keyof T & string,
        title: "#",
        width: 44,
        textAlign: "center" as const,
        render: (_row: T, index: number) => (page - 1) * pageSize + index + 1,
      },
      ...mapShellColumnsToDataTableColumns(visible),
    ];
  }, [columns, columnVisibility, columnOrder, page, pageSize]);

  // mantine-datatable requires `sortStatus` whenever `onSortStatusChange` is
  // set. With no sort applied the accessor is deliberately empty rather than
  // the first column: naming a real column paints an ascending arrow on it,
  // claiming a sort the store does not hold and the rows do not reflect.
  const sortStatus: DataTableSortStatus<T> = sort[0]
    ? {
        columnAccessor: sort[0].field as keyof T & string,
        direction: sort[0].direction,
      }
    : { columnAccessor: "" as keyof T & string, direction: "asc" };

  const handleSortStatusChange = useCallback(
    (status: DataTableSortStatus<T>) => {
      setSort([
        { field: String(status.columnAccessor), direction: status.direction },
      ]);
    },
    [setSort],
  );

  const handlePageChange = useCallback((p: number) => setPage(p), [setPage]);

  const handleClearFilters = useCallback(() => {
    setFilters({});
    setSearch("");
    setPage(1);
  }, [setFilters, setSearch, setPage]);

  const handlePageSizeChange = useCallback(
    (size: number) => {
      setPageSize(size);
      setPage(1);
    },
    [setPageSize, setPage],
  );

  // Bridge mantine-datatable's record array selection to the store's Set<id>.
  // mantine-datatable only reports records on the CURRENT page, so we diff against
  // the current page's ids and merge — otherwise every page change would wipe
  // selections made on other pages.
  const handleSelectionChange = useCallback(
    (pageSelection: T[]) => {
      const selectedPageIds = new Set(
        pageSelection.map(
          (r) => (r as Record<string, unknown>)[idAccessor] as string | number,
        ),
      );
      const next = new Set(selection);
      for (const row of records) {
        const id = (row as Record<string, unknown>)[idAccessor] as
          string | number;
        if (selectedPageIds.has(id)) next.add(id);
        else next.delete(id);
      }
      setSelection(next);
    },
    [selection, records, setSelection, idAccessor],
  );

  return (
    <Box
      ref={tableRef}
      style={{
        flex: 1,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <DataTable<T>
        striped
        withColumnBorders
        withRowBorders
        highlightOnHover
        fz={spacing.fz}
        fw={500}
        horizontalSpacing={spacing.horizontalSpacing}
        verticalSpacing={spacing.verticalSpacing}
        idAccessor={idAccessor as keyof T & string}
        columns={effectiveColumns}
        records={records}
        fetching={isLoading || isFetching || isDebouncing}
        height={tableHeight > 0 ? tableHeight : undefined}
        emptyState={
          <DataTableShellEmptyState
            error={isError}
            filtered={hasActiveFilters}
            searchScopeLabel={searchScopeLabel}
            onClearFilters={handleClearFilters}
          />
        }
        rowStyle={rowStyle}
        sortStatus={sortStatus}
        onSortStatusChange={handleSortStatusChange}
        totalRecords={paginationMeta.total}
        page={page}
        onPageChange={handlePageChange}
        recordsPerPage={pageSize}
        recordsPerPageOptions={pageSizes}
        onRecordsPerPageChange={handlePageSizeChange}
        paginationSize="xs"
        selectedRecords={disableActions ? undefined : selectedRecords}
        onSelectedRecordsChange={
          disableActions ? undefined : handleSelectionChange
        }
        selectionTrigger="cell"
        selectionColumnStyle={{ maxWidth: 32 }}
        selectionCheckboxProps={{ size: "xs" }}
        rowExpansion={rowExpansion}
      />
    </Box>
  );
}
