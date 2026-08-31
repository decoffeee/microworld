# @peppermint/api-client

The HTTP client factory. An app calls `configureApiClient` **once**, in
`src/lib/api.ts`, and exports the returned Axios instance. Everything else
imports that instance.

**Status:** base — complete for its current surface.

Full API reference: [`usage-doc/api-client/configureApiClient.md`](../../usage-doc/api-client/configureApiClient.md).

## The one-instance rule

```ts
// apps/<app>/src/lib/api.ts
import { configureApiClient } from "@peppermint/api-client";

export const api = configureApiClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL!,
  refreshEndpoint: "/auth/refresh",
  getAccessToken: () => useAuthStore.getState().access,
  getRefreshToken: () => useAuthStore.getState().refresh,
  onTokensRefreshed: (tokens) => useAuthStore.getState().setTokens(tokens),
  onAuthFailure: () => useAuthStore.getState().signOut(),
});
```

```ts
// everywhere else
import { api } from "@/lib/api";
```

Importing `@peppermint/api-client` directly in a component bypasses the base URL,
the auth headers, and the refresh flow — all of which live in that one call. It
is listed as an anti-pattern in CLAUDE.md for that reason.

## What the client does for you

**Auth header injection.** `getAccessToken()` is called per request, not captured
at construction, so a token that changes mid-session is picked up without
rebuilding the client.

**Envelope unwrap.** The backend returns `{ success, data, meta }`. The response
interceptor replaces `response.data` with the inner payload and attaches `meta`
to the response object. Callers get the payload; `createResourceApi` reads
`meta.count` for pagination totals.

```ts
// wire:     { success: true, data: [...], meta: { count: 120 } }
// you get:  response.data === [...]   response.meta === { count: 120 }
```

Set `unwrapEnvelope: false` to receive the raw envelope.

**Single-flight 401 refresh.** Ten concurrent requests that all 401 produce
exactly one call to the refresh endpoint; each original request is then replayed
once with the new token. A request carries a private `_peppermintRetried` flag so
a still-401 replay fails rather than looping.

The refresh call goes through a bare `axios.post`, not the configured instance —
routing it through the instance would recurse into this same interceptor if the
refresh endpoint itself returned 401.

When refresh is impossible — no refresh token, or the refresh call fails —
`onAuthFailure` fires and the original error propagates. Nothing is swallowed.

## Error helpers

```ts
import {
  isApiError,
  getApiErrorStatus,
  getApiErrorMessage,
} from "@peppermint/api-client";
```

`getApiErrorMessage` resolves a human-readable message in this order: a string
body → `detail` → `message` → `error` → the first DRF-style field error →
Axios's own message → a fallback.

That order is a default, not a policy. An app that wants different wording
registers its own resolver once via `configureAppMutations({ getErrorMessage })`
in `@peppermint/admin` rather than editing this package.

## Layout

```
packages/api-client/src/
├── index.ts      public barrel
├── client.ts     configureApiClient + the interceptors
├── errors.ts     isApiError, getApiErrorStatus, getApiErrorMessage
└── types.ts      ApiClientConfig, ApiEnvelope, ApiMeta, ApiResponse, AuthTokens
```

## Constraints

- Imports nothing internal. Axios is its only runtime dependency.
- No React. It is a plain module — hooks belong in `@peppermint/admin`.
- All server state goes through React Query. This package provides the transport;
  it does not cache, and calling it directly from an event handler is an
  anti-pattern.
