import {
  LEDGER_DATE_RANGE_ERROR,
  reasonTakesDirection,
} from "./stock.constants";
import type {
  StockLedgerFilterState,
  StockMovementFormValues,
  StockMovementQueryFilters,
} from "./stock.types";

/**
 * The ledger filter state → the params the API accepts. An inverted range is
 * **dropped, not sent** (`date_to` before `date_from` is a `VALIDATION_ERROR`);
 * `ledgerDateRangeError` is what tells the bar to say so.
 */
export function buildLedgerQueryFilters(
  state: StockLedgerFilterState,
): StockMovementQueryFilters {
  const filters: StockMovementQueryFilters = {};
  if (state.reason) filters.reason = state.reason;
  if (!ledgerDateRangeError(state)) {
    if (state.dateFrom) filters.date_from = state.dateFrom;
    if (state.dateTo) filters.date_to = state.dateTo;
  }
  return filters;
}

export function ledgerDateRangeError(
  state: StockLedgerFilterState,
): string | undefined {
  return state.dateFrom && state.dateTo && state.dateFrom > state.dateTo
    ? LEDGER_DATE_RANGE_ERROR
    : undefined;
}

export function hasActiveLedgerFilters(state: StockLedgerFilterState): boolean {
  return Boolean(state.reason || state.dateFrom || state.dateTo);
}

/** A picker `Date` from a `YYYY-MM-DD` value — local midnight, not UTC. */
export function parseDateParam(value: string): Date | null {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * A picker's `Date` back to `YYYY-MM-DD`, from local getters — never
 * `toISOString`, which would shift the day. The wire reads this string as a
 * **Nepal-time calendar day** (`inventory` §8), so the day the operator
 * picked is sent as-is, with no timezone arithmetic on this side.
 */
export function formatDateParam(date: Date | null): string {
  if (!date) return "";
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * The one place the movement's sign is decided.
 *
 * `initial`/`goods_received` are always positive — the magnitude *is* the
 * quantity. `correction`/`damage` carry a direction, and "Remove" negates
 * the magnitude. Centralised so the form and the API boundary can never
 * compute two different numbers for one submit — see `stock.constants.ts`'s
 * `reasonTakesDirection` for which reasons this applies to.
 */
export function signedQuantity(values: StockMovementFormValues): number {
  const magnitude = typeof values.magnitude === "number" ? values.magnitude : 0;
  if (!reasonTakesDirection(values.reason)) return magnitude;
  return values.direction === "remove" ? -magnitude : magnitude;
}
