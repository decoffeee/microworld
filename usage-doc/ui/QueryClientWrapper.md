# QueryClientWrapper

```tsx
import { QueryClientWrapper } from "@peppermint/ui";
```

Creates a `QueryClient` with the repo's framework defaults and provides it to the
tree.

Most apps never render this directly — [`AppWrapper`](AppWrapper.md) mounts it
when `withQuery` is `true`, which is the default. Reach for it on its own only
when you need a `QueryClientProvider` without Mantine: a test harness, a
Storybook decorator, an isolated subtree with its own cache.

## Usage

```tsx
<QueryClientWrapper>
  <App />
</QueryClientWrapper>
```

With overrides:

```tsx
<QueryClientWrapper
  config={{ defaultOptions: { queries: { staleTime: 60_000 } } }}
>
  <App />
</QueryClientWrapper>
```

## Props

| Prop       | Type                | Notes                          |
| ---------- | ------------------- | ------------------------------ |
| `children` | `ReactNode`         |                                |
| `config`   | `QueryClientConfig` | merged over the defaults below |

## Defaults

| Option                 | Value      | Why                                                                                                |
| ---------------------- | ---------- | -------------------------------------------------------------------------------------------------- |
| `staleTime`            | `30_000`   | a 0ms staleTime refetches on every remount — 30s absorbs that without serving genuinely stale data |
| `gcTime`               | 10 minutes | keeps an unmounted query's cache long enough for back-navigation to feel instant                   |
| `retry`                | `1`        | one retry covers a blip; more turns a real 500 into a slow one                                     |
| `refetchOnWindowFocus` | `false`    | tab-focus refetching surprises users mid-task in an admin tool                                     |

## How `config` merges

`defaultOptions.queries` merges **key by key**, so overriding one option keeps
the rest:

```tsx
config={{ defaultOptions: { queries: { staleTime: 60_000 } } }}
// result: staleTime 60_000 + gcTime, retry, refetchOnWindowFocus unchanged
```

That is the reason for the explicit merge rather than passing `config` straight
through — a plain spread would replace the whole `queries` object and silently
drop three defaults.

Everything else on `config` (`mutations`, `queryCache`, `mutationCache`) passes
through untouched.

## The client is created once

It is built inside a `useState` initialiser, so it survives re-renders and
`StrictMode`'s double-invoke. Constructing it inline —

```tsx
<QueryClientProvider client={new QueryClient()}> // ❌
```

— makes a new client on every render, which throws the cache away each time and
leaves every query permanently loading.

One provider per app. A second nested one creates a second cache, and an
invalidation in one is invisible to the other.
