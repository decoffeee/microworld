# Scanning queue — AI map

**The question:** why can't I open this file — and the answer, on every row,
is the same: nothing is wrong with it, it just hasn't been inspected yet.

A **`ContainedModule`** — a `DataTableShell` on `ScanQueueFile`, plus a fixed
banner above it. No tabs, no filters beyond search, no bulk bar.

| Route              | Entry file                                           |
| ------------------ | ---------------------------------------------------- |
| `/queues/scanning` | `scanning-queue.tsx` — exports `ModuleQueueScanning` |

Source: task brief + `.references/ux-flows/wireframes/queue-scanning.html`
(UC-006, UC-015). No use-case doc digest exists yet for this queue's exact
membership rule — the endpoint path and params in `scanning-queue.api.ts` are
this module's proposal, not a synced contract.

| File                          | Role                                                                |
| ----------------------------- | ------------------------------------------------------------------- |
| `scanning-queue.tsx`          | `ModuleQueueScanning` — banners + the shell call                    |
| `scanning-queue.api.ts`       | **the integration seam** — read this before wiring a real endpoint  |
| `scanning-queue.fixtures.ts`  | the dummy rows, projected from `SEED_COMPLAINTS`; delete on go-live |
| `scanning-queue.hooks.ts`     | `scanQueueKeys`, the list query, and `useScanQueueSummary`          |
| `scanning-queue.columns.tsx`  | File / Complaint / Uploaded / Waiting / State + the `Open` action   |
| `scanning-queue.constants.ts` | status tone map, search scope, `formatWaiting`                      |
| `scanning-queue.types.ts`     | `ScanQueueFile` — read the `isSafe`/`isCertifiedClean` doc comment  |
| `scanning-queue.utils.ts`     | `formatFileSize` / `parseSizeBytes` — `sizeBytes` is a wire string  |

## There is no release control on this screen — this is the point

No "Release" or "Approve" button exists here, present or disabled. A disabled
button still promises the operator that the act is theirs to take, and it is
not: every held file waits for an administrator's inspection verdict on
`/attachments/{id}`. This deployment runs no automatic scanner — a design
decision, not a gap. `Open` (the row action, `scanningQueueActionsColumn` in
`.columns.tsx`) escalates a file there; it never clears anything.

**Do not add a bulk clear, a "mark safe", or any mutation to this module.**
If a release/approve control is ever wanted here, that is a different task
with its own confirm-flow design — it does not belong on this report screen.

## Read `isSafe` / `isCertifiedClean`, never `status`

`ScanQueueFile.status` is display vocabulary (`SCAN_STATE_TONES` in
`.constants.ts`, currently one value: `pending`). Any code that decides
whether a file may be opened or badged "clean" reads `isSafe` /
`isCertifiedClean` instead — both are hard-set `false` in this queue's
fixtures, but typed as real booleans so `/attachments/{id}` and any future
consumer inherit the rule rather than re-deriving it from a string. Full
reasoning is in the doc comment on `ScanQueueFile` in `.types.ts`.

## The banner is not decoration

`scanning-queue.tsx` renders the "you cannot clear these" sentence as an
`Alert`, above the table, unconditionally — not in a tooltip, not folded into
an empty state. It is the module's entire reason to exist (see the task
brief); do not demote it to a caption or move it below the fold.

## Summary figures come from a second, unpaged query

`useScanQueueSummary` (`.hooks.ts`) issues its own `pageSize: 500` read to
compute the total count and the oldest wait for the banner, because the
shell's own query is paged and searched — its in-hand row count is the
current page's, not the queue's. Keep this a `select`-reduced `useQuery`, not
a client-side loop over the shell's state.

## Output-contract states

| State             | Where it lives                                                                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading           | shell — `fetching` on the table; the banner subtitle reads "Loading the queue…"                                                                                           |
| Empty             | shell's empty state; subtitle reads "Nothing is waiting…" — calm, not a warning badge                                                                                     |
| No-results        | shell — repeats `SEARCH_SCOPE_LABEL`, offers Clear filters                                                                                                                |
| Request-failed    | shell's error variant on the table fetch; `ModuleErrorBoundary` on a render throw; the summary query failing degrades the subtitle silently rather than blocking the page |
| Permission-denied | **N/A** — `lib/api.ts` has no auth callbacks yet, same as every other queue                                                                                               |
| Read-only         | **the whole module.** Nothing here mutates anything — see "no release control" above                                                                                      |
| Archived          | **N/A** — a held file has no archived state distinct from pending                                                                                                         |
| Conflicting edits | **N/A** — no edit surface exists here                                                                                                                                     |

## Do not

- Do not add a release/approve/clear control of any kind.
- Do not derive openability from `status` — use `isSafe` / `isCertifiedClean`.
- Do not build a mock API; the seam is `scanning-queue.api.ts`.
- Do not compare `sizeBytes` without parsing it first (`scanning-queue.utils.ts`).
- Do not transliterate or clip a Devanagari filename in the File column.
