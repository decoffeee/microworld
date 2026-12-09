# API Contract — global conventions

> Synced from: `docs/backend/_project/core-INTEGRATION.md` · backend version
> **1.31.0** · synced 2026-12-09 (drift from 1.6.0)
> Re-sync with `/sync-api` when that file's Change History moves past 1.31.0.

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
- **Every error is the envelope, everywhere** (1.21.0, 1.23.0). An unrouted
  URL is `NOT_FOUND`, a crash outside a view is `INTERNAL_SERVER_ERROR`, and
  Django's own 403 outside DRF is enveloped too. No HTML error page reaches
  the client.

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
| `MALFORMED_REQUEST`       |  400 | Body could not be parsed (bad JSON). `details` is `{}` (1.23.0)           |
| `NOT_ACCEPTABLE`          |  406 | No format satisfies `Accept` (1.23.0)                                     |
| `UNSUPPORTED_MEDIA_TYPE`  |  415 | Wrong `Content-Type`: send JSON, or `multipart/form-data` for uploads     |
| `BAD_REQUEST`             |  400 | Refused before routing (bad `Host`), >1 file in an upload, body too large |

The four 1.23.0 codes used to arrive as an undocumented `ERROR` code. A
fallback that branched on `ERROR` is now dead.

`AUTHENTICATION_FAILED` is the odd one — it predates the naming convention, and
it is the code that fires when a token parses but its **session row** was
revoked. **Since 1.10.0 it carries `error.details.reason`** (each app lists its
values; staff ones are in `authenticate.md` Gaps 8). **Only `token_not_valid`
(an expired access token) is fixed by a refresh.** Every other reason
(`session_revoked`, `session_expired`, `password_changed`, `account_blocked`,
…) is final, so a refresh attempt simply fails into sign-out. Both 401s still
route through the api-client's refresh-then-sign-out path. That is correct, but
it spends one wasted refresh on a final reason.

> ### ⚠ Two staff codes answer **any** endpoint in **any** module (1.22.0)
>
> `AUTH_PASSWORD_CHANGE_REQUIRED` and `AUTH_MFA_ENROLLMENT_REQUIRED` (403) can
> answer every signed-in staff call while the account owes a password change
> or (superadmin) an authenticator. They are **not repeated in any domain
> digest**. This is the one place a **global** handler is required: route to
> `/force-password-change` or `/mfa-enroll`. Allow-lists and order:
> `authenticate.md` → "The credential gates".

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

## IDs, times, money, media

- **IDs** are UUID strings. Auto-increment keys are never exposed. Some
  resources are addressed by a stable slug or key instead; the owning domain
  says which (`policy_engine` endpoints are keyed by `permission_key`).
- **Times** are ISO 8601, UTC, timezone-aware. Several domains additionally carry
  a **Bikram Sambat twin** — see `lib/bs.ts`.
- **A datetime _sent_ without an offset is read as UTC — except** promotions'
  campaign and coupon windows and content's collection and hero-slide
  `shows_from` / `shows_until`, which are read as **Nepal time (+05:45)**.
  Always send an explicit offset; then it is unambiguous everywhere.
- **`?fiscal_year=`** must be exactly `YYYY/YY` with the second part the
  following year (`2082/83`). Anything else is 400 `VALIDATION_ERROR` with a
  `fiscal_year` detail (1.23.0). The year runs Shrawan 1 to the end of Ashadh,
  Nepal time.
- **Money** is a decimal **serialized as a string**, to avoid float precision
  loss. **Never parse it as a float** for anything but display, and never for
  arithmetic that is sent back. `lib/money.ts` owns this.
- **Media URLs are relative and versioned** (1.7.0). Every image URL in a JSON
  response is a path such as `/api/v1/inventory/brands/<id>/logo/?v=…`. Prefix
  the API **origin** (not `NEXT_PUBLIC_API_URL`, which already ends in
  `/api/v1`) and **keep the query string**. Bytes are cached for a day, and `v`
  changes whenever the record is saved. Product image URLs carry no `v` (each
  upload gets a new id). The media routes let a valid staff session preview
  unpublished images, and treat a session held at a credential gate as
  anonymous.

## Authentication

JWT via SimpleJWT, `Authorization: Bearer <access_token>`.

- Access token: **15 minutes** in production, **24 hours** in development.
- Refresh credential: opaque, server-stored, **rotated on use, with reuse
  detection** (7-day absolute / 12-hour idle). **In staging and production it
  is a host-only `Secure; HttpOnly; SameSite=Lax` cookie on `/api/v1/auth/`;
  in development it is in the response body.** Both paths must work —
  `authStore.setTokens` already treats a missing `refresh` as "the old one
  stays valid".
- **Same-site is a deployment requirement** (1.6.1). Because of
  `SameSite=Lax`, the browser sends the cookie only when this app and the API
  share a registrable domain (`admin.x.com` + `api.x.com`), and the app origin
  must be in the API's CORS allowlist. Requests go out with credentials
  (`withCredentials: true`, already set). Cross-site deployment is unsupported,
  and every refresh would fail with `AUTH_REFRESH_INVALID`.
- **A public endpoint ignores whatever token it is sent** (1.16.0), so
  attaching the token to every call is safe.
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
enumerated set, **23 endpoints as of 1.31.0**: account management
(`/auth/users/*`, 11), the eight structural catalogue deletes, the
notifications test email (`/notifications/admin/test-email/`), and the backup
trigger and history (`/backups/admin/runs/*`, 3). An admin gets
`403 PERMISSION_DENIED` on each, **before any lookup** (1.6.2).

That set is **discoverable, not hardcoded**: `requires_superadmin` in
`registry_export.json` (and `x-requires-superadmin` in `openapi.json`), and
**since 1.6.2 also at runtime** from `GET /policy/endpoints/<permission_key>/`
and `GET /policy/permissions/tree/`. §4 tells an admin portal to _read it
rather than hardcode the list_ — which is what `lib/superadmin.ts` does, from
`config/superadmin.generated.ts`.

> **That generated file is stale.** It lists 8 keys (the inventory deletes)
> against 23 in the current `registry_export.json`. Re-run
> `pnpm --filter mwi-admin generate:superadmin`. Its "the policy API does not
> expose `requires_superadmin`" note (open question 37) is also answered now.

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

Storefront scopes now also include `storefront_media` (600/min/IP, the five
media routes) and `storefront_view` (30/min/IP).

A 429 carries **`Retry-After`** in seconds. Remaining quota is not exposed. The
exceptions are the _non-throttle_ 429s, which carry **no** `Retry-After`:
the customers login lockout and code cap (the storefront's problem), and
**`AUTH_MFA_LOCKED`, the staff second-factor lock, which is this app's**: it
lifts 15 minutes after the fifth wrong code. Branch on the code, not on the
header's presence.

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
| `GET /health/` | none    | Liveness; returns `{ status, version }` (1.15.0). Not limited. |
| `GET /ready/`  | none    | Readiness incl. DB. Safe to poll, excluded from limiting.      |
| `/admin/`      | session | Django's admin UI. **Not an API. Never integrate against it.** |

The last one matters for a reason that shows up in `orders`: `staff_note`
serializes on an order but has **no API write path** — it is set in Django admin.
That is a field to render, not to build an editor for.
