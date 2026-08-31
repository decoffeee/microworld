# QueryClientWrapper — Implementation

Consumer docs: [`usage-doc/ui/QueryClientWrapper.md`](../../../usage-doc/ui/QueryClientWrapper.md).

```
src/providers/QueryClientWrapper/
├── QueryClientWrapper.tsx
├── QueryClientWrapper.types.ts
└── index.ts
```

## The `useState` initialiser

```ts
const [queryClient] = useState(() => new QueryClient({ … }));
```

Not `useMemo`, and not a module-level singleton.

- **Not inline** — `new QueryClient()` in the JSX would build a fresh client every
  render, discarding the cache each time and leaving every query stuck loading.
- **Not `useMemo`** — React may drop a memo's value; `useState` is guaranteed to
  keep it for the component's lifetime, and `StrictMode`'s double-invoke does not
  produce two clients.
- **Not module-level** — in Next's server runtime a module-scope client is shared
  across requests, which leaks one user's cached data into another's response.

## The merge

```ts
new QueryClient({
  ...config,
  defaultOptions: {
    ...config?.defaultOptions,
    queries: { ...DEFAULT_QUERY_OPTIONS, ...config?.defaultOptions?.queries },
  },
});
```

Two levels, and both are load-bearing. A plain `{...DEFAULTS, ...config}` would
let a caller passing only `staleTime` replace the whole `queries` object and
silently lose `gcTime`, `retry`, and `refetchOnWindowFocus` — the failure would
show up much later as unexplained refetching.

Spreading `config` first, then rebuilding `defaultOptions`, means `mutations`,
`queryCache`, and `mutationCache` pass through untouched while `queries` merges
key by key.

## The defaults

| Option                 | Value      | Reasoning                                                                                                                  |
| ---------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------- |
| `staleTime`            | `30_000`   | React Query's default of `0` refetches on every remount; 30s absorbs remount churn without serving meaningfully stale data |
| `gcTime`               | 10 minutes | back-navigation within a session hits a warm cache                                                                         |
| `retry`                | `1`        | covers a transient blip; higher values turn a genuine 500 into a slow 500                                                  |
| `refetchOnWindowFocus` | `false`    | in an admin tool, refetching under the user's cursor when they alt-tab back is disruptive                                  |

These are framework defaults, not policy — a module needing different behaviour
sets it on the individual `useQuery`, which is more legible at the call site than
changing them globally.

## Why it takes `config` at all

`AppWrapper` forwards its `queryConfig` here. Without that path an app wanting a
different `staleTime` would have to skip `AppWrapper` and assemble the provider
tree by hand.

## Editing constraints

- `"use client"` — it holds state and provides context.
- Depends only on `@tanstack/react-query`, a declared peer of this package. Keep
  it that way: the whole point of the peer is that the app supplies one copy, and
  a second `QueryClient` in the tree means a second cache that never sees the
  first's invalidations.
- Changing a default is a behaviour change for every app — update the table in
  both this file and the usage doc.
