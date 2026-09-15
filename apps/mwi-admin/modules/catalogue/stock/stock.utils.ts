import { reasonTakesDirection } from "./stock.constants";
import type { StockMovementFormValues } from "./stock.types";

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
