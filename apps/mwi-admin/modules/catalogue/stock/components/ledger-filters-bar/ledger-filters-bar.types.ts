import type { StockLedgerFilterState } from "../../stock.types";

export interface LedgerFiltersBarProps {
  value: StockLedgerFilterState;
  onChange: (next: StockLedgerFilterState) => void;
}
