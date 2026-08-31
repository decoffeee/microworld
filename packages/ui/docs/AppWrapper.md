# AppWrapper — Implementation

Consumer docs: [`usage-doc/ui/AppWrapper.md`](../../../usage-doc/ui/AppWrapper.md).

```
src/providers/AppWrapper/
├── AppWrapper.tsx
├── AppWrapper.types.ts
└── index.ts
```

## Theming

`AppWrapper` always applies [`peppermintTheme`](./theme.md) and merges any
`theme` prop on top with `mergeThemeOverrides` — it is never a
default-if-absent. Rationale in that file.

## Why it lives in `@peppermint/ui`

`AppWrapper` imports `QueryClientWrapper`, so the two must share a package — the
alternative, `ui` importing from `admin`, inverts the dependency direction.

Beyond that: it is Mantine provider composition, which is `ui`'s job, and it is
app-level rather than admin-level. Hosting it in `@peppermint/admin` would force
an app that uses only `ui` to depend on the entire admin package to render
providers. CLAUDE.md already declares `@tanstack/react-query` a peer of `ui`,
which only makes sense if query infrastructure lives here.

## Why `src/providers/` and not `src/components/`

A provider supplies context to a subtree; it does not draw anything. Keeping
`components/` for rendered UI means the barrel does not mix the two. Group
folders are free-form in this repo (`shells/`, `data/`, `columns/`, `feedback/`),
so this adds no new pattern.

## The CSS self-import

```ts
import "@peppermint/ui/styles.css";
```

Self-referencing — Node and TypeScript both resolve a package's own `name`
through its `exports` map, so this reaches `src/styles.css` from inside the
package that declares it.

**Why here rather than in the app's root layout.** The app cannot forget it. The
previous contract asked every layout to import the stylesheet by hand, which
fails silently: the app renders, unstyled, with no error pointing at the missing
line.

**Why one import rather than the five `@mantine/*` stylesheets.** `styles.css`
stays the single list. Adding a Mantine domain to the base bundle is one line
there, not one line in two places that drift apart.

Three consequences worth knowing:

1. **`tsc` needs `src/css.d.ts`** (`declare module "*.css"`) or the import fails
   to resolve. That file is ambient, so it is not emitted to `dist` and consumers
   never see it.
2. **Plain Node can no longer import `@peppermint/ui`** — it has no CSS loader
   and throws `ERR_UNKNOWN_FILE_EXTENSION`. The smoke test in
   `docs/guides/verification.md` registers a stub loader for this. Bundlers and
   Vitest are unaffected; Jest needs a `moduleNameMapper` entry.
3. **`package.json` must keep `sideEffects: ["*.css"]`** so bundlers do not
   tree-shake the import away.

## `withQuery` defaults to `true`

Every app in this repo routes server state through React Query. A `false` default
would fail at runtime — "No QueryClient set" on the first `useQuery` — rather
than at build time, which is the worse failure mode.

The import of `QueryClientWrapper` is static, so `@tanstack/react-query` is
required even at `withQuery={false}`. That is acceptable because it is already a
declared peer; the alternative (a lazy import) would buy nothing and add a
suspense boundary.

## `queryConfig`

Forwards to `QueryClientWrapper`. Without it, an app wanting a different
`staleTime` would have to bypass `AppWrapper` and hand-assemble the tree, which
defeats the point of having one.

## What deliberately is not here

`<ColorSchemeScript />` belongs in the layout's `<head>`, above where this
component mounts, so it cannot be moved inside. Its absence causes a
light-to-dark flash on first paint. The usage doc carries it as a required step —
it is the one thing an app must still wire by hand.

## Editing constraints

- `"use client"` — Mantine providers use hooks.
- Adding a provider to the tree: also add its stylesheet to `src/styles.css` and
  its package to `dependencies`, or it resolves at build time and breaks at
  runtime.
- Prop changes update `.types.ts`, this file, and the usage doc in one commit.
