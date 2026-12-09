# Stock Module AI Map

## Purpose

What we are about to run out of, and what happened to a SKU.

Two routes: `/catalogue/stock`, the low-stock queue — the operational
landing, sorted worst-first — and `/catalogue/stock/[variantId]`, one
variant's append-only ledger. `inventory` §8 (contract 1.16.1) is the
contract: the queue takes no filters and only ever shows active variants of
published products; the ledger takes `?reason=`, `?date_from=`, `?date_to=`
and returns a server-computed `balance_after` per row. Everything is live —
no fixtures remain.

## Module type

`[MULTI_PAGE]`. The ledger earns its own route rather than a drawer —
`decisions.md` §2: a paginated table is ruled out of an overlay
(`DESIGN.md` 5F), and a SKU's history is _"the thing one operator sends
another."_

## Routes

| Route                          | `app/` file                                        | Renders             |
| ------------------------------ | -------------------------------------------------- | ------------------- |
| `/catalogue/stock`             | `app/(admin)/catalogue/stock/page.tsx`             | `ModuleStock`       |
| `/catalogue/stock/[variantId]` | `app/(admin)/catalogue/stock/[variantId]/page.tsx` | `ModuleStockLedger` |

## Files

| File                                | Holds                                                                                                                                                                                        |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stock.types.ts`                    | `StockMovement` (with `balance_after`), `StockVariant` (= `VariantAdmin`) / `LowStockVariant` alias, `StockReason`, ledger filter types, form values                                         |
| `stock.constants.ts`                | Explainers, tone maps, `REASON_FILTER_OPTIONS` (six), `WRITABLE_REASON_OPTIONS` (four), `StockErrorCode`, `stockErrorCode`/`Details`/`Status`, `stockRefusalFor`, `insufficientStockMessage` |
| `stock.keys.ts`                     | `createQueryKeys` × 2 — array form only                                                                                                                                                      |
| `stock.utils.ts`                    | `signedQuantity`; the ledger filter builders (`buildLedgerQueryFilters`, `ledgerDateRangeError`) and `parseDateParam`/`formatDateParam`                                                      |
| `stock.api.ts`                      | `listLowStockVariants`, `getVariantSummary` (`GET variants/<id>/`), `listStockMovements` (+ filters), `createStockMovement`                                                                  |
| `stock.fixtures.ts`                 | **Retired stub (`export {}`) — delete with `git rm`.** Nothing references it                                                                                                                 |
| `stock.hooks.ts`                    | `useVariantSummary`, `useCreateStockMovement` — the paginated reads live in each page's own `queryGetFn`                                                                                     |
| `stock.columns.tsx`                 | Both column sets — the queue's and the ledger's (Balance column included)                                                                                                                    |
| `stock.tsx`                         | `/catalogue/stock` — `ModuleStock`                                                                                                                                                           |
| `pages/ledger/stock-ledger.tsx`     | `/catalogue/stock/[variantId]` — `ModuleStockLedger`; owns the filter state                                                                                                                  |
| `components/record-movement-modal/` | The four-reason form, the direction control, the inline insufficient-stock message                                                                                                           |
| `components/ledger-filters-bar/`    | Reason select + From/To date inputs; rendered through `headerRight`, resets the page on change                                                                                               |
| `components/page-range-guard/`      | Recovers from a translated out-of-range page — see risk 4                                                                                                                                    |

## Known risks — read before editing

**1. The variant shape is the contract's own.**
Since 1.3.0 every `VariantAdmin` carries `product_id`/`product_name`, and
`GET /inventory/variants/<id>/` exists. `StockVariant` mirrors `VariantAdmin`;
`LowStockVariant` is kept as an alias because the barrel and `modules/overview`
import that name. Do not re-add invented fields.

**2. `getVariantSummary` is the ledger's deep-link source.**
A variant leaves the low-stock queue the moment a movement lifts it above
threshold — exactly when a shared ledger link is most likely to be opened — so
the header is read from `GET /inventory/variants/<id>/`, never from the
queue. A 404 resolves `null` (not-found screen); other errors reject.

**3. The four writable reasons are a fixed list, not `Object.values(StockReason)`.**
`sale` and `cancellation_return` are order-driven and **rejected** by
`POST .../stock-movements/`. `WRITABLE_REASON_OPTIONS` is hand-written to four
entries. The ledger's **filter** is the opposite: `REASON_FILTER_OPTIONS`
offers all six, because filtering on `sale` is valid.

**4. An out-of-range page is translated to empty at the API layer, and recovered from at the table layer.**
`inventory` §9: an out-of-range `?page=` is a plain 404. `stock.api.ts` catches
it (`isPageOutOfRange`) and returns an empty, zero-total page; `PageRangeGuard`
(rendered through `headerRight`) resets to page 1. **Do not remove either half
on its own.** The filter bar also resets to page 1 on every change.

**5. The low-stock queue's empty state is layered, not overridden.**
`QueueStatus` (inline in `stock.tsx`) adds _"Nothing is running low"_ next to
the header controls when the query resolves to zero rows; the shell's generic
body copy still renders underneath.

**6. `balance_after` is the server's — never compute a running balance.**
It is correct on any page and under any filter. The Balance column renders it
as given.

**7. Ledger dates are Nepal-time calendar days, sent as picked.**
`?date_from=`/`?date_to=` are `YYYY-MM-DD`, inclusive, read by the server as
Nepal days. `formatDateParam` reads the picker's **local** getters (never
`toISOString`, which shifts the day) and sends the string with no timezone
arithmetic. An inverted range is dropped client-side and flagged inline —
the server would answer `VALIDATION_ERROR`.

**8. `created_at` has no BS twin — do not add `created_at_bs`.**
`inventory` §8 gives `StockMovement` a plain ISO timestamp. `LEDGER_COLUMNS`'s
`dateColumn` uses `format: formatGregorianDateTime`.

**9. `created_by_username: null` renders "System", never blank.**
`inventory` §4: null only on an order-driven row.

**10. Nothing here is superadmin-gated, and there is no `useCanUse` anywhere in this module.**
The ledger is append-only and has no delete to gate.

**11. The ledger's `queryKey` is a flat string tuple.**
`DataTableShellProps.queryKey` is `string | readonly string[]`.
`ModuleStockLedger` keys its table
`[...stockMovementKeys.lists(), variantId, reason, dateFrom, dateTo]`, and
`useCreateStockMovement` invalidates `stockMovementKeys.lists()` — a prefix of
every ledger key. A params-object key would not be a prefix and would match
nothing.

**12. Filter values live in `ModuleStockLedger`, not the bar.**
`forceFilters` is a prop on `<DataTableShell>`, so the state is owned one level
up and the bar (inside the shell's context, for `useTableStore`) is controlled.

## What not to touch

- The four-entry `WRITABLE_REASON_OPTIONS` list — risk 3.
- The reason-first, direction-second order in `RecordMovementModal`.
- Either half of the out-of-range handling — risk 4.
- `dateColumn`'s `format: formatGregorianDateTime` on `created_at` — risk 8.
- The `created_by_username ?? SYSTEM_ACTOR_LABEL` fallback — risk 9.
- The ledger's flat-tuple `queryKey` and the matching `.lists()`
  invalidation — risk 11.
- `formatDateParam`'s local getters — risk 7.
