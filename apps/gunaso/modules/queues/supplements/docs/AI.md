# Supplements Queue Module AI Map

## Purpose

Staff **read** of every transcribed complainant supplement awaiting a
moderation decision (UC-008, crossing into UC-021). Not the moderation
console — there is no approve/hide/reject action anywhere in this module.

## Module type

ContainedModule

## Route

`/queues/supplements`

## Entry files

- `supplements-queue.tsx` — `ModuleQueueSupplements`
- `index.ts`

## Common edit targets

| Task                               | Files                            |
| ---------------------------------- | -------------------------------- |
| Card layout / provenance line      | `components/supplement-card/`    |
| Query / staleness                  | `supplements-queue.hooks.ts`     |
| Fixture data (until backend lands) | `supplements-queue.fixtures.ts`  |
| Endpoint seam                      | `supplements-queue.api.ts`       |
| Channel labels / subtitle wording  | `supplements-queue.constants.ts` |
| DTO shape                          | `supplements-queue.types.ts`     |

## State ownership

- Server data: React Query (`useSupplementsQueue`), `staleTime` 15s — short on
  purpose, because an administrator in the console can remove an item at any
  moment and this page must not show a stale "still waiting" list.
- No client state: no filters, no search, no pagination, no mutations.

## Data source

`supplements-queue.fixtures.ts` projects from `@/lib/fixtures`
(`SEED_COMPLAINTS`, `findSeedComplaint`, `seedPersonName`) — every
`complaintId` is a real seed complaint, so "Open the complaint" never 404s.
Supplement text itself is authored in the fixture (the shared seed models
complaints, not their communications).

## Do not do

- Do not add an approve/hide/reject control here — that decision is the
  moderation console's (UC-021), a different route.
- Do not truncate, `lineClamp`, or otherwise clamp the supplement text — the
  full quoted message is the point of the screen.
- Do not filter or "clean up" fixture message text, including the blunt one —
  it exists to prove the unedited case survives rendering.
- Do not sort by `typedAt` — the queue's sort key is `receivedAt`.
- Do not reach for `DataTableShell` here — see `supplements-queue.tsx`'s
  module doc for why this queue is a card list, not a table.
