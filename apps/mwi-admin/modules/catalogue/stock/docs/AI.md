# Stock Module AI Map

## Purpose

What we are about to run out of, and what happened to a SKU.

Two routes: `/catalogue/stock`, the low-stock queue — the operational
landing, sorted worst-first — and `/catalogue/stock/[variantId]`, one
variant's append-only ledger. `inventory` §8 is the whole contract: three
endpoints, no filters anywhere, and a queue that only ever shows active
variants of published products.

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

| File                                | Holds                                                                                                                                                    |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stock.types.ts`                    | `StockMovement`, `StockReason`/`WritableStockReason`, `LowStockVariant`, the movement form values                                                        |
| `stock.constants.ts`                | Every explainer, the tone maps, `StockErrorCode`, `stockErrorCode`/`Details`/`Status`, `STOCK_ERROR`, `stockRefusalFor`, `insufficientStockMessage`      |
| `stock.keys.ts`                     | `createQueryKeys` × 2 — array form only                                                                                                                  |
| `stock.utils.ts`                    | `signedQuantity` — the one place the movement's sign is computed                                                                                         |
| `stock.api.ts`                      | The API seam. Real signatures, stubbed bodies; every function names its method, path and error codes, with a call snippet where the shape is not obvious |
| `stock.fixtures.ts`                 | The stand-in server. **Enforces the rules**, not just the shapes. Delete on go-live                                                                      |
| `stock.hooks.ts`                    | `useVariantSummary`, `useCreateStockMovement` — the paginated reads live in each page's own `queryGetFn`                                                 |
| `stock.columns.tsx`                 | Both column sets — the queue's and the ledger's                                                                                                          |
| `stock.tsx`                         | `/catalogue/stock` — `ModuleStock`                                                                                                                       |
| `pages/ledger/stock-ledger.tsx`     | `/catalogue/stock/[variantId]` — `ModuleStockLedger`                                                                                                     |
| `components/record-movement-modal/` | The four-reason form, the direction control, the inline insufficient-stock message                                                                       |
| `components/page-range-guard/`      | Recovers from a translated out-of-range page — see risk 4                                                                                                |

## Known risks — read before editing

**1. `LowStockVariant` is not read off the contract — it is the gap made explicit.**
`inventory` §4's `VariantAdmin` carries no product back-reference, and §8's
three stock endpoints include no single-variant GET. Both screens need
product identity anyway: the queue's Product column, and the ledger's header,
which has to render from nothing but the id in a shared URL. `LowStockVariant`
adds `product_id`/`product_name` to what `VariantAdmin` actually declares.
This is a **documented assumption**, and the real blocker sits one level
deeper — see risk 2.

**2. `getVariantSummary` has no endpoint behind it, and the queue cannot stand in for one.**
The ledger route is a confirmed deep-link surface — `decisions.md` §2 calls
it _"the thing one operator sends another."_ A variant leaves the low-stock
queue the moment a movement brings it back above threshold, which is exactly
the case a shared link is most likely to be opened for — so sourcing the
ledger header from whatever the queue already fetched would break for the
realistic case, not just the unlucky one. `stock.api.ts`'s docblock on
`getVariantSummary` names this plainly. **At the Phase 10 cutover this needs
either a new backend endpoint or a different data path** — it is the one
thing in this module the contract genuinely does not answer.

**3. The four writable reasons are a fixed list, not `Object.values(StockReason)`.**
`sale` and `cancellation_return` are order-driven and **rejected** by
`POST .../stock-movements/` (`inventory` §8). `WRITABLE_REASON_OPTIONS` is
hand-written to four entries for exactly this reason — deriving it from the
six-value `StockReason` union would silently re-offer two values the API
refuses the moment the union is read generically anywhere.

**4. An out-of-range page is translated to empty at the API layer, and recovered from at the table layer — two different fixes for two different halves of one problem.**
`inventory` §9: an out-of-range `?page=` is a plain 404, DRF paginator
behaviour, not a real error. `stock.api.ts` catches it (`isPageOutOfRange`)
and returns an empty, zero-total page instead of rejecting — that is what
stops `DataTableShell` from rendering a failure screen. But the table's own
page number is still parked wherever the stale bookmark left it, and nothing
about a successful-looking empty response moves it back. `PageRangeGuard`
is the other half: rendered through `headerRight` (proven safe by
`DataTableShell.md`'s own words — `useTableStore`/`useTableData` _"work
inside the shell"_), it watches for `total === 0` on a `page > 1` and resets
to page 1. **Do not remove either half on its own** — the first without the
second leaves an empty table nobody can get out of without reloading; the
second without the first has nothing to react to, because every out-of-range
request would still throw.

**5. The low-stock queue's empty state is layered, not overridden.**
`DataTableShellEmptyState`'s "Nothing here yet" copy is fixed — there is no
shell prop that replaces it. `QueueStatus` (inline in `stock.tsx`) adds
_"Nothing is running low"_ next to the header controls when the query
resolves to zero rows; the generic body copy still renders underneath it.
This is a real constraint of the primitive, not an oversight — if
`DataTableShell` ever grows an `emptyState` override, this is the first
place to simplify.

**6. `stock_cached` is derived from its own seed movements, never hand-set.**
`stock.fixtures.ts` seeds every variant's opening figures as movement rows
first, then computes `stock_cached` as their sum — the same rule the real
API enforces (_"starts at 0 and only ever changes through a stock
movement"_). A future edit that adds a variant by setting `stock_cached`
directly would be seeding a number the ledger cannot explain.

**7. Three seeded variants look eligible for the queue and are not — on purpose.**
A draft product's variant, an inactive variant of a published product, and a
comfortably-in-stock variant are all seeded deliberately. The first two prove
the exclusion rules are enforced by the fixture, not merely typed; the third
proves `getVariantSummary` still resolves a variant the queue would never
show — the scenario risk 2 is about.

**8. `created_at` has no BS twin — do not add `created_at_bs`.**
Unlike `orders`/`audit`, `inventory` §8 gives `StockMovement` a plain ISO
timestamp with nothing beside it. `LEDGER_COLUMNS`'s `dateColumn` uses
`format: formatGregorianDateTime` rather than `bsAccessor`, because the raw
value has no display-ready form of its own — `dateColumn`'s "rendered as
given" default would otherwise show the unformatted ISO string.

**9. `created_by_username: null` renders "System", never blank.**
`inventory` §4: null only on an order-driven row. `LEDGER_COLUMNS`'s `By`
column and the fixture's `sale`/`cancellation_return` rows both encode this;
losing either one makes a system-driven row look like it happened with no
explanation.

**10. Nothing here is superadmin-gated, and there is no `useCanUse` anywhere in this module.**
The ledger is append-only and has no delete to gate. Adding one would be
inventing a permission the contract does not ask for.

**11. The ledger's `queryKey` is a flat string tuple, not `stockMovementKeys.list({ variantId })`.**
`DataTableShellProps.queryKey` is typed `string | readonly string[]` — no
object is allowed anywhere in it. `ModuleStockLedger` keys its table
`[...stockMovementKeys.lists(), variantId]`, and `useCreateStockMovement`
invalidates with `stockMovementKeys.lists()` (not `.list({ variantId })`) to
match it — React Query invalidates by prefix, and a params-object key is a
_different_ key, not a prefix, so invalidating the params form would match
nothing and a just-recorded movement would stay invisible until a manual
reload. `.list({ params })` is still correct everywhere else in the repo
(`useQuery` calls, `createResourceApi`) — this constraint is specific to
`DataTableShell`'s own prop.

## What not to touch

- The four-entry `WRITABLE_REASON_OPTIONS` list — risk 3.
- The reason-first, direction-second order in `RecordMovementModal` — a bare
  signed quantity field is how a stock-take becomes a write-off.
- Either half of the out-of-range handling — risk 4.
- The derive-then-sum order in `stock.fixtures.ts` — risk 6.
- The three deliberately-excluded seed variants — risk 7.
- `dateColumn`'s `format: formatGregorianDateTime` on `created_at` — risk 8.
- The `created_by_username ?? SYSTEM_ACTOR_LABEL` fallback — risk 9.
- The ledger's flat-tuple `queryKey` and the matching `.lists()`
  invalidation — risk 11.
