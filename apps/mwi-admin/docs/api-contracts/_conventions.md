# API Contract — global conventions

> Synced from: `docs/backend/_project/core-INTEGRATION.md` · backend version
> **1.6.0** · synced 2026-09-14
> Re-sync with `/sync-api` when that file's Change History moves past 1.6.0.

Every domain digest in this folder assumes what is on this page and states only
its own deviations. Read this one first; it is short on purpose.

## Base path

Everything is under **`/api/v1/`**, and that prefix belongs to
`NEXT_PUBLIC_API_URL` — not to any call. A module writes `/auth/login/`, not
`/api/v1/auth/login/`.

Breaking changes ship under a new prefix (`/api/v2/`); additive changes do not. A
deprecated endpoint returns a `Deprecation: <date>` **response header** before it
is removed — nothing in the app reads that header today, and it is the cheapest
early warning the backend offers.

## Envelopes

`@peppermint/api-client` unwraps the success envelope (`unwrapEnvelope: true`), so
`api.get()` resolves to what is under `data`. The shapes are:

```json
{ "success": true, "message": "…", "data": {…}, "meta": {} }
{ "success": false, "error": { "code": "…", "message": "…", "details": {} }, "meta": {} }
```

- The resource is **always** under `data`, never at the top level.
- `message` may be an empty string, and **is never contractual**. Branch on
  `error.code`. Never render `error.message` as the whole of a user-facing
  sentence when a code is available to write a better one from.
- `meta` is always present, `{}` when there is nothing to report.

## `error.details` is an open map

**Never type it `Record<string, string[]>`.** `core-INTEGRATION.md` §3 is explicit:
field-name-to-messages is the common case, not a guarantee — an app may put a
richer value under a key when a list of strings could not carry what the client
needs to act on.

```ts
// lib/types.ts
export type ApiErrorDetails = Record<string, unknown>;
```

Narrow it **per error code**, at the call site that knows what that code means.

## Error codes

`APP_RESOURCE_REASON`, upper snake case, and **stable** — part of the contract.

| Code                      | HTTP | Means                                                                     |
| ------------------------- | ---: | ------------------------------------------------------------------------- |
| `AUTHENTICATION_REQUIRED` |  401 | No credentials, or malformed ones                                         |
| `AUTHENTICATION_FAILED`   |  401 | Credentials presented and rejected — expired, revoked, or a stale session |
| `PERMISSION_DENIED`       |  403 | Authenticated, not allowed                                                |
| `NOT_FOUND`               |  404 |                                                                           |
| `VALIDATION_ERROR`        |  400 | Field-level errors in `details`                                           |
| `METHOD_NOT_ALLOWED`      |  405 |                                                                           |
| `RATE_LIMIT_EXCEEDED`     |  429 | Carries `Retry-After` in seconds                                          |
| `INTERNAL_SERVER_ERROR`   |  500 |                                                                           |

`AUTHENTICATION_FAILED` is the odd one — it predates the naming convention, and
it is the code that fires when a token parses but its **session row** was
revoked. Both 401s route through the api-client's refresh-then-sign-out path.

> ### ⚠ **An app may replace a global code with its own.**
>
> `core-INTEGRATION.md` §3, verbatim: _"do not write a single global handler and
> assume it fires."_ So `configureAppMutations({ getErrorMessage })` in
> `lib/api.ts` registers only the fallback, and each domain resolves its own
> codes. A domain digest's **Error codes** section is the list for that domain.

## Pagination

Page-number based. `?page=`, `?page_size=` — **default 20, max 100**.

Three behaviours that are easy to get wrong, and two of them are stated as
project-wide guarantees of the shared paginator:

1. **`data` is the bare array.** It is _not_ nested under `results`, and page
   metadata never sits alongside the rows.
2. **`page_size` above the maximum is clamped, not rejected.** `?page_size=500`
   returns 100 rows and a **200**, never a 400. Do not guard against it
   client-side, and **do not infer from a 200 that you got the page size you
   asked for — read `meta.page_size`.**
3. `next` / `previous` are **absolute URLs including scheme and host**, or
   `null`. They are not usable as-is against the configured base URL; page by
   number.

```json
"meta": { "count": 1, "page": 1, "page_size": 20, "next": null, "previous": null }
```

`createResourceApi` remaps `meta.count → total` at the API layer, so no component
depends on the raw envelope.

**Not every list paginates.** An unpaginated list returns the same bare array in
`data` with `meta: {}`. Each domain's §3 says which — the six taxonomy resources
are the notable unpaginated set.

## IDs, times, money

- **IDs** are UUID strings. Auto-increment keys are never exposed. Some
  resources are addressed by a stable slug or key instead; the owning domain
  says which (`policy_engine` endpoints are keyed by `permission_key`).
- **Times** are ISO 8601, UTC, timezone-aware. Several domains additionally carry
  a **Bikram Sambat twin** — see `lib/bs.ts`.
- **Money** is a decimal **serialized as a string**, to avoid float precision
  loss. **Never parse it as a float** for anything but display, and never for
  arithmetic that is sent back. `lib/money.ts` owns this.

## Authentication

JWT via SimpleJWT, `Authorization: Bearer <access_token>`.

- Access token: **15 minutes** in production, **24 hours** in development.
- Refresh credential: opaque, server-stored, **rotated on use, with reuse
  detection** (7-day absolute / 12-hour idle). **In production it is a
  `Secure; HttpOnly; SameSite` cookie; in development it is in the response
  body.** Both paths must work — `authStore.setTokens` already treats a missing
  `refresh` as "the old one stays valid".
- **Access tokens are session-bound.** The server re-validates the underlying
  session row on _every_ request, so blocking, logout and a password change
  revoke access immediately regardless of token lifetime. Nothing in this app
  decodes a token to decide liveness or schedules a refresh off `exp` — **the
  only authority is a 401.**

### Two token issuers, not interchangeable

- **Staff** — `authenticate`, `POST /auth/login/`. **This app.**
- **Customers** — `customers`, `POST /customers/login/`. `apps/mwi-web`.

Claims are disjoint and each surface rejects the other's tokens with
`AUTHENTICATION_FAILED`.

### Authority

Two tiers: `superadmin` and `admin`. **A higher tier does not inherit a lower
one** — `core-INTEGRATION.md` §10 says so explicitly. Superadmin-only is a short
enumerated set: account management (`/auth/users/*`) and the eight structural
catalogue deletes.

That set is **discoverable, not hardcoded**: `requires_superadmin` in
`registry_export.json` (and `x-requires-superadmin` in `openapi.json`). §4 tells
an admin portal to _read it rather than hardcode the list_ — which is what
`lib/superadmin.ts` does.

> **Authorization is not enforced by permission key yet.** Every endpoint carries
> one and no view consults one. The real gate is `is_authenticated + is_staff`,
> which every account has. So today every admin can do everything except the
> eight deletes and account management — including taxonomy writes that the
> concept drafts describe as Admin-only. This is open question 1 in
> `_project/OPEN-QUESTIONS.md`, and it is the reason the UI hides by authority
> rather than trusting the API to refuse.

## Rate limiting

100/hour anonymous, 1000/hour authenticated. **An endpoint declaring its own
throttle scope replaces these entirely rather than stacking** — the storefront
scopes (`storefront_read` 120/min/IP, `storefront_search` 60/min/IP) govern the
media routes this app renders.

A 429 carries **`Retry-After`** in seconds. Remaining quota is not exposed. The
one exception is a _non-throttle_ 429 — the customers login lockout — which
carries no `Retry-After`; that one is the storefront's problem, not this app's.

## What is guaranteed, and what is not

**Guaranteed.** The endpoint _inventory_ is provably complete: CI rejects a
routed `/api/v1/` endpoint missing from the registry, and rejects a registered
endpoint missing from its app's `INTEGRATION.md`. That is what makes
`_project/COVERAGE.md` a real instrument rather than a wish.

**Not guaranteed.** Prose field descriptions inside a documented endpoint are
**not** mechanically verified against the serializer. If a payload field seems
wrong, **the code is authoritative and the doc is a bug** — report it; do not
build a workaround around a doc you suspect is wrong.

## The rule that matters most

**Never type a payload from `openapi.json`.** It is authoritative for paths,
methods, permission keys and risk — and its request/response _body_ schemas are
generic: every operation returns the envelope with an opaque `data`. Field-level
shapes come from each app's `INTEGRATION.md` §4 `Models`, always
(`core-INTEGRATION.md` §8, "Limitation").

## Routes outside `/api/v1/`

Three, deliberately outside the registry-completeness guarantee, with no
permission key and no client contract:

| Route          | Auth    | Use                                                            |
| -------------- | ------- | -------------------------------------------------------------- |
| `GET /health/` | none    | Liveness. Safe to poll, excluded from rate limiting.           |
| `GET /ready/`  | none    | Readiness incl. DB. Safe to poll, excluded from limiting.      |
| `/admin/`      | session | Django's admin UI. **Not an API. Never integrate against it.** |

The last one matters for a reason that shows up in `orders`: `staff_note`
serializes on an order but has **no API write path** — it is set in Django admin.
That is a field to render, not to build an editor for.
