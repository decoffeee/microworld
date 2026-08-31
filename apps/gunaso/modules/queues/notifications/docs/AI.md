# Notifications Module AI Map

## Purpose

Every message this office has asked to send — request, delivery attempt, and
outcome. Answers "is anything stuck, and how has sending been going lately?".
Nothing here sends anything automatically: every row exists because a person
used **Send a notification**, on its own route (`/notifications/new`, not yet
built).

## Module type

`ContainedModule`

## Route

`/queues/notifications`

## Entry files

- `notification-queue.tsx` — `ModuleQueueNotifications`
- `index.ts`

## Common edit targets

| Task                              | Files                                                    |
| --------------------------------- | -------------------------------------------------------- |
| Table columns                     | `notification-queue.columns.tsx`                         |
| Address masking rule              | `notification-queue.utils.ts` (`maskEmail`, `maskPhone`) |
| "When" relative-time formatting   | `notification-queue.utils.ts` (`formatRelativeTime`)     |
| Purpose / state vocabulary        | `notification-queue.constants.ts`                        |
| Stat tiles                        | `components/queue-stat-tile/QueueStatTile.tsx`           |
| Query keys, list + summary reads  | `notification-queue.hooks.ts`                            |
| Fixture data (12 seeded events)   | `notification-queue.fixtures.ts`                         |
| Endpoint seam (currently stubbed) | `notification-queue.api.ts`                              |
| Row / summary shapes              | `notification-queue.types.ts`                            |

## State ownership

- Server data: React Query — `fetchNotificationEventsPage` (table, via
  `DataTableShell`'s `queryGetFn`) and `useNotificationQueueSummary` (tiles).
  Two separate reads so paging/filtering the table never refetches the tiles.
- No client state store — the page has no local UI state beyond what
  `DataTableShell` and `useQuery` already own.

## Layout

- **The page owns its gutter (`p="md"` on the root `Box`).** `AdminShell` passes
  `padding={0}` to `AppShell.Main` on purpose — a shell-wide inset is a guess
  about content the shell cannot see. This page is not the registry: the table is
  one region among a heading, four tiles and the page title, so it is inset with
  them rather than run edge to edge. Without the gutter the heading and tiles sit
  flush against the navbar.
- **Four tiles, one figure each**, `cols={{ base: 1, sm: 2, lg: 4 }}`. "Sent" and
  "failed" used to share one card; that made a single tile twice as wide and
  twice as loaded as its neighbours, and a row of tiles only scans when every
  card holds the same amount. Two columns before four because at `sm` a four-up
  row leaves "12 min" wrapping.
- **Tile anatomy is heading-then-figure**, never the reverse: `xs` uppercase
  label with its `aria-hidden` glyph beside it, then the value at `1.5rem`. The
  label is the smallest type on the card and the figure the largest, so the row
  reads as four numbers with captions.
- **No standing alert banners.** Two used to sit below the table (address
  masking, the SMS gap). A banner true on every visit stops being read, and both
  facts live somewhere stronger: masking is enforced in
  `notification-queue.utils.ts` and by the endpoint, and the SMS gap is on the
  row that has it via the `sms_not_implemented` state. If either needs restating,
  put it where the fact is — a column header, a cell, an empty state — not in a
  banner.

## Known risks / decisions worth knowing before editing

- **`NotificationState` has six values, not five.** `sms_not_implemented` is a
  state of its own, distinct from `permanent_failure` — see the type's doc
  comment. Do not collapse it back into `permanent_failure`; that is the exact
  mistake UC-012 rules out (a known, permanent product gap must not read as an
  intermittent fault).
- **`to` is always pre-masked.** `notification-queue.utils.ts` documents the
  masking rule (domain / last-four survive); the real endpoint is documented
  in `notification-queue.api.ts` to return `to` already masked. Never add a
  path that fetches or renders the raw address from this module.
- **The shell's own Add is off** (`disableCreateButton`). The page's primary
  action is the header's `Send a notification` button
  (`/notifications/new`), matching the wireframe's placement.
- **`sentThisWeek` / `failedThisWeek` are independent of the visible table
  rows.** They come from the summary read, which describes a week of history
  the 12-row fixture list does not itself contain — this is intentional, not
  a data-consistency bug to "fix" by deriving them from `ROWS`.

## Do not do

- Do not fetch or render an unmasked address/phone number in this module.
- Do not add a bulk operation — `disableActions` is deliberate (UC-012 defines
  no bulk action on a notification).
- Do not merge `sms_not_implemented` into `permanent_failure`.
- Do not import `@/lib/fixtures` outside `notification-queue.fixtures.ts`.
