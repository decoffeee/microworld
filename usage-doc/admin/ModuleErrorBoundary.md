# ModuleErrorBoundary

```tsx
import { ModuleErrorBoundary } from "@peppermint/admin";
```

The mandated module-level error boundary. Catches render errors in the subtree
and shows a recoverable fallback instead of a blank screen.

## Usage

```tsx
<ModuleErrorBoundary moduleName="grants" resetKeys={[grantId]}>
  <GrantsTable />
</ModuleErrorBoundary>
```

## Props

| Prop         | Type                                  | Default                             | Notes                                      |
| ------------ | ------------------------------------- | ----------------------------------- | ------------------------------------------ |
| `children`   | `ReactNode`                           | —                                   | the guarded content                        |
| `fallback`   | `(error, reset) => ReactNode`         | Mantine `Alert` with a retry button |                                            |
| `resetKeys`  | `readonly unknown[]`                  | —                                   | any change clears the error and re-renders |
| `moduleName` | `string`                              | `"module"`                          | appears in the console log                 |
| `onError`    | `(error, { componentStack }) => void` | —                                   | for reporting; does not suppress logging   |

## Placement

At the **module** level, not the app root:

```tsx
// ✅ one panel fails, the shell survives
<AdminShell>
  <ModuleErrorBoundary moduleName="grants">
    <ModuleGrants />
  </ModuleErrorBoundary>
</AdminShell>

// ❌ one bad render blanks the entire application
<ModuleErrorBoundary>
  <App />
</ModuleErrorBoundary>
```

A boundary at the root converts every local failure into a total one, and takes
the navigation down with it — leaving the user no way out but a reload.

## resetKeys

Without them, the fallback persists until remount — so navigating from a broken
record to a working one still shows the error.

```tsx
<ModuleErrorBoundary resetKeys={[grantId, filters.status]}>
```

Values are compared with `Object.is`, positionally. Pass route params and the
active record id — the things that change when the user navigates _away from_
whatever broke.

## Custom fallback

```tsx
<ModuleErrorBoundary
  moduleName="grants"
  fallback={(error, reset) => (
    <EmptyState title="Grants unavailable" description={error.message} onRetry={reset} />
  )}
>
```

`reset` clears the error and re-renders children. If the cause was transient —
a failed lazy chunk, a race — that recovers. If it was deterministic, the error
returns immediately, which is honest.

## What it does not catch

React error boundaries only catch errors thrown during **render**, in lifecycle
methods, and in constructors below them. Not caught:

- **Event handlers** — use try/catch, or route the work through
  `useAppMutation`, which notifies on failure.
- **Async code** — a rejected promise in `useEffect` or a bare `setTimeout`.
- **Server-side rendering.**
- **Errors thrown by the boundary's own fallback.**

Query and mutation failures are the common case here, and neither reaches a
boundary by default. Handle them with `isError` on the query and
`useAppMutation`'s notification on the mutation.

## Reporting

`onError` receives the error and the component stack, and the boundary also logs
to the console with `moduleName`. Both happen — the callback is a side channel,
not a way to silence the log. Errors are never swallowed.

## Note on the implementation

It is a class component. That is the sanctioned exception to
functional-components-only: `componentDidCatch` has no hook equivalent, and
React provides no hook-based error boundary. Do not "modernise" it.
