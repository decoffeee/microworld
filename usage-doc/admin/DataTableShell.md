# DataTableShell

```tsx
import {
  DataTableShell,
  useDataTableShellContext,
  DataTableShellNestedTable,
  type DataTableShellColumn,
  type DataTableShellTab,
  type DataTableShellProps,
} from "@peppermint/admin";

// Required in the route that renders the shell:
import "@peppermint/ui/styles/datatable.css";
```

Implementation notes: [`packages/admin/docs/DataTableShell.md`](../../packages/admin/docs/DataTableShell.md).
The engine underneath it: [`DataTableWrapper.md`](./DataTableWrapper.md).

The list surface — page header, toolbar, table, and bulk-action bar — over
[`DataTableWrapper`](./DataTableWrapper.md). You describe the module and its
columns; the shell owns query state, paging, sorting, filtering, search, column
visibility, density, selection, and the CRUD navigation.

Everything is a **config**, not children: `columns`, `tabs`, `moduleInfo`, and a
handful of callbacks. That keeps every list page in every app behaving the same
way instead of each one re-solving pagination and selection.

## Import the stylesheet

The table engine is `mantine-datatable`, reached through the
`@peppermint/ui/datatable` subpath, and it ships its own CSS. `@peppermint/admin`
cannot import it for you — the package emits no CSS — so **the route that renders
a `DataTableShell` must import it**:

```tsx
import "@peppermint/ui/styles/datatable.css";
```

Miss it and the table renders as unstyled rows. Import it once per route that
shows a table; it is safe to repeat.

## Usage

A staff list page in client mode — one fetch, the shell does the rest.

```tsx
"use client";

import Link from "next/link";
import {
  DataTableShell,
  createQueryKeys,
  type DataTableShellColumn,
} from "@peppermint/admin";
import { api } from "@/lib/api";

import "@peppermint/ui/styles/datatable.css";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  updatedAt: string;
}

const userKeys = createQueryKeys("users");

const COLUMNS: DataTableShellColumn<User>[] = [
  { accessor: "name", title: "Name", sortable: true },
  { accessor: "email", title: "Email", sortable: true },
  { accessor: "role", title: "Role" },
];

export function ModuleUsers() {
  return (
    <DataTableShell<User>
      basePath="/admin/users"
      columns={COLUMNS}
      dataKey="data"
      linkComponent={Link}
      moduleInfo={{
        name: "users",
        label: "Users",
        description: "Who can sign in, and what they may do.",
      }}
      queryGetFn={() => api.get<User[]>("/users/")}
      queryKey={userKeys.lists()}
    />
  );
}
```

`queryGetFn` returns whatever the endpoint gives back; `dataKey` and
`paginationKey` are dot paths saying where the rows and the total live inside it.
Here the app's Axios instance resolves to `{ data, meta }` after envelope
unwrapping, so the rows are at `data` — and in client mode the total is just the
row count, so no `paginationKey` is needed. With `basePath` set and no `sustained`, Add goes to `/admin/users/new`, Edit to
`/admin/users/<id>/edit`, and Review to `/admin/users/<id>`.

### Tabs, column filters, and record actions

Server mode this time, so paging and searching hit the API. Tabs are filter
presets, the filterable columns feed the toolbar's filter picker, and the
selection callbacks drive the floating action bar.

```tsx
"use client";

import Link from "next/link";
import {
  DataTableShell,
  createQueryKeys,
  createResourceApi,
  useAppMutation,
  type DataTableShellColumn,
  type DataTableShellTab,
} from "@peppermint/admin";
import {
  ClockCounterClockwiseIcon,
  ClockIcon,
  TextAaIcon,
  TrayIcon,
} from "@peppermint/ui/icons";
import { api } from "@/lib/api";

import "@peppermint/ui/styles/datatable.css";

interface Grant {
  id: string;
  title: string;
  status: "draft" | "active" | "archived";
  amount: number;
  createdAt: string;
}

const grantKeys = createQueryKeys("grants");
const grantApi = createResourceApi<Grant>({ client: api, basePath: "/grants" });

const TABS: DataTableShellTab[] = [
  { label: "All", icon: TrayIcon },
  { label: "Active", icon: ClockIcon, filter: { status: "active" } },
  {
    label: "Archived",
    icon: ClockCounterClockwiseIcon,
    filter: { status: "archived" },
  },
];

const COLUMNS: DataTableShellColumn<Grant>[] = [
  { accessor: "title", title: "Title", sortable: true, icon: TextAaIcon },
  {
    accessor: "status",
    title: "Status",
    filter: {
      type: "select",
      options: [
        { label: "Draft", value: "draft" },
        { label: "Active", value: "active" },
        { label: "Archived", value: "archived" },
      ],
    },
  },
  {
    accessor: "amount",
    title: "Amount",
    sortable: true,
    filter: { type: "number", placeholder: "Minimum" },
    render: (g) => g.amount.toLocaleString(),
  },
  {
    accessor: "createdAt",
    title: "Created",
    sortable: true,
    defaultVisible: false,
    filter: { type: "date" },
  },
];

export function ModuleGrants() {
  const remove = useAppMutation({
    mutationFn: (ids: Array<string | number>) =>
      Promise.all(ids.map((id) => grantApi.remove(id))),
    successMessage: "Grants deleted",
    invalidateKeys: [grantKeys.lists()],
  });

  return (
    <DataTableShell<Grant>
      enableServerQuery
      basePath="/admin/grants"
      columns={COLUMNS}
      dataKey="rows"
      defaultPageSize={25}
      linkComponent={Link}
      moduleInfo={{ name: "grants", label: "Grants" }}
      paginationKey="meta"
      queryGetFn={async (params) => {
        const { rows, total } = await grantApi.list({
          page: params?.page,
          pageSize: params?.pageSize,
          search: params?.search,
          filters: params?.filters,
        });
        // dataKey and paginationKey are dot paths into whatever this returns.
        return { rows, meta: { total } };
      }}
      queryKey={grantKeys.lists()}
      tabs={TABS}
      onDeleteClick={(ids) => remove.mutateAsync(ids)}
    />
  );
}
```

In server mode the shell hands `queryGetFn` a `params` object — page, pageSize,
search, sort, filters — and expects the response to carry the rows and a `total`.
In client mode `params` is `undefined` and the shell filters, sorts, and pages
the whole array itself.

## Props

`DataTableShellProps<T>` extends `DataTableWrapperProps` minus `children` and
`persistence`. The wrapper props are documented in full in
[`DataTableWrapper.md`](./DataTableWrapper.md); they are repeated here because
they are passed to the shell.

### Data

| Prop                | Type                                         | Default | Notes                                                                            |
| ------------------- | -------------------------------------------- | ------- | -------------------------------------------------------------------------------- |
| `queryKey`          | `string \| readonly string[]`                | —       | Required. Use `createQueryKeys(...).lists()`. A dot-string is split on `.`.      |
| `queryGetFn`        | `(params?: QueryParams) => Promise<unknown>` | —       | Required. `params` is supplied only when `enableServerQuery` is set.             |
| `dataKey`           | `string`                                     | —       | Dot path to the rows array in the response, e.g. `"data.items"`.                 |
| `paginationKey`     | `string`                                     | —       | Dot path to an object carrying `total`, e.g. `"meta"`.                           |
| `enableServerQuery` | `boolean`                                    | `false` | Server mode: page/search/sort/filters go to the API and into the query key.      |
| `initialSearch`     | `string`                                     | —       | Seeds the search box once, at mount, for deep links. Later changes are ignored.  |
| `defaultPageSize`   | `number`                                     | `20`    | Initial rows per page.                                                           |
| `staleTime`         | `number`                                     | —       | Passed to React Query.                                                           |
| `debounceMs`        | `number`                                     | `300`   | Delay before search/filter edits reach the API. Server mode only.                |
| `forceFilters`      | `FilterState`                                | —       | Merged into every server request and never cleared by the store or a tab switch. |
| `onError`           | `(error: Error) => void`                     | —       | Fires once per error episode, from an effect.                                    |

### Table

| Prop           | Type                                          | Default             | Notes                                                                         |
| -------------- | --------------------------------------------- | ------------------- | ----------------------------------------------------------------------------- |
| `columns`      | `DataTableShellColumn<T>[]`                   | —                   | Required. See [Columns](#columns).                                            |
| `moduleInfo`   | `DataTableShellModuleInfo`                    | —                   | Required. `name` is the storage key and export filename; `label` is the noun. |
| `idAccessor`   | `string`                                      | `"id"`              | The row's unique field. Selection and every href are built from it.           |
| `pageSizes`    | `number[]`                                    | `[10, 20, 50, 100]` | Options in the rows-per-page picker.                                          |
| `forceFilter`  | `(rows: T[]) => T[]`                          | —                   | Client-side post-filter, applied after the active tab's own `forceFilter`.    |
| `rowStyle`     | `(record: T, index: number) => CSSProperties` | —                   | Per-row style. Use for state, not decoration.                                 |
| `rowExpansion` | `DataTableRowExpansionProps<T>`               | —                   | `mantine-datatable`'s row expansion. Pair with `DataTableShellNestedTable`.   |
| `tabs`         | `DataTableShellTab[]`                         | `[]`                | Empty renders the "All <label>" heading instead of a segmented control.       |

### Actions and navigation

| Prop                  | Type                                                      | Default        | Notes                                                                                                                                                                               |
| --------------------- | --------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `basePath`            | `string`                                                  | —              | Root for every href: `/new`, `/<id>/edit`, `/<id>`.                                                                                                                                 |
| `newButtonHref`       | `string`                                                  | —              | Overrides `${basePath}/new` for the Add button only.                                                                                                                                |
| `onNewClick`          | `() => void`                                              | —              | Used instead of navigation when `sustained` is set.                                                                                                                                 |
| `onEditClick`         | `(record: T) => void`                                     | —              | Used instead of navigation when `sustained` is set.                                                                                                                                 |
| `onDeleteClick`       | `(ids: Array<string \| number>) => Promise<void> \| void` | —              | Bulk delete. Selection clears on success and survives a rejection.                                                                                                                  |
| `onReviewClick`       | `(record: T) => void`                                     | —              | When given, Review calls back instead of navigating — `sustained` or not.                                                                                                           |
| `disableCreateButton` | `boolean`                                                 | `false`        | Removes Add from both the toolbar and the mobile bar.                                                                                                                               |
| `disableEditButton`   | `boolean`                                                 | `false`        | Removes Edit from the bulk bar.                                                                                                                                                     |
| `disableDeleteButton` | `boolean`                                                 | `false`        | Removes Delete from the bulk bar.                                                                                                                                                   |
| `disableReviewButton` | `boolean`                                                 | `false`        | Removes Review from the bulk bar.                                                                                                                                                   |
| `sustained`           | `boolean`                                                 | `false`        | New/Edit fire callbacks instead of navigating — for modal-driven CRUD.                                                                                                              |
| `disableActions`      | `boolean`                                                 | `false`        | Removes row selection entirely, and with it the bulk bar. A read-only table.                                                                                                        |
| `linkComponent`       | `ElementType`                                             | `"a"`          | Pass `next/link`. The default is a full page load. See [Navigation](#navigation).                                                                                                   |
| `searchScopeLabel`    | `string`                                                  | `"all fields"` | Noun phrase completing "Searches …". Set it wherever the API searches a subset — the default is a claim, and a false one for most real endpoints. Repeated in the no-results state. |
| `searchPlaceholder`   | `string`                                                  | `"Search…"`    | Placeholder for the search input.                                                                                                                                                   |

### Chrome

| Prop                   | Type                                                 | Default  | Notes                                                                                                                            |
| ---------------------- | ---------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `hideToolbar`          | `boolean`                                            | `false`  | Removes tabs, filters, search, settings, columns, and Add.                                                                       |
| `headerRight`          | `ReactNode`                                          | —        | Rendered first in the header's right slot, before the built-in controls.                                                         |
| `lastEditedAt`         | `string \| Date`                                     | —        | The "Edited …" label. Falls back to `moduleInfo.updatedAt`, then to the newest `updatedAt` among the rows.                       |
| `moduleAccess`         | `DataTableShellModuleAccess`                         | —        | Omitted renders no access menu. **Provisional** — see below.                                                                     |
| `onModuleAccessChange` | `(change: DataTableShellModuleAccessChange) => void` | —        | Fires when the level changes. Omit for a read-only menu.                                                                         |
| `shareUrl`             | `string`                                             | —        | Adds a copy-link item to the access menu.                                                                                        |
| `hideAccessMenu`       | `boolean`                                            | `false`  | Suppresses the access menu even when `moduleAccess` is given.                                                                    |
| `bookmarkId`           | `string`                                             | —        | Identity for the header bookmark. Defaults to `basePath`, then `moduleInfo.name`. **Provisional** — the toggle does not persist. |
| `mainComponent`        | `ElementType`                                        | Fragment | Wraps everything below the page header. Pass `Paper` for a shared surface.                                                       |
| `mainComponentProps`   | `Record<string, unknown>`                            | —        | Forwarded to `mainComponent`, e.g. `{ withBorder: true }`.                                                                       |

## Columns

`DataTableShellColumn<T>` is `mantine-datatable`'s column plus four shell fields.

| Field            | Type                    | Notes                                                                        |
| ---------------- | ----------------------- | ---------------------------------------------------------------------------- |
| `key`            | `string`                | Identity for visibility and filters. Defaults to `String(accessor)`.         |
| `defaultVisible` | `boolean`               | Initial visibility before the operator touches anything. Defaults to `true`. |
| `filter`         | `DataTableColumnFilter` | Present ⇒ the column appears in the filter picker.                           |
| `icon`           | `Icon \| ReactNode`     | Glyph beside the column title.                                               |

Everything else — `accessor`, `title`, `sortable`, `render`, `width`,
`textAlign` — is `mantine-datatable`'s own.

**Pass the icon component, not an element.** `icon: ClockIcon` lets the shell
size and weight it to the header (11px, regular, baseline-aligned);
`icon: <ClockIcon size={24} />` is rendered exactly as given and will not match
its neighbours.

`title` should be a string. It is what the filter, sort, and column menus show,
and what the filter chip is labelled with — a `ReactNode` title falls back to the
column key in all three.

A filter's `type` picks the input and the glyph beside the field name:

| `type`     | Input                  | Notes                                                |
| ---------- | ---------------------- | ---------------------------------------------------- |
| `"text"`   | `TextInput`            | The default. Enter applies.                          |
| `"select"` | Searchable option list | Requires `options`; picking one applies immediately. |
| `"number"` | `NumberInput`          | Enter applies.                                       |
| `"date"`   | `DateInput`            | Applies an ISO `YYYY-MM-DD` string.                  |

`options` does double duty: it is the list to pick from, and the map used to
label the resulting chip. `placeholder` and `icon` override the defaults.

Filter _keys_ go into the store as-is, so in server mode `key` must be the name
the API expects.

The `#` column is added by the shell and numbers the dataset, not the page. Do
not declare one.

## Tabs

A tab is a saved view, not an extra filter:

```tsx
const TABS: DataTableShellTab[] = [
  { label: "All", icon: TrayIcon },
  { label: "Open", icon: ClockIcon, filter: { status: "open" } },
];
```

| Field         | Type                                       | Notes                                                              |
| ------------- | ------------------------------------------ | ------------------------------------------------------------------ |
| `label`       | `string`                                   | Shown in the segmented control and the mobile menu.                |
| `icon`        | `ReactNode \| ComponentType<TabIconProps>` | Pass the component so the shell can size and colour it.            |
| `filter`      | `FilterState`                              | Applied to the store on switch — reaches the API in server mode.   |
| `forceFilter` | `(rows: T[]) => T[]`                       | Applied client-side after the rows arrive. Cannot correct `total`. |

**Switching tabs resets the table.** Page, search, sort, filters, and selection
all clear; column visibility and density do not. That is what makes a tab a view
rather than a filter that stacks on the last one.

Prefer `filter` over `forceFilter` wherever the distinction can be expressed as a
query parameter — `forceFilter` runs after paging, so the header count and the
pagination bar will still describe the unfiltered set. Both the tab-level and the
shell-level `forceFilter` are typed against your row type: give the shell its
generic (`<DataTableShell<User> …>`) and `rows` is `User[]` in both.

The active tab is uncontrolled: it starts at index 0, and there is no prop to
seed it or read it. It does not survive a reload.

## Navigation

Add, Edit, and Review render through `linkComponent`. **Pass your router's link
component** — the `"a"` default is a full document load, and the operator loses
their filters, scroll position, and selection at exactly the moment those are
most expensive to rebuild:

```tsx
import Link from "next/link";

<DataTableShell basePath="/admin/grants" linkComponent={Link} … />;
```

With `basePath` set: Add → `${basePath}/new`, Edit → `${basePath}/${id}/edit`,
Review → `${basePath}/${id}`. `newButtonHref` overrides the first.

`sustained` flips New and Edit from navigation to callbacks — that is the mode to
use when the create and edit forms open in a modal rather than on their own
route. Review calls `onReviewClick` whenever it is given, `sustained` or not.

## Selection and the bulk bar

Selection lives in the wrapper's store as a set of ids and **survives paging** —
selecting rows on page one and then paging to page two keeps both pages'
selections. The bar appears as soon as anything is selected and reports the
count.

- **Review** — enabled for exactly one record; with more than one it stays
  visible and explains itself in its tooltip.
- **Edit** — rendered only when exactly one record is selected.
- **Delete** — `onDeleteClick` receives every selected id. Clear the selection is
  handled for you on success; a rejection leaves the selection intact, because
  the operator's work should outlive a failed request. Show your own
  notification — the shell does not.
- **Clear** — always present.

`disableActions` removes the checkbox column and the bar together, for a table
that is a report rather than a work queue.

## Toolbar

Above `lg`: tabs on the left, then filter, sort, search, settings, columns, and
Add. Below `lg` the row is replaced by a fixed bottom bar carrying a funnel and
Add; the funnel opens a drawer holding the same menus.

- **Filter** — a two-step picker: choose a column, then a value. Disabled when no
  column declares `filter`.
- **Sort** — every column with `sortable`. Clicking cycles ascending → descending
  → off, and multiple columns stack, numbered in the order they were added.
- **Search** — one box across all fields. Instant in client mode, debounced in
  server mode.
- **Settings** — row density (Compact / Default / Comfortable) and "Reset table
  state", which clears page, search, sort, filters, and selection but keeps
  column preferences.
- **Columns** — visibility toggles and "Reset to default", which restores each
  column's `defaultVisible`.

Active filters and the search term render as removable chips above the table. A
filter that belongs to the current tab gets no chip — switch tabs to remove it.

## Header

The page header carries the module label, the record count, the description, and
the right slot: your `headerRight`, the relative "Edited …" label, the access
menu, the bookmark toggle, and a dots menu with **Reload table** and **Export as
CSV** (the rows currently in hand — the page, not the dataset).

**The access menu and the bookmark button are provisional.** `AccessMenu` shows
and changes the access _level_ and lists who already has access; it does not
grant, revoke, or invite — `onModuleAccessChange` reports a level change and
nothing else. `BookmarkButton`'s toggle works, but nothing stores the result: the
flag lives in component state and dies with the page. Both are wired so the prop
shape can settle ahead of the features behind them; do not present either to an
operator as saved state.

## Persistence

Column visibility, column order, and density are written to `localStorage` under
`dtw:<moduleInfo.name>` and rehydrated at mount. This is not optional and not
configurable through the shell — which is why `moduleInfo.name` must be a stable
identifier, unique per module, and `moduleInfo.label` carries the display noun.
Column _order_ is stored but not yet applied; columns render in declaration
order.

## Row expansion

`rowExpansion` is `mantine-datatable`'s own prop. For a child table inside an
expanded row, `DataTableShellNestedTable` renders a headerless, compact table
that matches the parent's styling:

```tsx
<DataTableShell<Grant>
  rowExpansion={{
    content: ({ record }) => (
      <DataTableShellNestedTable
        columns={PAYMENT_COLUMNS}
        indentLeft={44}
        records={record.payments}
      />
    ),
  }}
  …
/>
```

## Context

`useDataTableShellContext<T>()` exposes `activeTab`, `setActiveTab`, and
`selectedRecords` to anything rendered inside the shell — a custom `headerRight`,
or a `mainComponent`. It throws outside `<DataTableShell>`.

For query state and rows, use the wrapper's hooks — `useTableData<T>()`,
`useTableStore()`, `useTableSelection()`, `useInvalidateTable()` — documented in
[`DataTableWrapper.md`](./DataTableWrapper.md). They work inside the shell,
because the shell is a `DataTableWrapper`.

## Gotchas

- **Set `searchScopeLabel` unless the API really searches everything.** The
  default says "Searches all fields", which is a claim the shell cannot verify.
  An operator who types a value into a box that never searched that field gets
  silence and no way to tell why.
- **Import `@peppermint/ui/styles/datatable.css` in the route.** Nothing else
  brings it in, and without it the table is unstyled.
- **Keep `columns`, `tabs`, and the callbacks stable.** Module scope or
  `useMemo`/`useCallback`. Fresh literals per render churn the memoised column
  mapping and the shell context.
- **`moduleInfo.name` is an identifier, not a title.** It keys `localStorage` and
  names the CSV. Put the human-readable form in `label`.
- **Switching tabs clears the operator's filters, search, sort, and selection.**
  That is intended — a tab is a view. Don't use tabs for filters that should
  compose.
- **`forceFilter` runs after paging**, so the count in the header and the page
  buttons describe the unfiltered set. Filter on the server where you can.
- **Filter keys are sent verbatim** in server mode. `key` (or `accessor`) must be
  the parameter name the API expects.
- **A `ReactNode` `title` degrades.** The filter, sort, and column menus and the
  chips all fall back to the column key. Use a string title and the `icon` field.
- **Pass `linkComponent`.** The `"a"` default is a full page load and throws away
  the operator's state on every Add, Edit, and Review.
- **`onDeleteClick` owns its error message.** The shell keeps the selection on a
  rejection and shows nothing.
- **Give the shell a container with a height.** It fills its parent; in a parent
  with no height of its own the table falls back to a 320px floor.
- **The date filter's input clears after you pick a date.** The filter applies
  correctly and the chip is right — the field itself just reads empty.
- **Column order is persisted but not applied.** Reordering is not implemented.
