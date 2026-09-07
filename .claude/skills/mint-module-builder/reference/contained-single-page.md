# ContainedModule — Build Guide (Contained · single route)

> Read this after the router (`SKILL.md`) has landed you on **Contained · one route**.
> One URL owns the whole lifecycle: the list is the page, and create / edit open in the
> shell's modals. For dedicated new / edit / view routes use `contained-multi-page.md`.
>
> **Props are not restated here.** The shell's full prop table, generics, and a complete
> working example live in `usage-doc/admin/ModalTableShell.md`; the list surface it wraps
> is `usage-doc/admin/DataTableShell.md`. Read the one you mount.

## When to use

- One URL (e.g. `/settings/roles`); create and edit are **short forms** (≤ ~8 fields, no
  uploads, no steps). Deeper forms belong on a route (`DESIGN.md` Part 5F).
- A list with no create/edit at all is still Contained — mount `DataTableShell` instead of
  `ModalTableShell` and skip the form steps.

## File structure (the repo convention — copy it, do not invent)

```
modules/<group>/<name>/
├── index.ts                 # export { Module<Name> } from "./<name>"; + shared vocabulary types
├── <name>.tsx               # Module<Name> — the page; mounts the shell
├── <name>.types.ts          # row, list params/result, form values
├── <name>.constants.ts      # labels, tab statuses, EMPTY_<NAME>_FORM, endpoint path
├── <name>.schema.ts         # Zod schema(s) for the form
├── <name>.api.ts            # fetch/create/update/remove — the integration seam
├── <name>.hooks.ts          # createQueryKeys, to<Name>ListParams, fetch<Name>Page, mutations
├── <name>.columns.tsx       # DataTableShellColumn<Row>[]
├── <name>.fixtures.ts       # stand-in data until the endpoint exists (delete when live)
├── <name>.utils.ts          # optional
├── components/
│   ├── index.ts
│   └── <name>-form-fields/  # <Name>FormFields.tsx + .types.ts + index.ts
└── docs/AI.md
```

Module entry and page files are `kebab-case` (`watches.tsx`). Files under `components/`
are `PascalCase` for **new** work (`CLAUDE.md → Naming`); several existing modules
(`registry`, `auth`, `complaints/*`) are kebab-case — follow `CLAUDE.md`, not the
sibling, and never rename a sibling's files as a side effect. Reference modules: `apps/gunaso/modules/core/
registry/` (list page) and `apps/mojito-app/modules/core/watches/` (list + hooks + columns).

## Step 1 — `<name>.types.ts`

Row type is a **plain interface**. Form values type is
`interface <Name>FormValues extends Record<string, unknown>` — `FormWrapper` constrains
`T extends Record<string, unknown>` and the gate exempts names ending in `Values`. Keep
create/update payloads distinct from the read row.

## Step 2 — `<name>.hooks.ts`

```ts
export const <name>Keys = createQueryKeys("<name>");           // array-form keys
export function to<Name>ListParams(params?: QueryParams) {…}   // shell params → endpoint params
export async function fetch<Name>Page(params?: QueryParams) {…} // queryGetFn for the shell
```

Mutations that are not the shell's own (pause, archive, …) use `useAppMutation` and
invalidate `<name>Keys.all`. See `usage-doc/admin/primitives.md`.

## Step 3 — `<name>.api.ts`

When the resource is REST, `createResourceApi<Row, Create, Update>({ client: api,
basePath })` from `@peppermint/admin` replaces the hand-written functions. `api` comes from
`@/lib/api` — never `@peppermint/api-client`, never inline Axios. Until the endpoint exists,
the bodies return fixtures and the docblock carries the go-live snippet.

## Step 4 — `<name>.columns.tsx`

`DataTableShellColumn<Row>[]`, ordered by scan priority (identity → load-bearing status →
the few facts that drive the decision → levers). Status via `statusColumn` / `StatusBadge`
(`usage-doc/admin/columns.md`); row levers via `rowActionsColumn` (`actions.md`). Icons from
`@peppermint/ui/icons` only. No `render` for plain text.

## Step 5 — `components/<name>-form-fields/<Name>FormFields.tsx`

The form design (controls, order, grouping) is already fixed in the requirements doc's
Form section — render it, do not re-decide it. Fields read the engine via
`useFormInstance<<Name>FormValues>()` and spread `form.getInputProps(...)`. Never
`useForm`. The modal supplies the chrome: **no `FormShell`** here.

## Step 6 — `<name>.tsx`

```tsx
"use client";
import { ModalTableShell, ModuleErrorBoundary } from "@peppermint/admin";
import { VisuallyHidden } from "@peppermint/ui";
import "@peppermint/ui/styles/datatable.css"; // required — the table sheet is opt-in

export function Module<Name>() {
  return (
    <ModuleErrorBoundary moduleName="<name>">
      <VisuallyHidden component="h1"><Label></VisuallyHidden> {/* shells emit no heading */}
      <ModalTableShell<Row, <Name>FormValues>
        columns={<name>Columns}
        queryKey={<name>Keys.lists()}
        queryGetFn={fetch<Name>Page}
        createFormComponent={<Name>Form}
        editFormComponent={<Name>Form}
        onCreateApi={(values) => <name>Api.create(values)}
        onEditApi={(values, record) => <name>Api.update(record.id, values)}
        onDeleteApi={(id) => <name>Api.remove(id)}
        moduleInfo={{ name: "<name>", label: "<Label>", description: "…" }}
        tabs={tabs}          // DataTableShellTab<Row>[] — use `filter`, never `forceFilter`
        enableServerQuery
      />
    </ModuleErrorBoundary>
  );
}
```

No wrapper `Paper` around the shell — `AdminShell.Main` is the container. Specify the
shell generics; never `values as unknown as Row`.

## Step 7 — `index.ts`, then the route

```ts
export { Module<Name> } from "./<name>";
```

Add `export * from "./<name>";` to `modules/<group>/index.ts` and create
`app/(admin)/<route>/page.tsx` as one named import + `export default` (orchestrator-owned
when you are a dispatched builder — report the lines instead).

## Step 8 — `docs/AI.md`

Mandatory. Author per `.claude/AI-AUTHORING.md`; the shape to copy is
`apps/mojito-app/modules/core/watches/docs/AI.md` (module type, routes, exports, "the one
thing to know first", read-by-task table, files table, acts table, output contract).

## Common mistakes

- Forgetting `import "@peppermint/ui/styles/datatable.css"` — the table renders unstyled.
- `forceFilter` on a tab — filters client-side after paging; `filter` sends it to the server.
- An untyped `tabs` array — type it `DataTableShellTab<Row>[]`.
- `render` wrapping plain text; a column with only colour for status.
- Leaving the shell generics at their defaults and casting at the form boundary.
