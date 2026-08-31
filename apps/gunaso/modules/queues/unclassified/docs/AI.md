# Unclassified Queue — AI Map

## Purpose

Every registered complaint with no classification yet, oldest first. Answers
"which complaint has waited longest for someone to decide what it is?"

## Module type

ContainedModule

## Route

`/queues/unclassified`

## Entry files

- `unclassified.tsx` — `ModuleQueueUnclassified`
- `index.ts`

## Common edit targets

| Task                            | Files                                                   |
| ------------------------------- | ------------------------------------------------------- |
| Columns / row rendering         | `unclassified.columns.tsx`                              |
| Row action ("Classify")         | `unclassified.columns.tsx` (`unclassifiedActionColumn`) |
| Fetch shaping / query keys      | `unclassified.hooks.ts`                                 |
| Endpoint seam                   | `unclassified.api.ts`                                   |
| Fixture data (delete when live) | `unclassified.fixtures.ts`                              |
| Row / param / result shapes     | `unclassified.types.ts`                                 |
| Copy — search scope, subtitle   | `unclassified.constants.ts`                             |

## State ownership

- Server data (the queue page): React Query via `DataTableShell`'s
  `queryGetFn={fetchUnclassifiedPage}`.
- Server data (the subtitle count): a second, small React Query read,
  `useUnclassifiedTotal` in `unclassified.hooks.ts` — the shell's own row count
  is per-page, not the whole queue's, so the subtitle can't read it directly.
  Mirrors `scanning-queue`'s `useScanQueueSummary`.
- No client state of its own — no store, no context. Search and paging live in
  the shell's own `DataTableWrapper` store.

## Data contract

No backend digest exists yet (`docs/backend/` empty for gunaso). Proposed
endpoint: `GET /api/v1/classifications/queue/unclassified/` — see
`unclassified.api.ts`. Row shape (`UnclassifiedComplaint`) is a deliberately
narrow projection of the shared `Complaint`/`SeedComplaint` — see
`unclassified.types.ts` for why it does not grow a description or identity
field. Run `/sync-api gunaso classifications` when the real contract lands.

## Rules specific to this module

- **Never add a description or complainant column or field here.** This
  queue's entire premise is that the narrative stays out of the list — see the
  module doc comment in `unclassified.tsx`.
- **Sort is oldest-first, not newest-first** — the opposite of
  `modules/core/registry`. Don't "fix" it to match the registry.
- **No status tabs, no bulk actions** (`disableActions`) — mirrors
  `ModuleRegistry`'s reasoning: nothing here is bulk-editable, and a status
  filter on an already-filtered queue would let the oldest row hide behind a
  tab.
- The classification link (`/complaints/{id}/classification`) is currently a
  route this module doesn't own — confirm it exists before wiring the app page
  for it.

## Do not do

- Do not fetch in `useEffect` — the page's only read goes through
  `fetchUnclassifiedPage` via `DataTableShell`.
- Do not import `@mantine/*` directly — go through `@peppermint/ui`.
- Do not add padding to `DataTableShell` itself; it is full-bleed by contract.
  The shell is the module's only region — don't wrap it in a `Stack`/`Box` or
  add companion blocks below it, or the table stops filling the route.
- Do not import from `@/lib/fixtures` outside `unclassified.fixtures.ts`.
