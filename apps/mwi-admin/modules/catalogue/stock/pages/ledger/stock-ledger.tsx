"use client";

import { useMemo, useState } from "react";

import Link from "next/link";
import { useParams } from "next/navigation";

import {
  DataTableShell,
  ModuleErrorBoundary,
  StatusBadge,
  type FilterState,
} from "@peppermint/admin";
import { Button, Group, Skeleton, Stack, Text, Title } from "@peppermint/ui";
import "@peppermint/ui/styles/datatable.css";
import { HashIcon, StackIcon } from "@peppermint/ui/icons";

import * as api from "../../stock.api";
import { LEDGER_COLUMNS } from "../../stock.columns";
import {
  AVAILABILITY_TONES,
  DEFAULT_LEDGER_FILTER_STATE,
  LEDGER_APPEND_ONLY_NOTE,
  LEDGER_MOVEMENTS_LABEL,
  LEDGER_ORDER_NOTE,
  VARIANT_NOT_FOUND_NOTE,
  VARIANT_NOT_FOUND_TITLE,
} from "../../stock.constants";
import { stockMovementKeys } from "../../stock.keys";
import { useVariantSummary } from "../../stock.hooks";
import { buildLedgerQueryFilters } from "../../stock.utils";
import { LedgerFiltersBar } from "../../components/ledger-filters-bar";
import { PageRangeGuard } from "../../components/page-range-guard";
import { RecordMovementModal } from "../../components/record-movement-modal";
import type {
  StockMovement,
  StockMovementQueryFilters,
} from "../../stock.types";

/**
 * `/catalogue/stock/[variantId]` — one variant's ledger.
 *
 * **The question:** what happened to this SKU?
 *
 * `decisions.md` §2: a route, not a drawer — a paginated table is ruled out
 * of an overlay (`DESIGN.md` 5F), and this is *"the thing one operator sends
 * another"*, which is the deep-linkability override that earns
 * `catalogue/stock` its second route.
 *
 * ## Standalone by construction
 *
 * The id comes from the route param alone — no row, no router state, no
 * assumption that the operator arrived from the queue. `useVariantSummary`
 * resolves `null` for an unknown id rather than throwing, so a stale or
 * mistyped link renders {@link VARIANT_NOT_FOUND_TITLE} instead of crashing
 * the page. The lookup is `GET /inventory/variants/<id>/`.
 *
 * ## Filters
 *
 * `inventory` §8: `?reason=` (all six), `?date_from=` / `?date_to=`
 * (inclusive Nepal-time days); there is still no ordering param. The values
 * live here because `forceFilters` is a prop on the shell; `LedgerFiltersBar`
 * renders through `headerRight` so it can reset the page. `balance_after` is
 * a server column — never a client-side running total.
 *
 * ## One thing this screen has to say, because it is not guessable
 *
 * `LEDGER_APPEND_ONLY_NOTE` — there is no edit and no delete on a stock
 * movement. A correction is a new row, and the table has no controls that
 * would suggest otherwise.
 */
export function ModuleStockLedger() {
  const params = useParams<{ variantId: string }>();
  const variantId = params.variantId;
  const [recording, setRecording] = useState(false);
  const [filters, setFilters] = useState(DEFAULT_LEDGER_FILTER_STATE);

  const summary = useVariantSummary(variantId);
  const forceFilters = useMemo<FilterState>(
    () => buildLedgerQueryFilters(filters) as FilterState,
    [filters],
  );

  if (summary.isLoading) {
    return (
      <Stack gap="md" p="lg">
        <Skeleton height={28} width={280} />
        <Skeleton height={16} width={180} />
        <Skeleton height={280} />
      </Stack>
    );
  }

  if (summary.isError) {
    return (
      <Stack align="flex-start" gap="xs" p="lg">
        <Text size="sm">This ledger could not be loaded.</Text>
        <Button onClick={() => summary.refetch()} size="xs" variant="default">
          Try again
        </Button>
      </Stack>
    );
  }

  const variant = summary.data;
  if (!variant) {
    return (
      <Stack align="flex-start" gap="xs" p="lg">
        <Title order={2} size="h4">
          {VARIANT_NOT_FOUND_TITLE}
        </Title>
        <Text c="dimmed" size="sm">
          {VARIANT_NOT_FOUND_NOTE}
        </Text>
        <Button
          component={Link}
          href="/catalogue/stock"
          size="xs"
          variant="default"
        >
          Back to low stock
        </Button>
      </Stack>
    );
  }

  return (
    <ModuleErrorBoundary moduleName="Stock ledger" resetKeys={[variantId]}>
      <Stack gap="md" p="lg">
        <Group align="flex-start" justify="space-between" wrap="wrap">
          <Stack gap={4}>
            <Title order={1} size="h3">
              {variant.product_name}
              {variant.name_suffix ? ` — ${variant.name_suffix}` : ""}
            </Title>
            <Group gap="xs">
              <Text c="dimmed" size="sm">
                {variant.sku}
              </Text>
              <StatusBadge
                tones={AVAILABILITY_TONES}
                value={variant.availability}
              />
            </Group>
          </Stack>

          <Group gap="md" wrap="nowrap">
            <Group gap={6} wrap="nowrap">
              <StackIcon aria-label="Stock on hand" size={14} />
              <Text size="sm">{variant.stock_cached} on hand</Text>
            </Group>
            <Group gap={6} wrap="nowrap">
              <HashIcon aria-label="Low stock threshold" size={14} />
              <Text size="sm">{variant.low_stock_threshold} threshold</Text>
            </Group>
            <Button onClick={() => setRecording(true)} size="xs">
              Record movement
            </Button>
          </Group>
        </Group>

        <Stack gap={2}>
          <Text c="dimmed" size="xs">
            {LEDGER_APPEND_ONLY_NOTE}
          </Text>
          <Text c="dimmed" size="xs">
            {LEDGER_ORDER_NOTE}
          </Text>
        </Stack>

        <DataTableShell<StockMovement>
          enableServerQuery
          columns={LEDGER_COLUMNS}
          dataKey="rows"
          defaultPageSize={20}
          disableActions
          forceFilters={forceFilters}
          headerRight={
            <>
              <PageRangeGuard />
              <LedgerFiltersBar onChange={setFilters} value={filters} />
            </>
          }
          hideToolbar
          moduleInfo={{
            name: "stock-movements",
            label: LEDGER_MOVEMENTS_LABEL,
          }}
          paginationKey="meta"
          queryGetFn={async (params) => {
            const { rows, total } = await api.listStockMovements(variantId, {
              page: params?.page,
              pageSize: params?.pageSize,
              filters: (params?.filters ?? {}) as StockMovementQueryFilters,
            });
            return { rows, meta: { total } };
          }}
          // `DataTableShell`'s `queryKey` is `string | readonly string[]`, so the
          // variant and the active filters are appended as **string segments**
          // rather than passed as a params object. They still have to be in
          // the key: the ledger is per-variant, and `lists()` alone would
          // share one cache entry across every SKU and every filter.
          queryKey={[
            ...stockMovementKeys.lists(),
            variantId,
            filters.reason,
            filters.dateFrom,
            filters.dateTo,
          ]}
        />

        <RecordMovementModal
          onClose={() => setRecording(false)}
          onRecorded={() => setRecording(false)}
          opened={recording}
          variantId={variantId}
          variantLabel={`${variant.product_name} — ${variant.name_suffix || variant.sku}`}
        />
      </Stack>
    </ModuleErrorBoundary>
  );
}

export default ModuleStockLedger;
