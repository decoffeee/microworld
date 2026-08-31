# Forwarding Queue — AI Map

## Purpose

Every handoff to a government body that is still in flight, or did not get
there. Answers "what needs a decision right now, and what is simply still
working?" (UC-011).

## Module type

ContainedModule

## Route

`/queues/forwarding`

## Entry files

- `forwarding-queue.tsx` — `ModuleQueueForwarding`
- `index.ts`

## Common edit targets

| Task                            | Files                           |
| ------------------------------- | ------------------------------- |
| Columns / row rendering         | `forwarding-queue.columns.tsx`  |
| Row action ("Open")             | `forwarding-queue.columns.tsx`  |
| Fetch shaping / query keys      | `forwarding-queue.hooks.ts`     |
| Endpoint seam                   | `forwarding-queue.api.ts`       |
| Fixture data (delete when live) | `forwarding-queue.fixtures.ts`  |
| Row / param / result shapes     | `forwarding-queue.types.ts`     |
| State vocabulary, tabs, copy    | `forwarding-queue.constants.ts` |

## State ownership

- Server data (the queue page): React Query via `DataTableShell`'s
  `queryGetFn={fetchForwardingEventsPage}`.
- No client state of its own — no store, no context. Search, paging, and the
  active tab live in the shell's own `DataTableWrapper` store.

## Data contract

No backend digest exists yet (`docs/backend/` empty for gunaso). Proposed
endpoint: `GET /api/v1/forwarding/events/` — see `forwarding-queue.api.ts`. Run
`/sync-api gunaso forwarding-queue` when the real contract lands.

## Rules specific to this module

- **`retrying` and `gave_up` never merge** — different tones, different tabs
  (`in_flight` vs `needs_attention`), different copy. Do not add a combined
  "failed" grouping.
- **No "Try again" / retry control anywhere on this page.** Retrying is an
  administrator act performed from the console, not a staff action — the
  control is **absent**, never rendered-and-disabled. If a future task asks
  for a retry button here, stop and confirm the actor first.
- **A retry re-sends to the frozen address resolved at handoff time.** The
  address-rejection note in `forwarding-queue.columns.tsx` (Last outcome
  column, `gave_up` + `address_rejected` rows) exists because of this — do not
  remove it or generalise it to every `gave_up` row; a timeout `gave_up` row
  gets no such note, because retrying a timeout is exactly what the automatic
  backoff already tried.
- **"Sent" never claims the department read or acted on anything.** The
  caveat lives in two places on purpose: `STATE_TONES.sent.description` (the
  badge's hover title) and an inline caption in the Last outcome column for
  `sent` rows. Do not remove either — the badge tooltip alone is not visible
  enough on its own.
- **The table is the page's only region.** No notice, banner, or stat row sits
  above it — it fills the height it is given, the same as `registry`. A
  worker-health notice previously lived here and was removed deliberately; the
  dashboard keeps that signal (`modules/core/dashboard/components/worker-health-notice/`).
- **Tabs are `view`, a query parameter, not a `forceFilter`.** Cancelled and
  archived events share the `archived` tab/view — see
  `forwarding-queue.constants.ts` for why a fifth tab was not added instead.
- **No bulk actions** (`disableActions`) — nothing on this table is
  bulk-editable, and there is no per-row action besides "Open".

## Do not do

- Do not fetch in `useEffect` — the page's one read goes through
  `fetchForwardingEventsPage`.
- Do not import `@mantine/*` directly — go through `@peppermint/ui`.
- Do not import from `@/lib/fixtures` outside `forwarding-queue.fixtures.ts`.
- Do not give the outer container `height: 100%` — see the comment in
  `forwarding-queue.tsx` for why the bounded flex column is used instead.
