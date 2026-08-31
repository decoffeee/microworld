# @peppermint/admin

Admin shells, wrappers, and the framework primitives that absorb the boilerplate
a list/CRUD module used to hand-write.

**Status: partial.** This is the one package where what exists differs from what
CLAUDE.md describes. Read the table before assuming an import will resolve.

## What exists today

| Area                    | Exports                                                                                 | State        |
| ----------------------- | --------------------------------------------------------------------------------------- | ------------ |
| `src/data` — resources  | `createResourceApi`                                                                     | ✅ built     |
| `src/data` — query keys | `createQueryKeys`                                                                       | ✅ built     |
| `src/data` — mutations  | `useAppMutation`, `configureAppMutations`                                               | ✅ built     |
| `src/feedback`          | `ModuleErrorBoundary`                                                                   | ✅ built     |
| `src/columns`           | `StatusBadge`, `statusColumn`, `statusOptions`, `dateColumn`, `booleanColumn`           | ✅ built     |
| `src/actions`           | `RowActionsMenu`, `rowActionsColumn`, `openReasonConfirmModal`, `openTypedConfirmModal` | ✅ built     |
| `src/shells`            | `AdminShell`, `DataTableShell`, `ModalTableShell`, `FormShell`                          | ✅ built     |
| `src/wrappers`          | `FormWrapper`, `DataTableWrapper`                                                       | ✅ built     |
| `src/wrappers`          | `RequireStaff`                                                                          | ⬜ not built |

The unbuilt group exists as a folder with an empty barrel and a comment saying
what belongs there. That is deliberate: the barrel chain and the doc obligations
are already in place, so adding a primitive is a fill-in rather than a
restructure.

**A module that needs a status pill, a date cell, a dots menu, or a
reason-confirm dialogue uses the primitive.** Hand-rolling one in a module is the
anti-pattern; where the primitive does not cover a case, extend it here rather
than forking it into `apps/`.

Full API and examples: [`usage-doc/admin/primitives.md`](../../usage-doc/admin/primitives.md).

## The data layer

Three primitives that between them remove most of a list module's plumbing.

**`createResourceApi`** — a typed CRUD surface over one REST resource. Owns the
trailing-slash paths, the `meta.count → total` remap, and DRF's `ordering`
parameter.

```ts
export const grantApi = createResourceApi<Grant, GrantCreate, GrantUpdate>({
  client: api, // the app's instance, from src/lib/api.ts
  basePath: "/grants",
});

const { rows, total } = await grantApi.list({ page: 2, ordering: "-created" });
await grantApi.action("archive")(id);
```

Resource-specific filters go in the `filters` bag, not as loose keys:
`grantApi.list({ page: 1, filters: { status: "active" } })` → `?page=1&status=active`.

**`createQueryKeys`** — typed array-form keys. Array form is what lets
`invalidateQueries` match a family by prefix; a stringly-typed `"grants.list"`
cannot.

```ts
export const grantKeys = createQueryKeys("grants");
grantKeys.lists(); // ["grants", "list"]        — invalidates every list variant
grantKeys.detail(7); // ["grants", "detail", 7]
```

**`useAppMutation`** — `useMutation` + notification + cache invalidation in one
call.

```ts
const { mutate, isPending } = useAppMutation({
  mutationFn: (values: GrantFormValues) => grantApi.create(values),
  successMessage: "Grant created.",
  invalidateKeys: [grantKeys.lists()],
});
```

Register the app's error-message resolver once at boot:

```ts
configureAppMutations({ getErrorMessage: myResolver });
```

Your own `onSuccess` / `onError` still run, after the notification and
invalidation. They are forwarded by spread, so a React Query signature change
cannot silently drop an argument.

## ModuleErrorBoundary

The mandated module-level error boundary. Wrap module content — never the app
root, where one bad render blanks the whole shell instead of one panel.

```tsx
<ModuleErrorBoundary moduleName="grants" resetKeys={[grantId]}>
  <GrantsTable />
</ModuleErrorBoundary>
```

`resetKeys` clears the error when a listed value changes, so navigating to a
different record recovers without a reload. Errors are reported to `onError` and
logged — never swallowed.

It is a class component. That is the one sanctioned exception to
functional-components-only: `componentDidCatch` has no hook equivalent.

## The wrappers

Two headless engines. They render nothing — they own state and hand it to
descendants through context, and the shells (unbuilt) are the chrome on top.

**`FormWrapper`** — form state, Zod validation, dirty tracking, multi-step
navigation, submit. Every module form is built on it; hand-rolling `useForm` is
the anti-pattern. Fields read `useFormInstance()`, steppers and footers read
`useFormControls()` — split so typing in a field never re-renders the footer.
[Usage](../../usage-doc/admin/FormWrapper.md) ·
[Implementation](../../packages/admin/docs/FormWrapper.md).

**`DataTableWrapper`** — table query state (page, search, sort, filters,
selection, column prefs, density) plus the React Query fetch, in client or
server mode. Each instance owns its own Zustand store, so two tables on a page
never collide. Read it with `useTableData()`, `useTableStore()`,
`useTableSelection()`, `useInvalidateTable()`.
[Usage](../../usage-doc/admin/DataTableWrapper.md) ·
[Implementation](../../packages/admin/docs/DataTableWrapper.md).

Both write refs during render on purpose — that is what keeps their public
callbacks referentially stable — so `react-hooks/refs` is scoped off for
`src/wrappers/**` in the package's ESLint config.

## Layout

```
packages/admin/src/
├── index.ts
├── data/       queryKeys.ts · resourceApi.ts · useAppMutation.ts
├── feedback/   ModuleErrorBoundary/
├── columns/    StatusBadge/ · statusColumn · dateColumn · booleanColumn
├── actions/    RowActionsMenu/ · rowActionsColumn · ReasonConfirmModal/ · TypedConfirmModal/
├── shells/     AdminShell/ · DataTableShell/ · ModalTableShell/ · FormShell/
└── wrappers/   DataTableWrapper/ · FormWrapper/
```

## Constraints

- Depends on `@peppermint/ui`, `@peppermint/utils`, `@peppermint/api-client` —
  and nothing in `apps/`.
- `react`, `react-dom`, `@tanstack/react-query`, `zustand` are peer dependencies.
  See [why](../architecture/packages.md#peer-dependencies).
- Shell generics exist so `as unknown as` never appears at the modal/form
  boundary. See [TypeScript](../conventions/typescript.md#generics-at-the-shell-boundary).

## Building the shells

`AdminShell` is built — the app chrome (header, collapsible sidenav, user menu).
See [`AdminShell.md`](../../packages/admin/docs/AdminShell.md) for its internals
and [`usage-doc/admin/AdminShell.md`](../../usage-doc/admin/AdminShell.md) for the
API. It is framework-agnostic on purpose: it takes `pathname` and a
`linkComponent` rather than depending on `next`.

The other three are the largest remaining piece. Two things to settle before
writing one:
the `DataTableShell` column contract — which `statusColumn`, `dateColumn`, and
`rowActionsColumn` all return — and the `FormWrapper` state engine that
`FormShell` decorates. Both are described in CLAUDE.md → Framework Primitives.

`FormShell` and `ModalTableShell` are noted in CLAUDE.md as legacy outliers with
colocated `docs/README.md` files. Built fresh here, they take the canonical path:
`packages/admin/docs/<Name>.md`.
