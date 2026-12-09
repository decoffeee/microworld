# Backups Module AI Map

## Purpose

Is there a recent good copy of the database, and did the last one work? The
history of `pg_dump` runs and one action, **Back up now**. **Superadmin only.**
Trigger only: nothing here downloads, locates or restores a dump (the contract's
leaked-token reasoning) — do not add a control that does.

## Module type

`[CONTAINED]`, no form. One route, a `DataTableShell` list with one header
action. Contract: `docs/api-contracts/backups.md`.

## Routes

| Route      | `app/` file                    | Renders         |
| ---------- | ------------------------------ | --------------- |
| `/backups` | `app/(admin)/backups/page.tsx` | `ModuleBackups` |

## The one thing to know first

**There is no "which run am I following" state.** At most one run is open
(`queued`/`running`) and it is always the newest row. `useNewestRun` reads that
row, `useBackupRun` polls it while it is open, and `BackupNowButton` / the notice
both read the same `useBackupsActivity()`. A 409's `details.run[0]` and a fresh
202's `data.id` both resolve to that same newest row, so the mutation only seeds
the cache and invalidates `backupKeys.lists()`.

## Gate

`useCanUse("backups.backup_run.list")` (`BACKUPS_LIST_PERMISSION`) in
`ModuleBackups`, before `BackupsHistory` mounts — an admin sends no request and
sees `components/BackupsRefusal`. `create` and `read` declare `requires: list`, so
the one key stands for the module. Needs `config/superadmin.generated.ts` to
contain the three `backups.backup_run.*` keys (it does as of this build; if it is
regenerated from an export without them, `useCanUse` returns **true** for an
admin — unknown keys are not gated).

## Read by task

| To change…                                      | Read                                  |
| ----------------------------------------------- | ------------------------------------- |
| Button rule (when "Back up now" is enabled)     | `backups.utils.ts` → `canStartBackup` |
| Polling interval, 5-min and 30-min thresholds   | `backups.constants.ts` (timing block) |
| What polls, what invalidates, the mutation      | `backups.hooks.ts`                    |
| Status words, tones, failure hints, all copy    | `backups.constants.ts`                |
| Columns                                         | `backups.columns.tsx`                 |
| The "queued / running / job not running" notice | `components/BackupsMain`              |
| Endpoint shapes, out-of-range page handling     | `backups.api.ts`, the contract digest |

## Files

| File                          | Holds                                                                                        |
| ----------------------------- | -------------------------------------------------------------------------------------------- |
| `backups.tsx`                 | `ModuleBackups` — gate + `BackupsHistory` (shell)                                            |
| `backups.types.ts`            | `BackupRun`, status/failure unions, `BackupRunPage`, `BackupsActivity`                       |
| `backups.constants.ts`        | permission key, timings, copy, `BACKUP_STATUS_TONES`, `backupFailureHint`, error readers     |
| `backups.api.ts`              | `listRuns`, `getNewestRun`, `getRun`, `createRun`                                            |
| `backups.hooks.ts`            | `backupKeys`, `useNewestRun`, `useBackupRun` (poll), `useBackupsActivity`, `useCreateBackup` |
| `backups.columns.tsx`         | `BACKUP_COLUMNS`                                                                             |
| `backups.utils.ts`            | open/stale predicates, `canStartBackup`, `formatBytes`, `formatDuration`, `shortHash`        |
| `components/BackupNowButton/` | the header action                                                                            |
| `components/BackupsMain/`     | `mainComponent` — status/notice line above the table                                         |
| `components/ChecksumCell/`    | 12-char hash + copy-all button                                                               |
| `components/BackupsRefusal/`  | permission-denied screen                                                                     |

## Known risks — read before editing

1. **`now` is the last fetch time, not the clock.** `useBackupsActivity` takes
   `max(dataUpdatedAt)` of the newest and open-run queries; reading `Date.now()`
   in render is impure and a ticking clock needs an effect. The 10 s poll keeps
   it fresh exactly while it matters. Do not "fix" this with `Date.now()`.
2. **Invalidate `lists()`, never the run's own key, from the poll.** Invalidating
   the detail refetches it, it is unchanged, and it loops. `pollRun` invalidates
   the history only on a status transition (or a first read that is already
   terminal) — a success also means retention deleted older files, so the whole
   history is stale, not just this row.
3. **Never poll the list, never shorten 10 s, never poll in the background.**
   360 requests/hour against the shared 1000/hour staff budget.
4. **A `queued` run can sit past 30 minutes** (stale runs are failed lazily by
   the next POST). The button reopens for exactly that case; the POST fails the
   old run as `never_started` and queues a new one.
5. **`error_code`, not `error`, drives the hint.** `error` is a display sentence.
6. **Retention (14) and the nightly host backup are not readable over HTTP.**
   Any copy about them is hardcoded and can drift.

## Output contract

| State             | Where                                                                   |
| ----------------- | ----------------------------------------------------------------------- |
| Loading, empty    | `DataTableShell` default                                                |
| Request failed    | `DataTableShell` default; module crash → `ModuleErrorBoundary`          |
| Pending mutation  | `BackupNowButton` `loading`; a queued run then shows as the open run    |
| Disabled          | `BackupNowButton` while the newest run is open (unless queued > 30 min) |
| Permission denied | `BackupsRefusal` (admin)                                                |
| 409 in progress   | notification "already in progress"; the poll follows the open run       |
| No-results        | N/A — no filters or search exist                                        |
