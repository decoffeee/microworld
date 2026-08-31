# DataTableShell — Implementation

Consumer docs: [`usage-doc/admin/DataTableShell.md`](../../../usage-doc/admin/DataTableShell.md).
The engine underneath it: [`DataTableWrapper.md`](./DataTableWrapper.md).

```
src/shells/DataTableShell/
├── DataTableShell.tsx        public component, tab state, wrapper composition, inner shell
├── DataTableShell.types.ts   public contract — columns, tabs, module info, props
├── DataTableShell.context.ts activeTab + derived selectedRecords, and the throwing reader
├── column.utils.tsx          shell columns → mantine-datatable columns, header icons
├── hooks/
│   ├── useElementHeight.ts   ResizeObserver height of the table region
│   └── useHasActiveFilters.ts
├── components/
│   ├── DataTableShellToolbar/       tabs, filter/sort/search/settings/columns, Add, mobile drawer
│   ├── DataTableShellTable/         the mantine-datatable instance and its store bridges
│   ├── DataTableShellActiveFilters/ removable chips for the live filters
│   ├── DataTableShellTableActions/  the floating bulk-action bar
│   ├── DataTableShellModuleHeader/  the header's right slot and the Edited label
│   ├── DataTableShellHeaderActions/ reload + CSV export menu
│   ├── DataTableShellEmptyState/    the empty and failed variants
│   └── DataTableShellNestedTable/   a headerless table for row expansion
└── index.ts
```

## Two components, one provider boundary

`DataTableShell` cannot read its own table state. Everything it needs — rows,
total, the store — lives in contexts that `DataTableWrapper` publishes, and a
component cannot consume a context it renders itself. So the shell is split: the
exported function owns `activeTab`, destructures the wrapper's props out of its
own prop bag and renders `DataTableWrapper`, and `DataTableShellInner` sits
inside it as a child, where `useTableData()` and `useTableStore()` resolve.

The split is in the props too. `DataTableShellInnerProps<T>` is derived —
`Omit<DataTableShellProps<T>, DataTableWrapperOnlyKey>` plus the three values the
outer component computes (`activeTab`, `onTabChange`, `activeTabForceFilter`) —
so the ~30 shell props are not hand-listed a second time and re-forwarded one by
one. The outer component names the wrapper's eleven props explicitly and spreads
the rest; adding a shell prop needs no plumbing, and adding a _wrapper_ prop
needs it in exactly two places (the destructure and `DataTableWrapperOnlyKey`),
where forgetting one is a type error rather than a silent drop.

## A tab is a filter preset

`DataTableShellTabSync` renders `null`. Its whole job is a mount-and-change
effect: `reset()` the store, then apply `tabs[activeTab].filter` through
`setFilters` when that tab has one. It is a separate component for the same
reason `DataTableShellInner` is — it needs `useTableStore()`, so it must live
below the provider.

`reset()` first is deliberate. A tab is a _view_, not an additive filter, so
switching to it clears the page number, search, sort, filters, and selection
that belonged to the previous view. The store's `reset` preserves
`columnVisibility` and `columnOrder`, which are preferences about the table
rather than about the view, so those survive the switch.

A tab may also carry `forceFilter`, applied client-side after the wrapper has
resolved rows. `filter` and `forceFilter` are not two spellings of one thing:
`filter` goes into the store and therefore into the server request in server
mode, while `forceFilter` narrows whatever came back. A tab that can be
expressed as a query parameter should use `filter` — `forceFilter` cannot
correct the total, which the shell reads from the wrapper.

## The table engine sits on a subpath

`mantine-datatable` is imported through `@peppermint/ui/datatable`, never
directly — the single-door rule applies to Mantine-ecosystem packages too. Being
a subpath rather than part of the main barrel keeps the engine out of the module
graph of every route that renders no table.

The consequence is the one thing consumers must do by hand: the package ships
its own stylesheet, and `tsc` emits no CSS from `@peppermint/admin`, so the
route has to `import "@peppermint/ui/styles/datatable.css"` itself. Without it
the table renders unstyled. The shell cannot import it on the consumer's behalf
without a build-pipeline change in this package.

## Height is negotiated, not assumed

The shell is a flex column at `height: 100%` with `minHeight: 0`. The header,
toolbar, and filter bar keep their natural height (`flexShrink: 0` where it
matters); the work area takes `flex: 1`, and its `minHeight: 0` is what allows
the table to shrink below its content and scroll internally instead of pushing
the pagination bar off-screen.

That works when the container has a height of its own — an `AppShell.Main`. When
it does not, a `flex: 1` table collapses to its own pagination bar, so the
bordered `Paper` carries `minHeight: TABLE_MIN_HEIGHT` (320) as a floor. It is a
floor for the degenerate case, not the normal path.

`mantine-datatable` needs a concrete `height` to scroll its body rather than the
page, and no CSS value expresses "whatever the flex parent resolved to". So
`useElementHeight` observes the wrapping `Box` with a `ResizeObserver` and feeds
the measured number back as the table's `height`, seeding it from
`getBoundingClientRect()` so the first paint is not zero. The measured element is
sized by the flex parent, not by the table, so the measurement does not feed
itself; `height` is left `undefined` until the first non-zero reading.

## Selection is derived, never stored twice

The store owns `selection` as a `Set<string | number>` of ids.
`selectedRecords` — the array `mantine-datatable` and the bulk bar both want —
is computed in `DataTableShellInner` as the current rows intersected with that
set, and published on the shell context. There is no second piece of state to
keep in sync, and a row that leaves the page leaves the array without leaving
the selection.

`mantine-datatable` reports selection as _the records selected on the current
page_, which makes the naive bridge lossy: writing those ids straight into the
store would drop every id selected on another page as soon as the operator
paged. `handleSelectionChange` therefore diffs rather than replaces — it walks
the current page's rows and adds or deletes each id according to whether the
component reported it, leaving ids from other pages untouched.

## Columns are the shell's type, not the engine's

`DataTableShellColumn<T>` is `DataTableColumn<T>` with `filter` replaced and
three fields added: `key` (the identity used by visibility and filters, default
`String(accessor)`), `defaultVisible`, and `icon`. `column.utils.tsx` strips
those back out before handing the column to `mantine-datatable`, and rebuilds
`title` as an icon plus the label — with `titleStyle: { lineHeight: 1 }` applied
only when there is an icon, since that correction exists to stop a glyph
inflating the header row.

An icon may be a Phosphor component or an already-built element. A component is
the useful form: it lets the shell size and weight the glyph to match the header
(11px, regular, with the baseline nudge) instead of accepting whatever the caller
sized it at. `isIconComponent` accepts a plain function or a `forwardRef` object
(`render` + `$$typeof`), because Phosphor icons are the latter.

Visibility is resolved at render: a key absent from `columnVisibility` falls back
to `defaultVisible !== false`, so the store only ever holds keys the operator has
actually touched. The `#` row-number column is prepended after the mapping and is
not part of the column contract — it is positional, not data, and computes
`(page - 1) * pageSize + index + 1` so it numbers the dataset rather than the
page.

`filter` is metadata for the toolbar's picker, not a table feature. A column with
`filter` appears in the filter menu; its `type` chooses the input (text, select,
number, date) and the glyph beside its name, and `formatFilterValue` uses the
same `options` list to turn a stored value back into its label for the chip.

## Persistence is not optional here

The shell always passes `persistence={{ storageKey: moduleInfo.name }}` to the
wrapper, and `persistence` is `Omit`ted from `DataTableShellProps` so a consumer
cannot turn it off or point it elsewhere. Column visibility, column order, and
density therefore land in `localStorage` under `dtw:<moduleInfo.name>` for every
shell. `moduleInfo.name` is doing two jobs — the storage key and the export
filename — which is why it is documented as an identifier rather than a display
string, with `label` carrying the human-readable form.

## `renderRoot`, not `component`

Every navigation the shell performs — Add, Edit, Review — renders through
`linkComponent`, defaulting to `"a"`. Mantine's polymorphic `component` prop
infers its element type at the call site and a variable of type `ElementType`
gives that inference nothing to work with, so these use
`renderRoot={(props) => <LinkComponent {...props} href={href} />}` instead, which
type-checks with no cast. This is the same mechanism, and the same reason, as
`AdminShell`. Assigning to a capitalised local is what lets JSX treat the
variable as a component at all.

The default is a full document load, which throws away the operator's filters,
scroll position, and selection at exactly the moment those are most expensive to
rebuild. Passing `next/link` is what keeps them, which is why the prop is
documented on the type rather than left to inference.

## The toolbar collapses rather than shrinks

Above `lg` the toolbar is one row: tabs on the left as a `SegmentedControl` (or
the plain "All <label>" heading when there are none), and on the right the
filter, sort, search, settings, and columns popovers followed by the Add button.

Below `lg` that row is not narrowed, it is replaced. A fixed bottom bar carries
two controls — a funnel that opens a bottom `Drawer`, and Add — and the drawer
holds the same menus rendered `inline`, without their popover wrappers. Each menu
component takes an `inline` prop and returns its content bare, so the two
layouts share one implementation of every menu rather than two that drift.

`ToolbarIconButton` is the popover wrapper: tooltip, `ActionIcon`, `Popover`, and
a `cloneElement` that forces `weight="duotone"` on the icon so no call site can
forget it. Disabled it degrades to a tooltip'd icon with no popover, which is how
the filter menu renders when no column is filterable.

## Chips exclude the tab's own filter

`DataTableShellActiveFilters` renders one removable chip per active filter, plus
one for the search term, above a divider. It takes `hiddenKeys` — the keys of
`tabs[activeTab].filter` — and skips them.

A tab's filter is a view mode, not an ad-hoc user filter. The tab stays visually
selected however the store is edited, so a chip that removed the tab's own key
would leave the highlighted tab describing something other than what is on
screen. Removing that filter means switching tabs, which is a control that
already exists.

## The header's right slot, and what is provisional in it

`DataTableShellModuleHeaderRight` composes, left to right: the consumer's
`headerRight`, the relative "Edited …" label, a hairline separator, `AccessMenu`,
`BookmarkButton`, and the reload/export menu. The edited date resolves in
priority order — `lastEditedAt`, then `moduleInfo.updatedAt`, then the newest
`updatedAt` string found across the current rows, which is scanned in
`DataTableShellInner` so a module that carries the field gets the label for free.

**`AccessMenu` and `BookmarkButton` are provisional `@peppermint/ui`
components.** `AccessMenu` renders and changes the access _level_ and lists who
already has access; it does not grant, revoke, or invite, and the shell only
forwards `onModuleAccessChange`. `BookmarkButton` toggles and reports through
`onToggle`, but left uncontrolled its flag lives in component state and dies with
the page — no storage contract exists yet. Both are here so the prop shape can
settle before the features behind them are built; neither should be described to
an operator as working persistence.

The CSV export in `DataTableShellHeaderActions` takes its keys from the union of
every row rather than from `rows[0]`, since a REST list routinely omits null
fields and keying off the first record silently drops whole columns whenever that
record is the sparse one. It exports the rows currently in hand — the page, not
the dataset.

## The bulk bar is absolutely positioned, and conditional on selection

`DataTableShellTableActions` returns `null` with nothing selected and otherwise
floats over the bottom of the work area, which is why the work-area `Box` carries
`pos="relative"`. Review is enabled only for a single record; rather than
`disabled`, it drops to 45% opacity with `pointer-events: none` and
`aria-disabled`, so the control keeps its tooltip and can explain why it is not
available. Edit is rendered only in the single-record case. A failed delete
leaves the selection intact — the caller owns the error notification, and
clearing the selection after a failure would destroy the operator's work.

## Known limits

- **No column-reorder surface.** `effectiveColumns` honours `columnOrder` when
  the store holds one, and the wrapper persists and rehydrates it, but nothing
  in the shell writes it — there is no drag handle. The order is settable
  programmatically and otherwise stays as declared.
- **`activeTab` is uncontrolled and unpersisted.** It is `useState(0)` inside the
  shell with no prop to seed or read it, so a tab choice does not survive a
  reload or a deep link.
- **Review is not governed by `sustained`.** Edit calls back only when
  `sustained` is set; Review calls `onReviewClick` whenever it is supplied. The
  asymmetry is deliberate — `sustained` describes create and edit surfaces that
  stay on the page — but it is a difference to know about. Both actions are
  hidden outright when neither a callback nor a `basePath` gives them a
  destination, rather than linking to a bare `/${id}`.
- **The mobile toolbar is `position: fixed`.** It is anchored to the viewport,
  not to the shell, so two shells on one small screen would stack their bars.
- **No CSS module.** `tsc` emits no CSS and the package ships only `dist`, so
  everything here is Mantine props and the `style` prop. Adding a CSS module to
  this package requires a build-pipeline change first.
