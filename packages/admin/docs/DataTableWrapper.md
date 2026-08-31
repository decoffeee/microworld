# DataTableWrapper — Implementation

Consumer docs: [`usage-doc/admin/DataTableWrapper.md`](../../../usage-doc/admin/DataTableWrapper.md).

```
src/wrappers/DataTableWrapper/
├── DataTableWrapper.tsx        query wiring + providers
├── DataTableWrapper.types.ts   props, state, context values
├── DataTableWrapper.context.ts the two contexts + throwing readers
├── DataTableWrapper.store.ts   createTableStore (vanilla Zustand)
├── DataTableWrapper.hooks.ts   useTableData / useTableStore / …
├── DataTableWrapper.utils.ts   the client-mode pipeline + selection helpers
└── index.ts
```

## A store per instance

The table store is created with `createStore` from `zustand/vanilla` inside a
lazy ref guard, not as a module singleton. Two tables on one page must not share
a page number. The lazy ref (`if (storeRef.current === null)`) rather than
`useState(() => …)` avoids the extra render pass the state initialiser costs.

Consumers reach it through `useTableStore()`, which returns a bound selector
function. That function calls `useStore` internally, so it is a hook and must be
called at the top level — `react-hooks/rules-of-hooks` is suppressed on exactly
that line, with the contract stated in the JSDoc.

## Two contexts

`DataTableDataContext` holds rows and query state and changes on every fetch.
`DataTableStoreContext` holds the store handle and the parsed query key and is
memoised to a constant — consumers subscribe to slices themselves, so this value
never needs to change identity.

Neither uses `any`: `DataTableDataContextValue<T>` is covariant in `T`
(`rows: T[]`), so the context is typed at `unknown` and every concrete
instantiation is assignable to it.

## The props type has no generic

`DataTableWrapperProps` carries no `T` — nothing in it is row-shaped
(`queryGetFn` returns `unknown` because the response envelope, not the row, is
what comes back). `T` lives on the component, is always supplied explicitly at
the call site, and exists only to type the data context.

## Query key composition

In server mode the key is `[...parsedKey, page, pageSize, search, sortKey,
filtersKey, forceFiltersKey]`. Objects and arrays are stringified because React
Query compares key parts structurally but a fresh array identity each render
would otherwise churn.

`forceFilters` is read from a ref inside `queryFn` — so a caller passing an
inline object literal doesn't refetch on every render — but it is _also_
stringified into the key, so a genuine value change (a deep-linked id going from
A to B) still busts the cache. Ref alone would silently serve stale rows.

In client mode the key is just `parsedKey`: one fetch, everything else in memory.

## Debounce

`useDebouncedValue` (Mantine, via `@peppermint/ui`) delays the value the query
key sees while the store updates immediately, so the search input stays
responsive. `isDebouncing` is derived as the reference gap between live and
debounced values — that is what lets a shell show a spinner during the window
where the user has typed but no request exists yet.

In client mode the debounced values are never consumed, so stable constants
(`""`, `EMPTY_FILTERS`) are fed in instead of the live ones — otherwise every
keystroke would start a timer whose result is discarded. `EMPTY_FILTERS` is
module-level for the same reason: a fresh `{}` would restart the timer forever.

## Error surfacing

`onError` fires from an effect, never during render (which double-fires under
StrictMode), and is gated on a `wasError` transition ref so one error episode
produces one call — a failed manual refetch produces a new `Error` instance with
`isError` still true, and should not re-notify.

The real error is passed through rather than a synthetic one, so callers can
show the server's message.

## Client pipeline

`clientSearch → clientFilter → clientSort → clientPaginate`, run against live
(undebounced) store values. `total` is the length _after_ filtering but _before_
pagination, so page counts are right.

`clientSearch` scans top-level string and number values only — a deliberate
floor, since deep-scanning arbitrary row shapes on every keystroke is how a
"fast" client table becomes slow. `clientFilter` does resolve dot-paths, treats
array filter values as membership tests, and special-cases a `YYYY-MM-DD` filter
matching a longer ISO timestamp prefix. Empty arrays count as inactive — via
`some(...)` they would otherwise match nothing and blank the table.

`clientSort` is multi-level (`sort[0]` primary, `sort[1]` tiebreaker) and sorts
null/undefined last in every direction.

## Persistence

`columnVisibility`, `columnOrder`, and `density` round-trip through
`localStorage` under `dtw:<key>`. Rehydration is a mount-only effect;
serialisation runs on every change. Both are wrapped in `try/catch` — corrupt
JSON, SSR, and Safari private mode all fall back to defaults rather than
throwing, which is the one place in this package where swallowing is correct:
there is no user-actionable failure in "your column widths didn't restore".

## `initialSearch` is an effect, not a store default

The seed runs in a mount effect rather than as the store's initial value because
a table shell that resets the store in its own mount effect would wipe it first
— child effects run before the parent's.

## Known limits

- `T` is a phantom parameter: no prop is row-shaped, so nothing checks the row
  type against `queryGetFn`'s return, and `useTableData<T>()` closes the loop
  with a cast. Inherent to the `dataKey` dot-path design — an envelope can't be
  related to its rows generically — not something the props type could fix.
- The rehydrate effect is mount-only (`if (!persistence) return` + empty deps)
  while the persist-write effect lists `persistence` in its deps. A
  `persistence` prop that turns from `undefined` to an object after mount is
  therefore never rehydrated, and the write effect then clobbers the stored
  values with the in-memory defaults. Fine for a static config literal, which is
  the only current usage.
- `pageSizes` is accepted and typed but never read; it is there for the
  page-size selector a shell will render, and is not yet plumbed anywhere.
- `selectAll` / `clearAll` / `toggleRow` / `isAllSelected` in the utils file
  duplicate the logic inside `useTableSelection`. The hook does not call them.
  Collapse them when a shell starts using one or the other.
- Selection survives page and filter changes (only `reset()` clears it), so a
  bulk-action bar can hold IDs the user can no longer see.
