# API Contract — Backups

> Synced from: `docs/backend/backups/` · backend version **1.0.0** (2026-12-09) ·
> synced 2026-12-09
> Global conventions: [`_conventions.md`](./_conventions.md) — read that first.
> Re-sync with `/sync-api mwi-admin backups` when the Change History moves past
> 1.0.0.

**Base path:** `/api/v1/backups/` · **3 endpoints, all this app's, all
superadmin-only.** The superadmin presses "Back up now". The API **queues** a
run and answers 202. A server job, started every minute by the host's timer,
picks it up, runs `pg_dump` of the whole database, and records the outcome with
the file's name, size and SHA-256.

> ### Trigger only: the dump never leaves the server over HTTP
>
> No endpoint downloads, locates or restores a backup. This is deliberate
> (`SECURITY.md` §1): one leaked superadmin token must not be able to pull the
> whole database. Copying a dump off the host and restoring one are operator
> tasks over SSH. **Do not render a download, path or restore control.** A
> separate nightly backup of the database and media runs on the host and is not
> visible here. Say both on the screen.

## Deviations from the global conventions

- **Superadmin only, checked before any lookup.** An admin gets `403
PERMISSION_DENIED` (`"Superadmin access required."`, `details: {}`) on every
  endpoint, even for an unknown run id, never a 404. **Hide the Backups screen
  and nav row from an admin session.**
- **`POST` answers 202, not 201**, with `message: "Backup queued."`. It takes **no
  body**: anything sent is ignored unread. There is no `Location` header; the id
  is in `data`.
- **`BACKUPS_RUN_IN_PROGRESS` details are `{ run: [<open run id>] }`**, a
  one-element array.
- **No Bikram Sambat twins.** This is an operational log, so render
  `requested_at` / `finished_at` with `formatGregorianDateTime`, not
  `formatBsWithGregorian`.
- **Pagination edge behaviour:** a page past the end, **or a non-numeric
  `page`**, is `NOT_FOUND` (404). A `page_size` ≤ 0 falls back to 20. An empty
  history's first page is 200 `[]`. Use `isPageOutOfRange` (`lib/pagination.ts`).
- **A malformed run id is `NOT_FOUND`**, not `VALIDATION_ERROR`.
- **No list params beyond `page` / `page_size`.** There is no filter, search or
  ordering. The order is fixed: newest requested first.
- **The audit event is written in the same transaction.** Unlike the
  best-effort emit `audit.md` warns about, an audit failure here fails the
  request.
- **The credential gates apply.** `AUTH_PASSWORD_CHANGE_REQUIRED` and
  `AUTH_MFA_ENROLLMENT_REQUIRED` (403) fire as on every staff endpoint. A
  superadmin without a confirmed authenticator always meets the MFA gate first.

## Models

```ts
export type BackupRunStatus = "queued" | "running" | "succeeded" | "failed";

/** `""` unless `status === "failed"`. Branch on this, never on `error`. */
export type BackupFailureCode =
  | ""
  | "not_postgres"
  | "pg_dump_missing"
  | "timed_out"
  | "directory_unwritable"
  | "dump_failed"
  | "interrupted"
  | "never_started";

export interface BackupRunRequester {
  id: string;
  username: string;
}

/** Entirely server-owned. There is no write payload: POST takes no body. */
export interface BackupRun {
  id: string;
  status: BackupRunStatus;
  /** null only when the requesting account was later deleted. */
  requested_by: BackupRunRequester | null;
  /** UTC. */
  requested_at: string;
  /** Set when the job claims it. null while queued, and on `never_started`. */
  started_at: string | null;
  /** Set when it succeeds or fails. */
  finished_at: string | null;
  /**
   * Whole seconds, `finished_at − started_at`. null until it ends, and on
   * `never_started`. An `interrupted` run reads about 5400 (90 min).
   */
  duration_seconds: number | null;
  /** `db-<YYYYMMDDTHHMMSSZ>-<id8>.dump` on success, else `""`. A name, never a path. */
  file_name: string;
  /** Bytes, on success. Else null. */
  size_bytes: number | null;
  /** 64 lower-case hex on success. Else `""`. */
  sha256: string;
  /**
   * True only while a SUCCEEDED run's file is still on the server. Also false
   * on queued/running/failed. Do not use it alone for "removed".
   */
  is_file_kept: boolean;
  /** Set when retention deleted the file. Use THIS for "removed from the server". */
  file_deleted_at: string | null;
  error_code: BackupFailureCode;
  /** The fixed display sentence for `error_code`, or `""`. */
  error: string;
}
```

## Endpoints

| Endpoint                    | Method | Permission key              | Risk   | Returns                                  |
| --------------------------- | ------ | --------------------------- | ------ | ---------------------------------------- |
| `/backups/admin/runs/`      | GET    | `backups.backup_run.list`   | medium | paginated `BackupRun[]`, newest first    |
| `/backups/admin/runs/`      | POST   | `backups.backup_run.create` | high   | **202** `BackupRun` (`status: "queued"`) |
| `/backups/admin/runs/<id>/` | GET    | `backups.backup_run.read`   | low    | `BackupRun`                              |

All three have `requires_superadmin: true` in `registry_export.json`. `create`
and `read` declare a `requires` dependency on `list`.

> **`config/superadmin.generated.ts` is stale.** It was generated from a
> 130-endpoint export and lists only the 8 inventory deletes. The committed
> export now has 254 endpoints, and its 23 superadmin keys include these three.
> Until `pnpm --filter mwi-admin generate:superadmin` is re-run,
> `useCanUse("backups.backup_run.list")` returns **true for an admin** (unknown
> key → not gated). Regenerate before building the screen. For the route and nav
> gate, `useIsSuperadmin()` is the tier check, as `/accounts` uses.

## Run state machine

```
queued ──(job claims it, ≤ ~1 min)──▶ running ──▶ succeeded
   │                                     │
   │                                     ├──▶ failed  (timed_out @ 60 min pg_dump, dump_failed,
   │                                     │            pg_dump_missing, not_postgres, directory_unwritable)
   │                                     └──▶ failed  (interrupted: still running 90 min after start)
   └──(not claimed within 30 min)──▶ failed (never_started, started_at null)
```

- **Terminal states never move back.** Rows are never deleted or edited.
- **Open** = `queued` or `running`. **At most one run is open**, enforced by a
  database unique index, and it is always the **newest row** of the history.
- **Stale runs are failed lazily**, by the next `POST` or the next job tick. A
  run can therefore sit at `queued` for more than 30 minutes until something
  touches it. The button is never blocked for good.
- `never_started` is the only failure with `started_at: null`.

### Retention: what changes on other rows

After each **success**, the job keeps the newest **14 successful** dumps and
deletes older files. Those runs get `file_deleted_at` and `is_file_kept: false`.
**A success therefore mutates older rows**: invalidate the whole history query
when a polled run reaches `succeeded`, not just that row. A file an operator
deletes by hand is **not** noticed (it stays "kept"). The count is server
configuration.

## Polling

The run's status changes asynchronously, with no event or notification.
**Polling is required.**

- **What:** `GET /backups/admin/runs/<id>/` every **10 seconds** while `status`
  is `queued` or `running`. Stop on `succeeded` / `failed`. Use React Query's
  `refetchInterval` as a function of the last `status`. Never poll the list.
- **Budget:** 360 requests/hour against the **shared** 1000/hour staff budget.
  Do not shorten the interval, and do not poll in a background tab
  (`refetchIntervalInBackground: false`). On focus the next fetch catches up.
- **Which id:** from the `POST` response's `data.id`. On `409
BACKUPS_RUN_IN_PROGRESS`, use `error.details.run[0]`. On screen load, use the
  history's first row if it is open.
- **On terminal:** invalidate the history (retention, above) and the run query.

### The "Back up now" button

- **Disabled** while the history's newest row is `queued` or `running`,
  **except** a `queued` row whose `requested_at` is over 30 minutes old. The next
  `POST` fails that one as `never_started` and queues a fresh run.
- Still `queued` after **about 5 minutes** → show "The server's backup job is
  not running. Tell the operator." This is not an error code; it is derived from
  `requested_at`.
- `running` has **no progress figure**. Show elapsed time from `started_at`.

### Displaying the outcome

- **`succeeded`**: `file_name`, `size_bytes` (human-readable), and a **shortened,
  copyable** `sha256`. The operator matches a copied file by name, size and hash.
- **`failed`**: render `error` (the server's fixed sentence). Branch on
  `error_code` for the follow-up hint. `dump_failed`, `pg_dump_missing` and
  `never_started` are named in the flows as "tell the operator". The other four
  are also server-side conditions with no portal remedy.
- **History row:** badge by `status`. Mark `file_deleted_at !== null` as "Removed
  from the server". Show `requested_by?.username ?? "Deleted account"`, and
  `duration_seconds` when non-null.

## Error codes

| Code                            | HTTP | Where                       | UI state                                                                              |
| ------------------------------- | ---: | --------------------------- | ------------------------------------------------------------------------------------- |
| `BACKUPS_RUN_IN_PROGRESS`       |  409 | POST                        | not an error to the user. Start polling `error.details.run[0]` and disable the button |
| `PERMISSION_DENIED`             |  403 | any (admin, not superadmin) | permission-denied state. Should not be reachable once the screen is hidden            |
| `AUTH_MFA_ENROLLMENT_REQUIRED`  |  403 | any                         | route to MFA enrollment (global gate, `core-INTEGRATION.md` §3)                       |
| `AUTH_PASSWORD_CHANGE_REQUIRED` |  403 | any                         | route to password change (global gate, `core-INTEGRATION.md` §3)                      |
| `NOT_FOUND`                     |  404 | list (page > 1); run read   | list: empty page, fall back to page 1 (`isPageOutOfRange`). Run: not-found state      |

The failure reasons are **not** HTTP errors. A failed run is a 200 with
`status: "failed"` and an `error_code` from `BackupFailureCode`.

## Gaps & questions

1. **No download, location or restore over HTTP**, by design. Getting a dump
   off the host is an operator task. **Product owner:** confirm the on-screen
   copy that says so, and that it names the nightly host backup.
2. **No cancel.** A queued or running run cannot be stopped from the portal.
3. **Database only.** Media is in the host's nightly backup, which this module
   does not show.
4. **No progress figure** while `running`. Elapsed time is the best available.
5. **No notification** when a run ends. The owner must keep the screen open, or
   come back to it.
6. **Retention (14) is server config**, not readable over HTTP. Any "the newest
   14 are kept" copy is hardcoded and can drift.
7. **Hand-deleted files are not detected.** `is_file_kept` can be true for a
   file that is gone.
8. **The "job not running" signal is a client heuristic** (queued > ~5 min).
   There is no health endpoint for the timer. **Product owner:** is a 5-minute
   threshold acceptable for the warning?
9. **`config/superadmin.generated.ts` must be regenerated** before any
   superadmin gating of this screen works through `useCanUse` (see Endpoints).
