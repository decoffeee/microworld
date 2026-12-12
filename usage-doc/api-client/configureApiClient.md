# configureApiClient

```ts
import { configureApiClient } from "@peppermint/api-client";
```

Creates the app's single Axios instance. Call it **once**, in
`apps/<app>/lib/api.ts`, and export the result.

## Setup

```ts
// apps/<app>/lib/api.ts
import { configureApiClient } from "@peppermint/api-client";
import { useAuthStore } from "@/stores/auth";

export const api = configureApiClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL!,
  refreshEndpoint: "/auth/refresh",
  getAccessToken: () => useAuthStore.getState().access,
  getRefreshToken: () => useAuthStore.getState().refresh,
  onTokensRefreshed: (tokens) => useAuthStore.getState().setTokens(tokens),
  onAuthFailure: () => useAuthStore.getState().signOut(),
});
```

Everywhere else:

```ts
import { api } from "@/lib/api";
```

## Config

| Option              | Type                           | Default           | Notes                                                                             |
| ------------------- | ------------------------------ | ----------------- | --------------------------------------------------------------------------------- |
| `baseURL`           | `string`                       | — (required)      | absolute API root                                                                 |
| `refreshEndpoint`   | `string`                       | —                 | relative to `baseURL`; omit to disable the refresh flow                           |
| `getAccessToken`    | `() => string \| null`         | —                 | read per request, not captured once                                               |
| `getRefreshToken`   | `() => string \| null`         | —                 | required when `refreshEndpoint` is set                                            |
| `cookieRefresh`     | `boolean`                      | `false`           | no token held → refresh with an empty body; the HttpOnly cookie is the credential |
| `onTokensRefreshed` | `(tokens: AuthTokens) => void` | —                 | persist the new tokens here                                                       |
| `onAuthFailure`     | `() => void`                   | —                 | clear session and redirect to sign-in                                             |
| `authScheme`        | `string`                       | `"Bearer"`        |                                                                                   |
| `authHeader`        | `string`                       | `"Authorization"` |                                                                                   |
| `withCredentials`   | `boolean`                      | `false`           | send cookies cross-origin                                                         |
| `timeout`           | `number`                       | `30_000`          | milliseconds                                                                      |
| `headers`           | `Record<string, string>`       | —                 | merged into every request                                                         |
| `unwrapEnvelope`    | `boolean`                      | `true`            | `false` returns raw `{ success, data, meta }`                                     |

Returns an `AxiosInstance` (aliased `ApiClient`).

## Envelope unwrapping

The backend sends `{ success, data, meta }`. With `unwrapEnvelope: true`
(default):

```ts
// wire:    { success: true, data: [{ id: 1 }], meta: { count: 120 } }
const res = (await api.get<Grant[]>("/grants/")) as ApiResponse<Grant[]>;
res.data; // [{ id: 1 }]
res.meta?.count; // 120
```

`meta` is attached to the response object. Cast to `ApiResponse<T>` to read it —
`AxiosResponse` has no such field. In practice `createResourceApi` does this for
you and hands back `{ rows, total }`.

A response that is not an envelope passes through untouched, so a third-party
endpoint behind the same base URL still works.

## Token refresh

On a 401, if `refreshEndpoint` is configured:

1. One refresh call is made — concurrent 401s share it, they do not each fire one.
2. Each original request is replayed once with the new token.
3. A replay that still 401s fails rather than looping.

If refresh is impossible — no refresh token, or the refresh call itself fails —
`onAuthFailure()` fires and the error propagates to the caller. Nothing is
swallowed.

**Cookie-held refresh credentials.** Some backends keep the refresh token in an
`HttpOnly` cookie and never return it in a body (Microworld in staging and
production), so `getRefreshToken()` is `null` for the whole session. Set
`cookieRefresh: true` (with `withCredentials: true`) and a refresh with no token
held posts an empty body; the browser sends the cookie. Without it, the first
expired access token ends the session.

Note that the refresh request bypasses this instance's interceptors deliberately.
Sending it through the configured client would re-enter the same 401 handler if
the refresh endpoint returned 401.

## Error helpers

```ts
import {
  isApiError,
  getApiErrorStatus,
  getApiErrorMessage,
} from "@peppermint/api-client";

try {
  await api.post("/grants/", values);
} catch (error) {
  if (getApiErrorStatus(error) === 409) {
    /* handle conflict */
  }
  notifications.show({ color: "red", message: getApiErrorMessage(error) });
}
```

In practice you rarely write that `try/catch` — `useAppMutation` from
`@peppermint/admin` does it, including the notification.

`getApiErrorMessage(error, fallback?)` resolves, in order: string body → `detail`
→ `message` → `error` → the first DRF-style field error → Axios's message →
`fallback`.

## Rules

- **One instance per app.** Never call this factory in a component.
- **Never import `@peppermint/api-client` in a component** — import
  `@/lib/api` instead. The direct import bypasses the base URL, auth, and
  refresh flow.
- **Never call `api.*` in an event handler.** Server state goes through React
  Query: `useQuery` to read, `useMutation` (via `useAppMutation`) to write.
