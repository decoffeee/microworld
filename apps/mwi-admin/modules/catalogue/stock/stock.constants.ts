import type { StatusToneMap } from "@peppermint/admin";

import type { ApiErrorDetails } from "@/lib/types";

import type {
  Availability,
  StockLedgerFilterState,
  StockReason,
  WritableStockReason,
} from "./stock.types";

/**
 * The stock module's words and its error codes.
 *
 * Same shape as `taxonomy.constants.ts` and `products.constants.ts`: most
 * strings exist to say something the contract enforces but the screen would
 * not otherwise reveal.
 */

export const STOCK_QUEUE_LABEL = "Low stock";

/**
 * `decisions.md` §6 / `inventory` §8: the queue's coverage line. Rendered as
 * `moduleInfo.description` — the screen has to say what it covers, or an
 * operator trusting it as the whole picture is the failure mode this
 * sentence prevents. A draft product's depleted variant never appears here.
 */
export const LOW_STOCK_SCOPE_NOTE =
  "Active variants of published products only. A draft product's depleted variant never appears here.";

/** Shown next to the header when the queue's query resolves to zero rows. */
export const QUEUE_EMPTY_NOTE = "Nothing is running low.";

export const LEDGER_MOVEMENTS_LABEL = "Movements";

/** `inventory` §8: `?reason=`, `?date_from=`, `?date_to=`; no ordering param. */
export const LEDGER_ORDER_NOTE =
  "Newest first. Balance is the stock after each row.";

/** `inventory` §8: dates are Nepal-time calendar days, inclusive. */
export const LEDGER_DATE_NOTE =
  "Dates are Nepal calendar days, both ends included.";

export const LEDGER_DATE_RANGE_ERROR = "“From” must not be after “To”.";

export const LEDGER_FILTERED_EMPTY_NOTE = "No movements match these filters.";

export const DEFAULT_LEDGER_FILTER_STATE: StockLedgerFilterState = {
  reason: "",
  dateFrom: "",
  dateTo: "",
};

/** `inventory` §8: append-only, no update, no delete. */
export const LEDGER_APPEND_ONLY_NOTE =
  "This record is append-only. There is no edit or delete — a correction is a new row.";

/** `inventory` §4: `created_by_username` is `null` on an order-driven row. */
export const SYSTEM_ACTOR_LABEL = "System";

export const VARIANT_NOT_FOUND_TITLE = "Variant not found";
export const VARIANT_NOT_FOUND_NOTE =
  "This link may be stale, or the variant may have been removed.";

// ─── Tones — decisions.md §1: two jobs, ink and red ───────────────────────────

export const AVAILABILITY_TONES: StatusToneMap<Availability> = {
  out_of_stock: { label: "Out of stock", color: "red" },
  low_stock: { label: "Low stock", color: "ink" },
  in_stock: { label: "In stock", color: "gray" },
};

/**
 * All six reasons carry a tone — the ledger renders `sale` and
 * `cancellation_return` read-only, so the map has to cover them even though
 * the movement form never writes them.
 */
export const REASON_TONES: StatusToneMap<StockReason> = {
  damage: { label: "Damage", color: "red" },
  correction: { label: "Correction", color: "ink" },
  initial: { label: "Initial stock", color: "gray" },
  goods_received: { label: "Goods received", color: "gray" },
  sale: { label: "Sale", color: "gray" },
  cancellation_return: { label: "Cancelled / returned", color: "gray" },
};

/**
 * The ledger's reason filter — **all six**, unlike the movement form:
 * filtering on `sale` is valid even though writing it is not.
 */
export const REASON_FILTER_OPTIONS: { value: StockReason; label: string }[] = (
  Object.entries(REASON_TONES) as [StockReason, { label: string }][]
).map(([value, tone]) => ({ value, label: tone.label }));

// ─── The movement form ─────────────────────────────────────────────────────

/**
 * The four reasons the HTTP API accepts. `inventory` §8: *"`sale` and
 * `cancellation_return` are order-driven and rejected here."* Offering all
 * six would let an operator pick a value the API refuses, and the refusal
 * would read as a bug rather than a rule.
 */
export const WRITABLE_REASON_OPTIONS: {
  value: WritableStockReason;
  label: string;
}[] = [
  { value: "initial", label: "Initial stock" },
  { value: "goods_received", label: "Goods received" },
  { value: "correction", label: "Correction" },
  { value: "damage", label: "Damage" },
];

/**
 * Which control sets the sign, per reason.
 *
 * `initial`/`goods_received` only ever add — a positive `NumberInput`,
 * `min={1}`. `correction`/`damage` can go either way — a direction
 * `SegmentedControl` plus a positive magnitude, negated at submit
 * (`stock.utils.ts`'s `signedQuantity`). This is why `reason` is chosen
 * first and decides the control, rather than the other way round.
 */
export function reasonTakesDirection(reason: WritableStockReason): boolean {
  return reason === "correction" || reason === "damage";
}

export const DIRECTION_OPTIONS: { value: "add" | "remove"; label: string }[] = [
  { value: "add", label: "Add" },
  { value: "remove", label: "Remove" },
];

// ─── Reading an error ────────────────────────────────────────────────────────

/** Every code this module's endpoints emit. From the digest's Error codes table. */
export type StockErrorCode =
  | "INVENTORY_STOCK_QUANTITY_INVALID"
  | "INVENTORY_STOCK_INSUFFICIENT"
  | "VALIDATION_ERROR"
  | "PERMISSION_DENIED"
  | "NOT_FOUND";

interface ApiErrorShape {
  response?: {
    status?: number;
    data?: { error?: { code?: string; details?: ApiErrorDetails } };
  };
  status?: number;
  error?: { code?: string; details?: ApiErrorDetails };
}

/** The `error.code` from a rejection. Reads the Axios shape and the client's normalised one. */
export function stockErrorCode(error: unknown): StockErrorCode | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  const code = shape?.response?.data?.error?.code ?? shape?.error?.code;
  return code as StockErrorCode | undefined;
}

export function stockErrorDetails(error: unknown): ApiErrorDetails | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  return shape?.response?.data?.error?.details ?? shape?.error?.details;
}

/**
 * The HTTP status behind a rejection.
 *
 * Needed for exactly one thing: `isPageOutOfRange` (`lib/pagination.ts`)
 * distinguishes "this page is empty" from a real error by the status *and*
 * the page number, not by `error.code` alone.
 */
export function stockErrorStatus(error: unknown): number | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  return shape?.response?.status ?? shape?.status;
}

/**
 * `INVENTORY_STOCK_INSUFFICIENT`'s message, read off `error.details` and
 * stated the way the operator needs it — both numbers named. A response is
 * free to send either as a number or a numeral string, so both are accepted.
 *
 * Returns `undefined` when the details do not carry both numbers, so the
 * caller can fall back to a generic sentence rather than print "undefined on
 * hand".
 */
export function insufficientStockMessage(error: unknown): string | undefined {
  const details = stockErrorDetails(error);
  const onHand = asNumber(details?.on_hand);
  const requested = asNumber(details?.requested);
  if (onHand === undefined || requested === undefined) return undefined;
  return `${onHand} on hand; you are removing ${requested}.`;
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isNaN(parsed) ? undefined : parsed;
  }
  return undefined;
}

/**
 * The sentence for a failed write, where a one-line message is enough.
 *
 * `INVENTORY_STOCK_INSUFFICIENT` still gets a line here — a background toast
 * fires for every rejection (`useAppMutation`: "there is no silent-error
 * mode") — but the specific on-hand-versus-requested sentence is rendered
 * inline on the quantity field by `RecordMovementModal`, from
 * `insufficientStockMessage` above, not from this generic table.
 */
export function stockRefusalFor(error: unknown): string {
  switch (stockErrorCode(error)) {
    case "INVENTORY_STOCK_QUANTITY_INVALID":
      return "Enter a quantity — it can't be zero.";
    case "INVENTORY_STOCK_INSUFFICIENT":
      return "There isn't enough stock for that.";
    case "VALIDATION_ERROR":
      // A reserved `reason` reaching the API is a bug in the form, not
      // something the operator did — the form only ever offers four values.
      return "That could not be saved. Try again, or refresh the page.";
    case "PERMISSION_DENIED":
      // Should be unreachable: nothing here is superadmin-gated.
      return "That action is not available.";
    default:
      return "That could not be saved.";
  }
}
