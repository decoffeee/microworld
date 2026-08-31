# Adding a Component to a Package

The structure below is the same everywhere in the monorepo — packages, layouts,
modules, apps. What differs between packages and apps is the barrel depth and the
documentation obligation.

## The folder

```
<ComponentName>/                 folder in kebab-case? No — PascalCase here,
├── <ComponentName>.tsx          matching the component (see note below)
├── <ComponentName>.types.ts     required — props as <ComponentName>Props
├── index.ts                     required — barrel
└── … optional files
```

> Folder casing: CLAUDE.md specifies `kebab-case` folders generally, and the
> existing package components use `PascalCase` folders matching the component
> name (`src/feedback/ModuleErrorBoundary/`). Follow the surrounding code — for
> package components that means PascalCase.

Optional files, and the threshold that earns each one:

| File          | Add when…                                                     |
| ------------- | ------------------------------------------------------------- |
| `.module.css` | a style cannot be expressed with Mantine props or `style`     |
| `.hooks.ts`   | a hook is used in more than one place, or exceeds ~30 lines   |
| `.utils.ts`   | a helper is called from more than one place in the component  |
| `.store.ts`   | state has more than 2 fields, or needs non-setter actions     |
| `.context.ts` | more than 2 children need a value without prop drilling       |
| `components/` | the parent exceeds ~200 lines, or a child is reused elsewhere |

Below the threshold, keep it in the component file. A `.utils.ts` with one
four-line helper used once is a file to open, not a simplification.

## Steps

1. **Write the component.** `"use client"` at the top — every component in a
   `@peppermint/*` package needs it, because Mantine uses hooks.
2. **Props in `.types.ts`**, named `<ComponentName>Props`. Not inline.
3. **Export from the component's `index.ts`** — the component and its types.
4. **Add to the group barrel** (`src/<group>/index.ts`), with an explicit
   `.js` specifier: `export * from "./ComponentName/index.js"`.
5. **Add to `src/index.ts`** if it is public API. Skip this deliberately for
   package-internal components.
6. **Write `packages/<pkg>/docs/<Name>.md`** — how it works inside: internals,
   key decisions, gotchas for whoever changes it next.
7. **Write `usage-doc/<pkg>/<Name>.md`** — how to use it: props table, examples,
   states.

Steps 6 and 7 are not optional and not deferrable. The doc lifecycle table in
CLAUDE.md treats code and docs as one change: a prop added means both files
change in the same commit.

## Ordering within the component file

Hooks at the top, derived values next, handlers after, JSX last. Do not
interleave them — a `useState` three-quarters of the way down is invisible.

```tsx
export function UserCard({ userId }: UserCardProps) {
  const { data, isPending } = useQuery(/* … */);
  const [expanded, setExpanded] = useState(false);

  const displayName = data ? `${data.first} ${data.last}` : "";

  const handleToggle = () => setExpanded((v) => !v);

  return; /* … */
}
```

Functions over ~40 lines get their excess extracted into a named helper. Nested
ternaries stop at 2 levels; past that use an early return or a named variable.

## Styling

In this order, and stop at the first that works:

1. Mantine component props — `color`, `size`, `p`, `m`
2. The `style` prop — one-off values
3. CSS Modules — complex selectors, pseudo-elements, animations

Never the `sx` prop (deprecated). Never a global CSS class on a Mantine
component. No raw hex values or arbitrary spacing — use design tokens.

## Every state, every time

A component is not done until loading, empty, error, success, disabled, and
pending-mutation are all handled. That is a review gate, not a nice-to-have.

## Deleting a component

1. `grep -r "<ComponentName>" apps/ packages/` — if consumers exist, coordinate
   the removal instead of deleting.
2. Remove from all three barrel levels.
3. Delete `packages/<pkg>/docs/<Name>.md` and `usage-doc/<pkg>/<Name>.md`.
4. If it owned a context or store, grep for consumers of those exports too.
