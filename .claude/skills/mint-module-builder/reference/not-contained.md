# Not-Contained — Build Guide (reporting / info-card pages)

> Read this after the router (`SKILL.md`) has classified the page as **Not-Contained**:
> a reporting page (charts, KPIs, no CRUD) or a page made of information cards. A list
> of records — even a list of cards — is Contained; go back to the router if unsure.

No admin shell. The routing shape is still `ContainedModule` (one route) or
`MultiPageModule`; "Not-Contained" only means no table/form shell inside. Every stack
rule still applies: React Query for data, `@peppermint/ui` only, `ModuleErrorBoundary`,
all UI states.

Reference modules: `apps/mojito-app/modules/core/brief/` (signal board),
`apps/gunaso/modules/core/dashboard/` (bento dashboard).

## File structure

```
modules/<group>/<name>/
├── index.ts               # export { Module<Name> } from "./<name>";
├── <name>.tsx             # Module<Name> — composes the page, owns the state switch
├── <name>.types.ts
├── <name>.constants.ts    # DEFAULT_RANGE, STALE_TIME_MS, labels
├── <name>.api.ts          # fetch functions (fixture bodies until live)
├── <name>.hooks.ts        # createQueryKeys + useQuery hooks
├── <name>.fixtures.ts
├── <name>.utils.ts
├── <name>.module.css      # the page grid — only what props/style cannot express
├── components/            # one folder per region; <Name>Skeleton / <Name>Failure / <Name>Empty
└── docs/AI.md
```

## Step 1 — hooks

```ts
export const <name>Keys = createQueryKeys("<name>");
export function use<Name>(range: Range) {
  return useQuery<Snapshot>({ queryKey: <name>Keys.detail(range), queryFn: () => fetch<Name>(range), staleTime: STALE_TIME_MS });
}
```

A board is the "detail" of one window, not a list — key it `detail(range)`.

## Step 2 — `<name>.tsx`

```tsx
"use client";
export function Module<Name>() {
  const [range, setRange] = useState<Range>(DEFAULT_RANGE); // URL params once there is a second shareable value
  const q = use<Name>(range);
  return (
    <ModuleErrorBoundary moduleName="<name>" resetKeys={[range]}>
      <div className={classes.board}>
        {" "}
        {/* AdminShell.Main has no padding — the page owns its gutter */}
        <VisuallyHidden component="h1">…</VisuallyHidden>
        {q.isPending ? (
          <BoardSkeleton />
        ) : q.isError ? (
          <BoardFailure
            message={getApiErrorMessage(q.error)}
            onRetry={() => void q.refetch()}
          />
        ) : (
          <Board snapshot={q.data} range={range} onRangeChange={setRange} />
        )}
      </div>
    </ModuleErrorBoundary>
  );
}
```

Name every output-contract state in the docblock: which are page-level, which regions
can be empty on their own, which are N/A and why (`DESIGN.md` Part 6).

## Step 3 — regions

One component folder per region under `components/`. Charts come from the subpath
`@peppermint/ui/charts`, never the main barrel. Read `apps/<app>/docs/design/` first —
mojito-app draws figures with its own bit components (`@/components/bit-*`), not chart
libraries.

## Step 4 — `index.ts`, route, `docs/AI.md`

As in `contained-single-page.md` Steps 7–8. The AI map states
`Module type: ContainedModule (Not-Contained — reporting)`.

## Common mistakes

- Mounting `DataTableShell` "just for the table" on a read-only page — use `Table` from
  `@peppermint/ui` fed by `useQuery`.
- Charts from the main barrel — `LineChart` is in `@peppermint/ui/charts`.
- A skeleton with no empty state — an empty dataset renders an honest "nothing yet".
- `useEffect` fetching because there is no shell — React Query is the rule, not the shell.
