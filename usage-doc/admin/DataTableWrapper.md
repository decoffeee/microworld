# DataTableWrapper

```tsx
import {
  DataTableWrapper,
  useTableData,
  useTableStore,
  useTableSelection,
  useInvalidateTable,
} from "@peppermint/admin";
```

The table engine: query state (page, search, sort, filters, selection, column
visibility/order, density) plus the React Query fetch, in **client** or
**server** mode. It renders no markup — the shells and your own toolbars read it
through hooks.

Each instance creates its own Zustand store, so two tables on one page never
share state.

## Usage

```tsx
"use client";

import {
  DataTableWrapper,
  useTableData,
  useTableStore,
} from "@peppermint/admin";
import { Table, TextInput } from "@peppermint/ui";
import { api } from "@/lib/api";

interface User {
  id: string;
  name: string;
  email: string;
}

function Search() {
  const useTable = useTableStore();
  const search = useTable((s) => s.search);
  const setSearch = useTable((s) => s.setSearch);
  return (
    <TextInput
      value={search}
      onChange={(e) => setSearch(e.currentTarget.value)}
    />
  );
}

function Rows() {
  const { rows, isLoading } = useTableData<User>();
  if (isLoading) return <TableSkeleton />;
  return rows.map((u) => <Table.Tr key={u.id}>…</Table.Tr>);
}

export function UsersTable() {
  return (
    <DataTableWrapper<User>
      queryKey={["users", "list"]}
      queryGetFn={(params) =>
        api.get("/users/", { params }).then((r) => r.data)
      }
      dataKey="results"
      paginationKey="meta"
      enableServerQuery
    >
      <Search />
      <Rows />
    </DataTableWrapper>
  );
}
```

The row type is given on the component (`<DataTableWrapper<User>>`) and read
back with `useTableData<User>()`; the props type carries no generic.

## Props

| Prop                | Type                                         | Default | Notes                                                                          |
| ------------------- | -------------------------------------------- | ------- | ------------------------------------------------------------------------------ |
| `queryKey`          | `string \| readonly string[]`                | —       | `"users.list"` is split on `.`; an array is used as-is                         |
| `queryGetFn`        | `(params?: QueryParams) => Promise<unknown>` | —       | `params` is `undefined` in client mode                                         |
| `dataKey`           | `string`                                     | —       | dot-path to the rows array (`"data.items"`); omit if the response is the array |
| `paginationKey`     | `string`                                     | —       | dot-path to an object with a `total` field                                     |
| `enableServerQuery` | `boolean`                                    | `false` | see modes below                                                                |
| `initialSearch`     | `string`                                     | —       | seeds the search box once, at mount, for `?q=` deep links                      |
| `defaultPageSize`   | `number`                                     | `20`    |                                                                                |
| `pageSizes`         | `number[]`                                   | —       | **accepted but not yet consumed** — for a shell's page-size selector           |
| `staleTime`         | `number`                                     | —       | passed to React Query                                                          |
| `debounceMs`        | `number`                                     | `300`   | delay on search/filter before a request fires (server mode only)               |
| `forceFilters`      | `FilterState`                                | —       | merged into every server query; `reset()` never clears it                      |
| `persistence`       | `TablePersistenceOptions`                    | —       | persists column visibility/order and density to `localStorage`                 |
| `onError`           | `(error: Error) => void`                     | —       | fires once per error episode, from an effect                                   |
| `children`          | `ReactNode`                                  | —       | toolbar, table, pagination                                                     |

### Modes

**Client** (`enableServerQuery` unset) — `queryGetFn` is called once with no
arguments and must return the full dataset. Search, filter, sort, and pagination
run in memory against live (undebounced) values, so they feel instant.

**Server** — search, sort, filters, and page are part of the React Query key and
are sent to `queryGetFn` as `QueryParams`. Search and filter changes are
debounced by `debounceMs`; the previous page is held while the next loads, so
paging never flashes empty. `total` comes from `paginationKey`.

### `persistence`

```tsx
persistence={{ storageKey: "users-table", persist: ["columnOrder", "density"] }}
```

Both fields are optional — the key defaults to the `queryKey`, and all three
slices (`columnVisibility`, `columnOrder`, `density`) persist by default.
Corrupted or unavailable storage falls back to defaults silently.

## Hooks

All four throw when called outside `<DataTableWrapper>`.

### `useTableData<T>()`

| Field            | Type             | Notes                                                 |
| ---------------- | ---------------- | ----------------------------------------------------- |
| `rows`           | `T[]`            | the current page                                      |
| `total`          | `number`         | server total, or the filtered length in client mode   |
| `isLoading`      | `boolean`        | first load, no data yet                               |
| `isFetching`     | `boolean`        | any request in flight, including background refetches |
| `isDebouncing`   | `boolean`        | typing has not settled yet (server mode only)         |
| `isError`        | `boolean`        |                                                       |
| `refetch`        | `() => void`     | stable                                                |
| `paginationMeta` | `PaginationMeta` | `{ page, pageSize, total, totalPages }`               |

Show a spinner on `isLoading || isDebouncing` — `isDebouncing` covers the window
where the user has typed but no request has started.

### `useTableStore()`

Returns a selector function bound to this table's store. Call it at the top
level of a component, once per slice:

```tsx
const useTable = useTableStore();
const page = useTable((s) => s.page);
const setPage = useTable((s) => s.setPage);
const toggleSort = useTable((s) => s.toggleSort);
```

State: `page`, `pageSize`, `search`, `sort`, `filters`, `selection`,
`columnVisibility`, `columnOrder`, `density`.
Actions: `setPage`, `setPageSize`, `setSearch`, `setSort`, `toggleSort`,
`setFilters`, `setSelection`, `toggleColumn`, `setColumnOrder`, `setDensity`,
`reset`.

Anything that changes the result set resets `page` to 1. `toggleSort(field)`
cycles unsorted → asc → desc → unsorted and appends to `sort`, so multi-column
sort is `sort[0]` primary, `sort[1]` secondary. `reset()` clears query state but
keeps column visibility and order.

### `useTableSelection()`

`toggle(id)`, `selectPage(ids)`, `deselectPage(ids)`, `clearSelection()`,
`isAllPageSelected(ids)`, `setSelection(set)` — all stable.

```tsx
const { toggle, selectPage, isAllPageSelected } = useTableSelection();
const ids = rows.map((r) => r.id);
<Checkbox checked={isAllPageSelected(ids)} onChange={() => selectPage(ids)} />;
```

### `useInvalidateTable()`

A stable function that invalidates this table's query. Call it after a mutation:

```tsx
const invalidate = useInvalidateTable();
await deleteUser(id);
invalidate();
```

## Utilities

The client-mode pipeline is exported for reuse and tests: `getNestedValue`,
`clientSearch`, `clientFilter`, `clientSort`, `clientPaginate`, plus the pure
selection helpers `selectAll`, `clearAll`, `toggleRow`, `isAllSelected`.

## Gotchas

- `T` is **not checked against `queryGetFn`**. The response envelope, not the
  row, is what the fetcher returns, so nothing ties them together — passing
  `<DataTableWrapper<User> queryGetFn={fetchOrders}>` compiles. Treat the row
  type as an assertion and keep the fetcher next to it.
- `persistence` must be a **stable prop from first render**. Rehydration is a
  mount-only effect while the write-back is reactive, so a `persistence` object
  that arrives later never restores — and then overwrites the saved values with
  the current defaults.
- `initialSearch` seeds once at mount; later changes to the prop are ignored.
- Client-mode search matches only **top-level** string and number fields.
  Nested values need a server query or your own filter.
- `useTableStore()` returns a hook — call the result unconditionally at the top
  level of a component, never inside a callback or a condition.
