# ModalTableShell — Implementation

Consumer docs: [`usage-doc/admin/ModalTableShell.md`](../../../usage-doc/admin/ModalTableShell.md).
The list surface underneath it: [`DataTableShell.md`](./DataTableShell.md).

```
src/shells/ModalTableShell/
├── ModalTableShell.tsx          the shell — modal state, delete flow, DataTableShell composition
├── ModalTableShell.types.ts     public contract — props, form-component props, context value
├── ModalTableShell.context.ts   the generic-erased context and its narrowing reader
├── components/
│   ├── ModalHandler/            the two Modals, the create and edit mutations
│   └── ShellModalHeader/        breadcrumb strip + close button, since the Modals hide theirs
└── index.ts
```

## What it adds, and what it only forwards

`ModalTableShell` is not a table. It renders a `DataTableShell<TRow>` and a
`ModalHandler`, and everything the table does — query state, paging, sorting,
filtering, search, column visibility, density, selection, the header, the
toolbar — belongs to `DataTableShell` and is documented there.

What this shell owns is the CRUD half. It holds four pieces of state
(`isCreateModalOpen`, `isEditModalOpen`, `activeEditRecord`, `editLoading`),
converts the table's create/edit/delete affordances into modal openings rather
than navigations, and owns the delete confirmation, the delete mutation, and the
cache invalidation that follows each of the three operations.

The prop split is expressed in the type. `ModalTableShellProps` is
`DataTableShellProps<TRow>` with seven keys `Omit`ted — `sustained`,
`onNewClick`, `onEditClick`, `onDeleteClick`, `disableCreateButton`,
`disableEditButton`, `disableDeleteButton` — because this shell supplies all
seven itself and a consumer overriding any of them would break the modal
contract. Everything else on `DataTableShellProps` survives and is forwarded
through `...rest`, so `columns`, `moduleInfo`, `queryGetFn`, `tabs`, `basePath`,
`linkComponent`, `enableServerQuery` and the rest behave exactly as they do on a
bare `DataTableShell`.

`sustained` is hard-coded to `true`. That is the switch on `DataTableShell` that
flips Add and Edit from navigation to callbacks, and it is the whole mechanism by
which this shell exists — without it the table would route to `/new` and
`/<id>/edit` and the modals would never open.

`onReviewClick` and `disableReviewButton` are destructured out of the prop bag
and passed back to `DataTableShell` explicitly rather than left in `...rest`.
They are not omitted from the type and their behaviour is unchanged; the shell
takes no interest in Review, which stays a pure passthrough.

## Three disabled flags are derived, not accepted

```ts
const disableCreateButton = !createFormComponent;
const disableEditButton = !editFormComponent;
const disableDeleteButton = !onDeleteApi;
```

The buttons are driven by capability rather than by a separate boolean. A shell
given no `createFormComponent` has no create surface to open, so offering an Add
button would produce an empty modal; the same reasoning covers Edit and Delete.
This is why those three flags are `Omit`ted from the props — accepting them would
let a caller enable a button that leads nowhere, and disabling them is already
achieved by leaving the corresponding form or API prop off.

`ModalHandler` is likewise rendered only when `onCreateApi || onEditApi`. With
neither, no mutation can fire and the two `Modal` elements would be permanently
closed dead weight.

## The context is generic-erased on purpose

`ModalTableShellContextValue<T>` is **invariant** in `T`: `openEditModal` takes a
row (`T` in an input position) while `activeEditRecord` and `setActiveEditRecord`
carry one (`T` in an output position). No concrete type is assignable in both
directions at once, so the usual `createContext<Value<unknown> | null>` trick that
works for covariant context values does not type-check here.

The context is therefore created at `any` with a targeted
`@typescript-eslint/no-explicit-any` disable, and `useModalTableShellContext<T>()`
casts back to `ModalTableShellContextValue<T>` at the point of use — where the
caller is the one who knows the row type. The erasure is confined to two lines in
`ModalTableShell.context.ts`; nothing else in the shell sees `any`. The reader
throws outside a provider rather than returning `null`, so a misplaced consumer
fails at mount with a named error instead of on the first property access.

## `TCreate` and `TEdit` are what remove the casts

```ts
ModalTableShell<TRow extends object, TCreate = TRow, TEdit = TCreate>
```

A form's value shape routinely differs from the table row: the row carries
server-owned fields (`id`, `createdAt`, a nested `owner` object) that the form
never edits, and the form carries shapes the row does not (a `Date` where the row
has an ISO string, a `File`, a confirm-password field). Typing `onSubmit` against
the row type forced the consumer to write `values as unknown as Row` at the
boundary — the exact cast CLAUDE.md names as an anti-pattern.

Three generics remove the need for it. `createFormComponent` is
`ComponentType<ModalFormComponentProps<TRow, TCreate>>` and `onCreateApi` is
`(values: TCreate) => Promise<unknown>`, so the value the form emits and the
value the API receives are the same type and neither is `TRow`. The edit path is
the same with `TEdit`, plus the row itself: `onEditApi(values: TEdit, record: TRow)`
gets both, because an update usually needs the form values _and_ the record's id.

`ModalFormComponentProps<TRecord, TFormValues = TRecord>` splits along the same
line for the opposite reason — `initialValues` is `Partial<TRecord>` because the
edit modal prefills from the row it was opened with, while `onSubmit` emits
`TFormValues`. A form that maps between them does so in its own body, which is
where the knowledge of the mapping belongs.

The defaults (`TCreate = TRow`, `TEdit = TCreate`) mean the common case — one
form shape, matching the row — is still `<ModalTableShell<User>>` with no extra
type arguments.

`TRow extends object` and not `extends Record<string, unknown>`. A domain entity
is a plain interface; requiring an index signature on it to satisfy a shell would
push a structural detail of the shell into every consumer's type layer.

## Delete is confirmed here, mutated here, and invalidated on settled

`handleDeleteClick` is what `DataTableShell` receives as `onDeleteClick`. It
opens `modals.openConfirmModal` with a red warning glyph, a singular/plural body
built from `ids.length` and `moduleInfo.name`, and fires `deleteMutation` from
`onConfirm`.

The mutation runs the ids through `Promise.allSettled`, not `Promise.all`. A bulk
delete of five records where the third rejects should still delete the other
four; `allSettled` lets every request finish, then the mutation counts the
rejections and throws a `"N deletions failed"` error so the operator sees the
partial failure. `Promise.all` would have short-circuited on the first rejection
and left the outcome of the remaining requests unobservable.

`onSettled` — not `onSuccess` — carries the `invalidate()`. That is the direct
consequence of the partial-failure case: after three of five deletions land, the
cache is stale whether the mutation resolved or threw, and invalidating only on
success would leave three deleted rows on screen.

`invalidate()` normalises `queryKey` before handing it to
`invalidateQueries`: a `string` is `split(".")`, an array is used as-is. `ModalHandler`
carries its own identical copy, since it is a sibling rather than a descendant of
the function that defines it. Prefer array keys from `createQueryKeys` — the
dot-split path exists for the older stringly-typed keys and cannot express a key
segment that contains a dot.

## `onEditTrigger` opens first and fills in after

The edit path has two shapes. Without `onEditTrigger`, `handleEditClick` sets the
clicked row as `activeEditRecord` and opens the modal — one synchronous step.

With `onEditTrigger`, the order is inverted: `setEditLoading(true)` and
`open()` run _before_ the await, so the modal appears immediately with a
`Loader` inside it, and `setActiveEditRecord(enriched)` replaces it with the form
when the fetch resolves. Waiting for the promise before opening would leave the
operator clicking Edit and watching nothing happen for the duration of a request.

A rejection notifies, closes the modal, and leaves `activeEditRecord` at its
previous value; `setEditLoading(false)` is in a `finally`, so a failure cannot
latch the spinner on.

`ModalHandler` renders the edit form only when `editLoading` is false _and_
`activeEditRecord` is non-null, so the enrich-then-fill sequence never flashes a
form bound to the un-enriched row.

## Modal padding is the consumer's, deliberately

Both `Modal`s are rendered `padding={0}` and `withCloseButton={false}`, with
`ShellModalHeader` supplying the breadcrumb strip (`parentLabel / currentLabel`),
its own close button, and a `Divider`. The header owns its padding through
`SHELL_MODAL_HEADER` (16 / 8).

Below the divider, the form body sits in a `Box` whose `px`/`pb` come from
`MODAL_BODY_PADDING`, which is `0`. **The shell restores no padding around the
form.** That is a deliberate division — the form is an arbitrary consumer
component and only it knows whether its content should be inset, full-bleed, or
carry a footer that runs to the modal edge — but it means the padding obligation
in CLAUDE.md → Styling → Modals lands on the form component, not on the shell.
A form passed to `createFormComponent`/`editFormComponent` that does not wrap its
own fields in a padded `Box`/`Stack` will render flush against the modal edges.

`ShellModalHeader`'s close-button style is a hard-coded
`background: "white"` with a `gray-2` border in `shellModalHeader.styles.ts`. It
is a raw colour rather than a token and will not follow a dark scheme.

## What belongs in these modals

The surface doctrine is `.claude/DESIGN.md` Part 5F — modal as a
context-preserving surface, one job per modal, no nested modals, cards over
tables. It is not restated here. The load-bearing consequence for this shell is
that `createFormComponent`/`editFormComponent` should be **short** create/edit
forms. A form with real validation depth, its own table, or a multi-branch
workflow is a page, and the route-based `DataTableShell` + `FormShell` pairing is
the surface for it.

## Notifications are fixed, messages are partly configurable

Create, edit, and delete each show a green success notification and a red failure
one, built from `moduleInfo.label ?? moduleInfo.name`. Only the error text is
overridable, through `getErrorMessage(error)`, which `ModalTableShell` forwards to
`ModalHandler` for the create and edit mutations.

The delete mutation does **not** consult `getErrorMessage`. It prefers
`err.message` — which for the partial-failure path is the shell's own
`"N deletions failed"` string — and falls back to a generic message. So an app
that has configured `getApiErrorMessage` will see it applied on create and edit
but not on delete.

## Known limits

- **Selection clears when the confirm dialog opens, not when the delete
  succeeds.** `DataTableShell`'s bulk bar `await`s `onDeleteClick` and calls
  `clearSelection()` when it resolves, keeping the selection on a rejection.
  `handleDeleteClick` returns `undefined` as soon as `openConfirmModal` is
  called, so it resolves immediately — the selection is cleared while the dialog
  is still on screen, and is gone whether the operator confirms, cancels, or the
  deletion fails.
- **The confirm modal does not restore padding through `inner`.** CLAUDE.md
  requires `styles.inner` padding on `openConfirmModal`; this call passes
  `confirmProps`, `cancelProps`, and `labels` only.
- **The create modal receives no `initialValues`.** `ModalHandler` passes
  `onSubmit` and `isLoading` to `CreateFormComponent` and nothing else, so a
  create form seeds its own defaults. `Partial<TRecord>` on
  `ModalFormComponentProps` is for the edit path.
- **`transformOnDelete` returns `unknown` and is cast back.** Its result is
  passed to `onDeleteApi` as `id as string | number`, so a transform that returns
  some other shape type-checks and fails at runtime.
- **`onCreateSuccess`/`onEditSuccess` fire after the modal has already closed**
  and after invalidation. They are for side effects, not for cancelling the
  close.
- **No CSS module.** `tsc` emits no CSS and the package ships only `dist`, so
  everything here is Mantine props and the `style` prop.
