# Watches — API contract (frontend proposal)

> **Status: proposal.** No backend docs exist for this domain (`docs/backend/`
> has no `watches/`). This file records the shape the frontend was built against
> so the backend can meet it or the frontend can be reconciled to what arrives.
> When backend docs land, run `/sync-api mojito-app watches`; the digest it
> produces replaces this file.

A **watch** is the object the collector runs on: a standing subject, or an event
with a window. Everything else in the product is downstream of one — the brief is
about a watch, a story is grouped under a watch, a signal fires on a watch.

## Endpoints

All inside the platform's `{ success, data, meta }` envelope, which `lib/api.ts`
already unwraps. Authentication is the app's bearer token; `401` is handled by
`lib/api.ts`.

| Method  | Path                       | Body               | Returns            |
| ------- | -------------------------- | ------------------ | ------------------ |
| `GET`   | `/watches/`                | —                  | `Watch[]` + `meta` |
| `GET`   | `/watches/{id}/`           | —                  | `WatchDetail`      |
| `POST`  | `/watches/`                | `WatchFormValues`  | `WatchDetail`      |
| `PATCH` | `/watches/{id}/`           | `WatchFormValues`  | `WatchDetail`      |
| `POST`  | `/watches/{id}/pause/`     | —                  | `WatchDetail`      |
| `POST`  | `/watches/{id}/resume/`    | —                  | `WatchDetail`      |
| `POST`  | `/watches/{id}/archive/`   | `{ reason }`       | `WatchDetail`      |
| `POST`  | `/watches/{id}/restore/`   | —                  | `WatchDetail`      |
| `POST`  | `/watches/{id}/duplicate/` | —                  | `WatchDetail`      |
| `POST`  | `/watches/preview/`        | `{ query, scope }` | `QueryPreview`     |
| `GET`   | `/entities/?q=`            | —                  | `EntityRef[]`      |

**There is no `DELETE`.** Archive is the end of a watch's life and it is
reversible. A watch is what every story and signal under it points at; removing
one orphans the record of why those exist.

### List parameters

| Param       | Values                                                                 | Notes                                          |
| ----------- | ---------------------------------------------------------------------- | ---------------------------------------------- |
| `page`      | integer, 1-based                                                       |                                                |
| `page_size` | integer                                                                | the UI defaults to 20                          |
| `search`    | string                                                                 | matches the name **and the query's own terms** |
| `ordering`  | `status,name` · `name` · `items7d` · `lastCollectedAt`, `-` to descend | default `status,name` — active first           |
| `status`    | `active` · `paused` · `archived`                                       | one value, never repeated                      |
| `kind`      | `subject` · `event`                                                    | one value                                      |

`meta.count` carries the unfiltered-by-page total. `createResourceApi` remaps it
to `total`.

### `/entities/?q=`

At most ten matches, name-substring. It lives under Watches only until the
Entities module exists; the watch form's picker is its one caller today.

## Shape

The TypeScript owner is `modules/core/watches/watches.types.ts`. Summary:

| Field       | Type                  | Notes                                                                              |
| ----------- | --------------------- | ---------------------------------------------------------------------------------- |
| `id`        | `string`              |                                                                                    |
| `name`      | `string`              | 2–80 characters                                                                    |
| `kind`      | `subject` · `event`   |                                                                                    |
| `status`    | `WatchStatus`         | `active` · `paused` · `archived`                                                   |
| `window`    | `WatchWindow \| null` | ISO dates; `null` for a subject, `to: null` while the event is open                |
| `entities`  | `EntityRef[]`         | resolved things, not strings the query happened to match                           |
| `usage`     | `WatchUsage`          | `{ brief, stories, signals }` — **server-computed**                                |
| `health`    | `WatchHealth`         | `lastCollectedAt \| null`, `items7d`, `independent7d`, sources expected/delivering |
| `updatedAt` | ISO timestamp         | with `updatedBy`                                                                   |

`WatchDetail` adds `query`, `scope`, `createdAt`, `createdBy` and `history`
(`WatchChange[]`, newest first).

## Rules the frontend relies on

- **Numbers are numbers.** Formatting (`2,840`, `4h ago`, `9 / 11`) is the
  frontend's. Nothing arrives pre-formatted.
- **`null` means "not yet".** `lastCollectedAt: null` is a watch that has never
  collected — a different fact from one that collected nothing — and renders as
  "never", not as a date or a zero.
- **`usage` is computed by the server.** The frontend never counts dependents: it
  holds one page of one list and would under-report, which on an impact warning
  is worse than saying nothing.
- **`history` is appended by the server.** The frontend never writes a change
  row; it does not know what the server considers a change.
- **One filter, one value.** `status` and `kind` each take a single value. A
  multi-status view is several requests merged on the client, never
  `?status=a&status=b`.
- **Restore lands on `paused`.** Collecting again is a second, separate decision.
- **Duplicate returns the copy paused**, named "Copy of …". A duplicate that
  started collecting would double-count its subject against the original.
- **Archive requires a reason** and keeps it. "Why did this stop updating in
  September" is a question asked in November.
- **`/watches/preview/` runs against an unsaved draft.** That is the point: it is
  the check before saving, and it takes the query _and_ the scope because either
  can be what is wrong.
- **404 on `/watches/{id}/` is a real answer** and renders as the not-found
  state, not as an error.

## Mock data

`modules/core/watches/watches.fixtures.ts` — deterministic, five watches sharing
their ids with `modules/core/_shared/fixture-world.ts` so the Brief's subject and
the Stories list resolve. Delete both when the endpoints exist.
