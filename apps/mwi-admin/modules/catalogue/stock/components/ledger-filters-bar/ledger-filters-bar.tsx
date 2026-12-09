"use client";

import { useTableStore } from "@peppermint/admin";
import { Button, DateInput, Group, Select, Stack, Text } from "@peppermint/ui";

import {
  DEFAULT_LEDGER_FILTER_STATE,
  LEDGER_DATE_NOTE,
  REASON_FILTER_OPTIONS,
} from "../../stock.constants";
import type { StockLedgerFilterState, StockReason } from "../../stock.types";
import {
  formatDateParam,
  hasActiveLedgerFilters,
  ledgerDateRangeError,
  parseDateParam,
} from "../../stock.utils";
import type { LedgerFiltersBarProps } from "./ledger-filters-bar.types";

/**
 * The ledger's three filters — `inventory` §8: `?reason=` (all six reasons),
 * `?date_from=` / `?date_to=` (inclusive Nepal-time days).
 *
 * Rendered through `DataTableShell`'s `headerRight`, the one extension point
 * inside the shell's own context, so `useTableStore` can reset the table to
 * page 1 on every change — `forceFilters` is never cleared by the store and
 * does not move the page on its own. The *values* are owned by
 * `ModuleStockLedger`, because `forceFilters` is a prop on the shell itself.
 *
 * The picked day is sent as `YYYY-MM-DD` with no timezone arithmetic: the
 * server reads it as a Nepal day (`stock.utils.ts`'s `formatDateParam`).
 */
export function LedgerFiltersBar({ value, onChange }: LedgerFiltersBarProps) {
  const useTable = useTableStore();
  const setPage = useTable((state) => state.setPage);

  function update(patch: Partial<StockLedgerFilterState>) {
    onChange({ ...value, ...patch });
    setPage(1);
  }

  function clearAll() {
    onChange(DEFAULT_LEDGER_FILTER_STATE);
    setPage(1);
  }

  const rangeError = ledgerDateRangeError(value);

  return (
    <Stack gap={6}>
      <Group align="flex-end" gap="xs" wrap="wrap">
        <Select
          aria-label="Filter by reason"
          clearable
          data={REASON_FILTER_OPTIONS}
          label="Reason"
          onChange={(next) => update({ reason: (next as StockReason) ?? "" })}
          placeholder="Any"
          size="xs"
          value={value.reason || null}
          w={170}
        />
        <DateInput
          aria-label="From date"
          clearable
          label="From"
          onChange={(next) =>
            update({ dateFrom: formatDateParam(next as Date | null) })
          }
          placeholder="Any"
          size="xs"
          value={parseDateParam(value.dateFrom)}
          valueFormat="D MMM YYYY"
          w={140}
        />
        <DateInput
          aria-label="To date"
          clearable
          label="To"
          onChange={(next) =>
            update({ dateTo: formatDateParam(next as Date | null) })
          }
          placeholder="Any"
          size="xs"
          value={parseDateParam(value.dateTo)}
          valueFormat="D MMM YYYY"
          w={140}
        />
        {hasActiveLedgerFilters(value) ? (
          <Button onClick={clearAll} size="xs" variant="subtle">
            Clear filters
          </Button>
        ) : null}
      </Group>

      {rangeError ? (
        <Text c="red" fz="xs">
          {rangeError}
        </Text>
      ) : (
        <Text c="dimmed" fz="xs">
          {LEDGER_DATE_NOTE}
        </Text>
      )}
    </Stack>
  );
}
