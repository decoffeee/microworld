# configureApiClient — Implementation

Consumer docs: [`usage-doc/api-client/configureApiClient.md`](../../../usage-doc/api-client/configureApiClient.md).

## Files

```
src/client.ts   the factory and both interceptors
src/errors.ts   isApiError, getApiErrorStatus, getApiErrorMessage
src/types.ts    ApiClientConfig, ApiEnvelope, ApiMeta, ApiResponse, AuthTokens
```

## Structure

`configureApiClient` is a closure factory. Per-instance state — the in-flight
refresh promise — lives in the closure rather than at module scope, so two
clients (a second API, a test fixture) never share a refresh.

Everything is wired in one function: `axios.create`, a request interceptor, and a
response interceptor with both handlers.

## Request interceptor

Reads `getAccessToken()` **per request**. Deliberate: capturing the token at
construction would mean sign-in requires rebuilding the client, and every module
holding the old instance would keep sending a stale header.

Uses `request.headers.set(...)` — Axios 1.x `AxiosHeaders`, not object assignment,
which does not normalise header casing.

## Response interceptor — envelope unwrap

`isEnvelope` checks for `success` (boolean) and `data` (present). Both, not
either: a payload that happens to have a `data` field is not an envelope.

On a match, `response.data` is replaced with the inner payload and `meta` is
attached with `Object.assign`.

**Why `Object.assign` and not a typed field.** `meta` is not part of
`AxiosResponse`. The obvious fix — declaration-merging `AxiosResponse` in a
`declare module "axios"` block — fails because merged interfaces must declare
identical type parameters, and Axios's default is `any`, which the repo's
`no-explicit-any` rule forbids. Augmenting also leaks the field into every
`AxiosResponse` in every consumer, including ones with no envelope.

So the field is attached at runtime and read through an explicit
`ApiResponse<T>` cast. `createResourceApi` does that cast in one place, so the
awkwardness is contained to a single line rather than spread across modules.

## Response interceptor — 401 refresh

```
401 → refreshEndpoint set? → not already retried? → refresh (single-flight) → replay once
```

Three details carry the weight:

**Single flight.** `refreshInFlight ??= refreshAccessToken().finally(() => { refreshInFlight = null })`.
Concurrent 401s all read the same promise; the `finally` clears the slot so the
_next_ 401 after this settles starts a fresh refresh. Awaiters already hold the
promise reference, so clearing it does not affect them.

**Retry marking.** `request._peppermintRetried = true` is set on the Axios config
before the replay. A replay that still 401s therefore fails the `canRetry` check
and rejects — without it, a backend returning 401 for an authorisation failure
(rather than an authentication one) would loop until the timeout.

The flag is prefixed to avoid colliding with anything else stuffed into the
config, and typed through a local `RetriableConfig` intersection rather than
`any`.

**Bare axios for the refresh call.** `axios.post`, not `client.post`. Routing the
refresh through the configured instance would re-enter this same handler if the
refresh endpoint returned 401 — infinite recursion. It reconstructs `baseURL`,
`withCredentials`, and `timeout` manually as the cost of that isolation.

The refresh response is accepted enveloped or bare, since auth endpoints
frequently sit outside the main API's response conventions.

**The refresh body.** `{ refresh }` when `getRefreshToken()` returns a token.
With none held, the default throws ("No refresh token available.") and the
failure path below runs. `cookieRefresh: true` instead posts an empty body, for
backends that keep the refresh credential in an `HttpOnly` cookie and never
return it to the app (Microworld in staging and production) — the browser sends
the cookie, so it needs `withCredentials`.

## Failure path

Any throw inside the refresh block fires `onAuthFailure()` and rejects with the
refresh error, not the original 401 — the refresh failure is the actionable one.

`onAuthFailure` is where an app clears its session. The package deliberately owns
no session state: it reads tokens through callbacks and reports outcomes through
callbacks, so it works with Zustand, cookies, or anything else.

## getApiErrorMessage

A resolution ladder over shapes seen in the wild: string body → `detail` →
`message` → `error` → first DRF-style field-error array → `error.message` →
fallback.

It is a _default_, not policy. An app with different conventions registers its
own resolver via `configureAppMutations({ getErrorMessage })` in
`@peppermint/admin`. Do not extend this ladder for one app's backend.

## Constraints when editing

- No React. This package is plain modules; hooks belong in `@peppermint/admin`.
- No internal package imports. Axios is the only runtime dependency.
- Adding a config option means updating `types.ts`, this file, and the usage doc
  in the same commit.
