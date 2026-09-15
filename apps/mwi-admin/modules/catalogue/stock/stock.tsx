"use client";

import { useState } from "react";

import Link from "next/link";

import {
  DataTableShell,
  ModuleErrorBoundary,
  useTableData,
} from "@peppermint/admin";
import { Group, Text } from "@peppermint/ui";
import "@peppermint/ui/styles/datatable.css";
import { CheckCircleIcon } from "@peppermint/ui/icons";

import * as api from "./stock.api";
import { buildLowStockColumns } from "./stock.columns";
import {
  LOW_STOCK_SCOPE_NOTE,
  QUEUE_EMPTY_NOTE,
  STOCK_QUEUE_LABEL,
} from "./stock.constants";
import { lowStockKeys } from "./stock.keys";
import { PageRangeGuard } from "./components/page-range-guard";
import { RecordMovementModal } from "./components/record-movement-modal";
import type { LowStockVariant } from "./stock.types";

/**
 * `/catalogue/stock` — the low-stock queue.
 *
 * **The question:** what are we about to run out of?
 *
 * `decisions.md` §6 / `inventory` §8: paginated, lowest-stock-first,
 * server-ordered with no param — and no filters, no tabs, no sort, because
 * the endpoint takes none. `hideToolbar` removes the search box along with
 * them: this backend has nothing behind it, and a box that silently
 * searches nothing is worse than no box (CLAUDE.md's own rule for a
 * documented API — "do not build filter UI that cannot be wired").
 *
 * The page is otherwise thin on purpose: `DataTableShell`'s own header *is*
 * the page header (`moduleInfo.label`/`description`), so there is no second
 * title stacked above it the way `ModuleTaxonomy` stacks one above its tabs.
 *
 * ## Why this table has no bulk actions
 *
 * There is nothing to bulk-act on — a movement is recorded one variant at a
 * time, and there is no delete. `disableActions` removes the checkbox
 * column and the selection bar together.
 *
 * ## The empty state is good news, and the shell can't say that on its own
 *
 * `DataTableShellEmptyState`'s "nothing here yet" copy is fixed and not
 * overridable from a shell consumer. `QueueStatus` below is the extension
 * point the shell actually offers: `headerRight` renders inside the same
 * `DataTableWrapper` context as the table (`DataTableShell.md`, "Context"),
 * so `useTableData` can tell a genuinely empty queue from one still loading,
 * and add the one sentence the generic copy cannot: nothing is running low.
 */
export function ModuleStock() {
  const [recording, setRecording] = useState<LowStockVariant | null>(null);
  const columns = buildLowStockColumns((row) => setRecording(row));

  return (
    <ModuleErrorBoundary moduleName={STOCK_QUEUE_LABEL} resetKeys={[]}>
      <DataTableShell<LowStockVariant>
        enableServerQuery
        columns={columns}
        dataKey="rows"
        defaultPageSize={20}
        disableActions
        headerRight={<QueueStatus />}
        hideToolbar
        idAccessor="id"
        linkComponent={Link}
        moduleInfo={{
          name: "low-stock-variants",
          label: STOCK_QUEUE_LABEL,
          description: LOW_STOCK_SCOPE_NOTE,
        }}
        paginationKey="meta"
        queryGetFn={async (params) => {
          const { rows, total } = await api.listLowStockVariants({
            page: params?.page,
            pageSize: params?.pageSize,
          });
          return { rows, meta: { total } };
        }}
        queryKey={lowStockKeys.lists()}
      />

      {recording ? (
        <RecordMovementModal
          onClose={() => setRecording(null)}
          onRecorded={() => setRecording(null)}
          opened
          variantId={recording.id}
          variantLabel={`${recording.product_name} — ${recording.name_suffix || recording.sku}`}
        />
      ) : null}
    </ModuleErrorBoundary>
  );
}

/** Renders through `headerRight` — see the module docblock above. */
function QueueStatus() {
  const { isLoading, isFetching, rows, total } =
    useTableData<LowStockVariant>();

  return (
    <>
      <PageRangeGuard />
      {!isLoading && !isFetching && total === 0 && rows.length === 0 ? (
        <Group gap={4} wrap="nowrap">
          <CheckCircleIcon aria-hidden size={14} />
          <Text size="xs">{QUEUE_EMPTY_NOTE}</Text>
        </Group>
      ) : null}
    </>
  );
}

export default ModuleStock;
