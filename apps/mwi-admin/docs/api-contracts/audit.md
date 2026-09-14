# API Contract — Audit

> Synced from: `docs/backend/audit/` · backend version **1.1.0** (2026-07-24) ·
> synced 2026-09-14
> Global conventions: [`_conventions.md`](./_conventions.md) — read that first.
> Re-sync with `/sync-api mwi-admin audit` when the Change History moves past
> 1.1.0.

**Base path:** `/api/v1/audit/` · **3 endpoints, all this app's.** Phase 7.

The central, immutable, cross-app activity history. **Read-only over HTTP** —
populated by other apps through an internal service call.

> ### ⚠ Read this before designing the screen
>
> §9, verbatim: _"An emitting app's central emit is wrapped so a failure is
> logged, not raised — so a successful action may occasionally have **NO** central
> audit event, even though it happened. Do **NOT** use the central audit as proof
> that an action did or did not occur; it is an aggregate, not a guarantee."_
>
> **Say this on the page.** An operator treating a gap as evidence — that a
> colleague did not do something, that a record was never touched — is the
> failure mode this screen has to guard against, and no amount of good table
> design prevents it. Only the sentence does.
>
> Coverage is also **per-app and not provably complete**: nothing verifies that
> every important action is wired to emit.

## Deviations from the global conventions

- **A specific not-found code:** `AUDIT_EVENT_NOT_FOUND` (404) on the detail
  endpoint — not the generic `NOT_FOUND`.
- **`error.details` is always `{}`** except on a malformed list filter.
- Only the list endpoint paginates; the facets endpoint does not.
- **Every event carries a Bikram Sambat twin, and it is never null.**

## Models

```ts
export interface AuditEvent {
  id: string;
  actor_type: AuditActorType;
  /** null for system/ai/unknown actors. */
  actor_id: string | null;
  /** May be empty for system/ai/unknown actors. */
  actor_label: string;
  app_label: string;
  /** An open string — the emitting app owns its vocabulary. */
  action: string;
  /** Open string. Empty when the action is not scoped to one record. */
  entity_type: string;
  /** null when the action is not scoped to one record. */
  entity_id: string | null;
  reason: string;
  /** Effectively unpopulated — only `authenticate` sets it. */
  source: string;
  ip_address: string | null;
  success: boolean;
  /** Best-effort human label, and OFTEN EMPTY. */
  summary: string;
  /** Before/after map. Default {}. */
  changes: AuditChanges;
  /** Open, non-secret bag. Default {}. */
  metadata: Record<string, unknown>;
  created_at: string;
  /** NEVER null on a stored event. */
  created_at_bs: BsDate;
}

/**
 * `from`/`to` are arbitrary JSON — string, number, bool, null, or object.
 * NOT every field of the changed record appears: only the ones the emitting
 * app judged meaningful. So a diff view must present itself as "what changed,
 * as reported", never as a complete record snapshot.
 */
export type AuditChanges = Record<string, { from: unknown; to: unknown }>;

export interface BsDate {
  year: number;
  month: number;
  day: number;
  /** English, e.g. "Shrawan". */
  month_name: string;
  /** Pre-rendered, e.g. "2082 Shrawan 6". */
  display: string;
}

/** The filter-control source. */
export interface AuditFacets {
  /** Read from the data — GROWS as new events are recorded. */
  apps: string[];
  actions: string[];
  entity_types: string[];
  /** The full CLOSED enum, including values not yet observed. */
  actor_types: AuditActorType[];
}
```

> The §4 shorthand for `created_at_bs` prints `month_name` and `display`
> **twice** — `{ year, month, day, month_name, month_name, display, display }`.
> The worked example shows five keys. Treat the duplicate as a doc typo
> (open question 28).

**`AuditEventHistoryEntry`** is also defined in this contract — the narrower
projection other apps' `/history/` endpoints return. **No app ships one yet**,
and no endpoint under `/api/v1/audit/` returns it. Do not build against it.

## Enums

```ts
/** Five values — a CLOSED enum, and the only one in this app. */
export type AuditActorType =
  | "superadmin"
  | "admin"
  /** Historical: the tier was removed 2026-08-18. Render it, never offer it. */
  | "staff"
  | "system"
  /** Carries AI provenance in `metadata` — e.g. model, prompt_version. */
  | "ai";
```

> **`action`, `app_label` and `entity_type` are open strings, not enums.** The
> emitting app owns its own vocabulary — `authenticate` reuses its `AuthEvent`
> event types as `action` values.
>
> **`GET /events/facets/` is the only authoritative source for them. Do not
> hard-code a list** (§5, explicit).

**`entity_type` and `source` look structured** (`app.model`,
`app.module.function`) **but that shape is a convention, not a contract.** In
practice `authenticate` emits dotted (`authenticate.user`) and the commerce apps
may emit bare (`product`, `order`). **Treat the value as opaque; never parse
it.**

## Endpoints — all three

| Endpoint                | Method | Permission key       | Returns                                |
| ----------------------- | ------ | -------------------- | -------------------------------------- |
| `/audit/events/`        | GET    | `audit.event.list`   | paginated `AuditEvent[]`               |
| `/audit/events/<id>/`   | GET    | `audit.event.read`   | `AuditEvent`                           |
| `/audit/events/facets/` | GET    | `audit.event.facets` | `AuditFacets` (one object, not a list) |

### Filters — all optional, all **AND-combined**

| Param                       | Accepts                                                                                                 |
| --------------------------- | ------------------------------------------------------------------------------------------------------- |
| `?app=`                     | exact match on `app_label`                                                                              |
| `?action=`                  | exact                                                                                                   |
| `?actor_type=`              | exact                                                                                                   |
| `?entity_type=`             | exact                                                                                                   |
| `?actor_id=`                | a valid UUID                                                                                            |
| `?entity_id=`               | a valid UUID                                                                                            |
| `?success=`                 | `true`/`1` or `false`/`0` — **a real boolean filter, unlike inventory's**                               |
| `?search=`                  | **≥ 2 characters**, case-insensitive substring, **`summary` only**                                      |
| `?date_from=` / `?date_to=` | `YYYY-MM-DD`, **both bounds inclusive**, each a **calendar day in Nepal Standard Time** — not a UTC day |
| `?fiscal_year=`             | `YYYY/YY`, e.g. `2082/83`. Combinable with the date bounds — both apply                                 |
| `?order=`                   | `desc` (default, newest first) or `asc`                                                                 |

A malformed value — bad UUID, non-boolean `success`, bad `fiscal_year`,
unparseable date, `date_from` later than `date_to`, `search` under 2 characters,
unknown `order` — is a **`VALIDATION_ERROR` (400)** with per-field messages. It
does not 500.

Note `?success=` **does** honour `false`, which makes it the one boolean filter
in the whole backend that can be a tri-state control. Inventory's do not.

### Three things about `?search=`

1. **It covers `summary` only** — not `reason`, not `action`, not the actor.
2. **`summary` "is often empty"** (§4). So label the box **"Search
   summaries"**, and **never use `summary` as the sole row text** — fall back to
   `action` + `entity_type`.
3. **An empty result is not proof of absence.** Events with a blank `summary`
   cannot match, and no endpoint reports how many those are.

### The facets endpoint drives every dropdown

`apps`, `actions` and `entity_types` have **no enum a client could read them
from** — they are populated from here, and they **grow with the data**. A
newly-deployed app's actions appear only after its first event.

**Cheap to call but not free** — it scans the log's distinct values. **Fetch once
per screen load, not per keystroke.** A long `staleTime` on its query key, not
`refetchOnWindowFocus`.

Returns empty lists (and the full `actor_types` enum) on an empty log.

### A record's timeline

Filter the list by **`entity_type` + `entity_id`, with `?order=asc`** for
chronological reading.

> **Do not reverse a page client-side.** §7, explicit: page 1 of a descending
> list is the _newest_ page, so reversing it gives the wrong end of the timeline.
> Ask the server for `asc`.

This is the deep link every record screen should carry.

## Error codes

| Code                      | HTTP | Where                                                          |
| ------------------------- | ---: | -------------------------------------------------------------- |
| `AUDIT_EVENT_NOT_FOUND`   |  404 | detail only                                                    |
| `VALIDATION_ERROR`        |  400 | a malformed list filter — per-field messages                   |
| `AUTHENTICATION_REQUIRED` |  401 | no or invalid token                                            |
| `PERMISSION_DENIED`       |  403 | authenticated but not an administrator — **hide the audit UI** |
| `NOT_FOUND`               |  404 | an out-of-range `?page=`                                       |

## Dates — Gregorian in, both out

**Responses carry both** `created_at` (ISO 8601 UTC) and `created_at_bs`, and the
BS twin is **never null** on a stored event. Render both — UTC is the stored
value and the one an engineer needs; BS is the one the operator thinks in.

> **Date filters are Gregorian on input.** `?date_from=` / `?date_to=` take
> `YYYY-MM-DD` Gregorian dates (interpreted as NPT days) **even though responses
> render BS** (§9). **Do not offer a BS date picker** — it would have to
> round-trip through a conversion this app cannot verify. Use `?fiscal_year=`
> for BS-aligned ranges; that is what it is for.

## Gaps & assumptions

Echoed into `docs/backend/_project/OPEN-QUESTIONS.md`.

1. **Emission is best-effort.** A successful action may have no event. **The
   central audit is an aggregate, not proof.** State it on the page.
2. **Coverage is per-app and not provably complete.** Absence of an event may
   mean the action was never wired, not that nothing happened.
3. **`?search=` covers `summary` only**, and `summary` is often blank.
4. **`source` is effectively unpopulated** — only `authenticate` sets it. §9 is
   explicit: **do not build a UI column on it.**
5. **One entity per event.** An action touching two records is recorded against
   one `entity_id`; any second reference is at the emitting app's discretion
   inside `metadata`, **with no guaranteed key**. So a stock movement driven by
   an order may not be findable from the order's timeline.
6. **No retention policy.** Events are never deleted, so a record's timeline
   grows without bound. **Plan for pagination rather than fetching a full
   history** — which rules out "render the whole timeline" on a record screen.
7. **Date filters are Gregorian on input** though responses render BS.
8. **No write API**, by design.
9. **Permission keys are descriptive, not enforced** — the gate is `is_staff`.
10. **The `staff` tier has no access** in V1; own-scope access is deferred.
11. The `created_at_bs` shorthand in §4 duplicates two keys (doc typo).

## The typed layer

Generated in **Phase 7** (`modules/audit`). Fixtures-first; Phase 10 is the
cutover.

Two things the module owns:

- **The facets query is its own key with a long `staleTime`**, fetched once per
  screen. Every filter control reads from it; none of them fetches.
- **`changes` and `metadata` are `unknown`-valued maps, rendered generically.**
  There is no schema to type against, and inventing one would break the first
  time an app added a key. A before/after diff row and a key/value bag — both
  driven by `Object.entries`, both safe against a nested object in `from`/`to`.
