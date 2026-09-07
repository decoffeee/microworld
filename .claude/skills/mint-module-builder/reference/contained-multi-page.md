# MultiPageModule — Build Guide (Contained · 2–4 routes)

> Read this after the router (`SKILL.md`) has landed you on **Contained · 2–4 routes**.
> A list route on `DataTableShell` plus dedicated `new` / `edit` / `view` routes, the
> forms on `FormWrapper` + `FormShell`. For modal create/edit on one route use
> `contained-single-page.md`.
>
> **Props are not restated here.** `usage-doc/admin/DataTableShell.md`,
> `usage-doc/admin/FormWrapper.md`, `usage-doc/admin/FormShell.md` carry the prop tables,
> the multi-step contract (`steps` and `stepFields` must match), and full examples.

## When to use

- Distinct URLs: `/watches`, `/watches/new`, `/watches/[id]`, `/watches/[id]/edit`.
- The form has validation depth, sections, steps, or uploads; or a detail page exists.

## File structure (the repo convention)

Everything in `contained-single-page.md` §File structure, plus:

```
├── pages/
│   ├── new/    <name>-new.tsx  + index.ts   → Module<Name>New
│   ├── edit/   <name>-edit.tsx + index.ts   → Module<Name>Edit
│   └── view/   <name>-view.tsx + index.ts   → Module<Name>View
└── components/
    ├── <name>-form-fields/    # shared by new and edit
    └── <name>-states/         # <Name>Loading / <Name>Failure / <Name>NotFound
```

Reference module: `apps/mojito-app/modules/core/watches/` (all four routes);
`apps/gunaso/modules/core/registry/` (list + new + edit).

## Step 1–4 — types, hooks, api, columns

Identical to `contained-single-page.md` Steps 1–4. Add `use<Name>(id)` (a `useQuery` on
`<name>Keys.detail(id)`) to the hooks for the edit and view pages.

## Step 5 — `<name>.tsx` (the list)

Same shape as the single-route Step 6, mounting **`DataTableShell`** with
`newButtonHref="/<route>/new"` and `linkComponent={Link}`. If no bulk act exists, pass
`disableActions` — a checkbox column that leads nowhere is a lever that does nothing.

## Step 6 — `components/<name>-form-fields/`

Render the requirements doc's Form section. Single-step: one `Stack` of sections.
Multi-step: one component per step, keyed by `current` from `useFormControls()`; the
step list comes from `steps` (FormShell) and `stepFields` (FormWrapper), same length.

## Step 7 — `pages/new/<name>-new.tsx`

```tsx
"use client";
export function Module<Name>New() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return (
    <ModuleErrorBoundary moduleName="<name>">
      <VisuallyHidden component="h1">New <label></VisuallyHidden>
      {/* FormShell's fixed header / scrolling body / fixed footer needs a bounded flex column. */}
      <Box style={{ display: "flex", flex: 1, flexDirection: "column", minHeight: 0 }}>
        <FormWrapper<<Name>FormValues>
          hasDirtCheck
          initial={EMPTY_<NAME>_FORM}
          validation={[<name>FormSchema]}
          finalSubmitFn={async (values) => {
            try {
              const created = await create<Name>(values);
              await queryClient.invalidateQueries({ queryKey: <name>Keys.all });
              notifications.show({ color: "green", title: "…", message: "…" });
              router.push(`/<route>/${created.id}`);
              return { ok: true };
            } catch (error) {
              return { ok: false, message: getApiErrorMessage(error) };
            }
          }}
        >
          <FormShell title="New <label>" submitLabel="Create <label>"
            onBack={() => router.push("/<route>")} onCancel={() => router.push("/<route>")}>
            <<Name>FormFields />
          </FormShell>
        </FormWrapper>
      </Box>
    </ModuleErrorBoundary>
  );
}
```

`finalSubmitFn` already owns the failure notification — do not wrap it in a second
always-notifying `useAppMutation`.

## Step 8 — `pages/edit/<name>-edit.tsx`

Same as new, plus: `use<Name>(id)` first; render `<Name>Loading` / `<Name>NotFound` /
`<Name>Failure` (with retry) before the form; `key={detail.id}` on `FormWrapper` because
`initial` is read once at mount; map the detail to form values in `<name>.utils.ts`.

## Step 9 — `pages/view/<name>-view.tsx`

No shell. `use<Name>(id)`, the three state components, then the page composed of
`@peppermint/ui` primitives and app components (`@/components`). Every act on the record
lives here as well as in the row menu; destructive ones go through
`openReasonConfirmModal` with a consequence sentence.

## Step 10 — `index.ts`, routes, `docs/AI.md`

```ts
export { Module<Name> } from "./<name>";
export { Module<Name>New } from "./pages/new";
export { Module<Name>Edit } from "./pages/edit";
export { Module<Name>View } from "./pages/view";
export type { <Row>, <Name>FormValues, … } from "./<name>.types"; // the shared vocabulary
```

One `app/(admin)/<route>/…/page.tsx` per route, each a named import + `export default`
(orchestrator-owned under dispatch — report them). `docs/AI.md` per `AI-AUTHORING.md`;
copy the shape of `apps/mojito-app/modules/core/watches/docs/AI.md`.

## Common mistakes

- Everything in `contained-single-page.md` §Common mistakes.
- A form page without the bounded flex `Box` — the footer scrolls away.
- Edit without `key={detail.id}` — the second record inherits the first record's values.
- A `steps` / `stepFields` length mismatch.
- Importing a page from inside another module — go through the module `index.ts`.
