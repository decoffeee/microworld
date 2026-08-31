# ModuleErrorBoundary — Implementation

Consumer docs: [`usage-doc/admin/ModuleErrorBoundary.md`](../../../usage-doc/admin/ModuleErrorBoundary.md).

```
src/feedback/ModuleErrorBoundary/
├── ModuleErrorBoundary.tsx        the class
├── ModuleErrorBoundary.types.ts   props + state
└── index.ts
```

## Why a class

React provides no hook-based error boundary. `componentDidCatch` and
`getDerivedStateFromError` are class-only APIs, and there is no plan to change
that. This is the sanctioned exception to functional-components-only in
CLAUDE.md — it is not an oversight and should not be "modernised".

## State and reset

State is one field: `error: Error | null`. `getDerivedStateFromError` sets it;
`reset` clears it, which re-renders `children` from scratch.

`reset` is an arrow-function class property so it can be passed to the fallback
without binding.

## resetKeys

`componentDidUpdate` compares the previous and current `resetKeys` with
`Object.is`, positionally, and resets when they differ.

Guarded by `if (!this.state.error || !resetKeys) return` — without the error
check, every parent re-render that produced a new array identity would call
`setState`, and the shallow-compare would not save it because the values are
compared, not the array.

The comparison is intentionally shallow. Deep-comparing would make the cost of
this hook proportional to whatever the caller passed, on every update.

## Logging

Both `onError` and `console.error` fire in `componentDidCatch`. The callback is a
side channel for a reporting service, not a way to silence the log — "never
swallow errors" is a repo rule, and a boundary is exactly where swallowing is
tempting.

`moduleName` is included in the log line because a component stack alone rarely
identifies which module failed.

## Fallback

The default is a Mantine `Alert` with the error message and a retry button, built
from `@peppermint/ui` imports only. Consumers override with the `fallback` prop,
which receives `(error, reset)`.

Note it renders `error.message` directly. Acceptable for an internal admin tool;
if this package ever backs a public surface, that message may leak server detail
and should be gated on environment.

## Known limits

- Does not catch errors in event handlers, async code, or SSR — React's
  constraint, not this component's.
- An error thrown _by the fallback_ is not caught and will propagate to whatever
  boundary sits above. Keep custom fallbacks trivial.

## Editing constraints

- Component structure is fixed: `.tsx`, `.types.ts`, `index.ts`, three-level
  barrel chain up through `src/feedback/index.ts` to `src/index.ts`.
- Prop changes update `.types.ts`, this file, and the usage doc in the same
  commit.
