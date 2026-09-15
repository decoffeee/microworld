# Customers Module AI Map

## Purpose

Who is this shopper, and should they still be able to buy? Read-only
oversight of every shopper account — profile, addresses, activity — plus
the one lever that changes anything: block and restore.

## Module type

`[MULTI_PAGE]`. Two routes: the queue and the profile. No `new`, no `edit` —
`customers` §9 is explicit that there is no admin edit of a profile and no
admin create.

## Routes

| Route             | `app/` file                           | Renders              |
| ----------------- | ------------------------------------- | -------------------- |
| `/customers`      | `app/(admin)/customers/page.tsx`      | `ModuleCustomers`    |
| `/customers/[id]` | `app/(admin)/customers/[id]/page.tsx` | `ModuleCustomerView` |

## Files

| File                           | Holds                                                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `customers.types.ts`           | `CustomerAdminRow`/`Detail`, `Address`, `ActivityEventAdmin`, the enums, `BlockInput`/`RestoreInput`                           |
| `customers.constants.ts`       | Tone maps, labels, `STATUS_FILTER_OPTIONS`, the consequence strings, `CustomersErrorCode`, `customersRefusalFor`               |
| `customers.utils.ts`           | `consentChangesFrom`, `genericMetadataEntries`, `activityEventSubject` — the `metadata` renderer's data half                   |
| `customers.keys.ts`            | `customerKeys`, `customerActivityKeys` — array form                                                                            |
| `customers.api.ts`             | The API seam. Real signatures, stubbed bodies, the `api.*` call in each docblock                                               |
| `customers.fixtures.ts`        | The stand-in server. Enforces the block/restore refusals and the out-of-range 404. Delete on go-live                           |
| `customers.hooks.ts`           | `useCustomer`, `useBlockCustomer`, `useRestoreCustomer` — the queue and the activity table read through their own `queryGetFn` |
| `customers.columns.tsx`        | Both column sets — the queue's and the activity timeline's, including `ActivityDetail`'s `metadata` renderer                   |
| `customers.tsx`                | `/customers` — `ModuleCustomers`                                                                                               |
| `pages/view/customer-view.tsx` | `/customers/[id]` — `ModuleCustomerView`                                                                                       |

No `components/` folder. Every UI piece below the extract threshold (a field
row, an address card, the access button) is a small function local to
`customer-view.tsx`, used exactly once.

## Known risks — read before editing

**1. The status filter is a hand-built `Select`, not a column filter or a tab strip.**
`decisions.md` §6: `statusColumn`/`booleanColumn` send the accessor verbatim
as the query param, and this backend wants `?status=`, not `?is_active=`.
`customers.tsx`'s `StatusFilter` drives `DataTableShell`'s `forceFilters`
directly and resets the page itself via `useTableStore` — `forceFilters`
busts the query cache on a genuine value change (`DataTableWrapper`
stringifies it into the key) but does **not** reset the table's own page
number, so `StatusFilter` calls `setPage(1)` on every change. Do not move
this logic into a column `filter` — the accessor there would be forced to
`is_active`, which is the wrong wire name.

**2. `?status=` offers exactly two values, on purpose.**
§7/§9: any other value, and an omitted one, silently mean "all" — the
filter is **not validated** server-side. `STATUS_FILTER_OPTIONS` is a
closed, hand-written list, not a `statusOptions()` projection of a bigger
enum, and `CustomerAccessFilter` has no third value. Do not add a
free-text search box for status, and do not "complete" the filter with a
third option — there is nothing for it to mean.

**3. `?q=`'s typo tolerance on the name is not reproduced in the fixture.**
§7 documents it as a server-side property (almost certainly a trigram or
fuzzy index). `customers.fixtures.ts`'s `listCustomers` does a plain
case-insensitive substring match on name, email and phone — faithful to
_what_ the filter covers, not to _how_ forgiving it is. Do not read the
fixture's exact-substring behaviour as the contract; it is documented as an
approximation in the fixture's own docblock.

**4. Two out-of-range 404s are translated at the API layer, same as `stock.api.ts`.**
Both `listCustomers` and `listActivity` are paginated, and both hit the same
DRF paginator quirk (`inventory` §9): an out-of-range `?page=` is a plain
`NOT_FOUND`, not an empty page. `customers.api.ts` catches it
(`isPageOutOfRange`) and returns an empty, zero-total page instead of
rejecting, so `customers.tsx` and the activity table's `queryGetFn` can call
these functions directly with no wrapping hook. **Unlike `stock`, this
module has no `PageRangeGuard`** — the queue and the activity table both
default to page 1 on mount and neither is a bookmarked deep link in the way
`/catalogue/stock/[variantId]` is, so the gap `PageRangeGuard` exists to
close (a stale page number with nothing to show) was judged unlikely enough
not to build twice. If a future change makes either list reachable at a
specific page (e.g. a `?page=` deep link), add the guard then.

**5. `metadata` renders inside the activity table's own `Detail` column, not on the page.**
`customers.columns.tsx`'s `ActivityDetail` checks `consentChangesFrom`
first (the one documented shape — a before/after pair) and falls back to
`activityEventSubject` (a product name or search term) and then
`genericMetadataEntries` (anything else, as a plain key/value list). All
three live in the column definition because the requirements doc's
"rendered generically" is a property of one table cell, not of the page —
do not move this into `customer-view.tsx`.

**6. Block and restore are not symmetrical, and neither shows a success toast.**
§7: block's `reason` is required (`openReasonConfirmModal`); restore's is
optional, and this module chose not to collect one at all (plainer
`modals.openConfirmModal`, sending `{}`). Neither mutation notifies on
success — the header's `StatusBadge` and its own button swap from Block to
Restore (or back), and the consequence (every session revoked; lockout
cleared) was already stated in the confirm dialogue before the press, same
reasoning as `orders.hooks.ts`'s `useTransitionOrder`. Both write the
response straight into `customerKeys.detail(id)` (§7: both return the full
`CustomerAdminDetail`) and invalidate `customerKeys.lists()`, because
`is_active` is a queue column.

**7. `openReasonConfirmModal`'s `minLength` is left at its default (10), not tied to the contract's ≤255 max.**
The primitive has no `maxLength` option (`usage-doc/admin/actions.md`), so
the ≤ 255 ceiling on `reason` is enforced server-side only, as
`VALIDATION_ERROR`. This is a known gap, not an oversight — see the
orchestrator's build report for the assumption record.

**8. The "other orders" deep link is the mirror image of one on `orders`.**
`customers` has no per-customer order endpoint; `orders`' `?q=` covers
customer email. `ordersForCustomerHref` builds `/orders?q=<email>` here;
`orders/pages/view/order-view.tsx` builds the same link the other
direction. Neither module imports the other — it is a URL, not a
dependency (`decisions.md`'s Flow synthesis table, row 2).

## What not to touch

- The `Select`-driven `forceFilters` pattern in `customers.tsx` — risk 1.
- `STATUS_FILTER_OPTIONS`'s two-value closed list — risk 2.
- The out-of-range translation in `customers.api.ts` — risk 4.
- `ActivityDetail`'s three-branch fallback order in `customers.columns.tsx` — risk 5.
- The silent (no-toast) success path on block/restore — risk 6.
