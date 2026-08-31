# Notification Compose — AI Map

## Purpose

Requests a notification about one specific event on a complaint, then shows
that notification's delivery status. Nothing in Gunaso sends a message on its
own (UC-012) — this sub-module is the only place a message is requested.

## Module type

`MultiPageModule` sub-module (two routes, no shared shell state between them).

## Routes

| Route                 | Export                      | Entry file                 |
| --------------------- | --------------------------- | -------------------------- |
| `/notifications/new`  | `ModuleNotificationCompose` | `notification-compose.tsx` |
| `/notifications/[id]` | `ModuleNotificationDetail`  | `notification-detail.tsx`  |

Compose reads `?complaint=<id>` via `useSearchParams`; detail reads `[id]` via
`useParams`. Neither takes props.

## The one idea this module is built around

**Pick the occurrence, not the complaint.** A notification names a specific,
timestamped event (`ComplaintOccurrence`) — never just "this complaint". Two
notifications of the same `purpose`, about the same complaint, to the same `to`
address collapse into **one**, regardless of which occurrence was named — the
second `queueNotification` call is accepted and returns the _existing_ event,
never a new one, with no error surfaced. See `queueNotificationFixture` in
`notification-compose.fixtures.ts`.

Two more rules that shape every file here:

- **Recipients and the rendered body freeze at `queueNotification`.** Nothing
  ever rewrites `NotificationEvent.recipients` / `.subject` / `.body` after
  that call — see `FrozenRecordPanel`.
- **SMS has no gateway in this release.** The channel value exists
  (`NotificationChannel`), but the compose form only ever offers `email`; an
  SMS event (seeded as `ntf-3`) queues and fails its first attempt with an
  explicit "no gateway" message, never a generic transient-failure look.

## Entry files

- `notification-compose.tsx` — `ModuleNotificationCompose`
- `notification-detail.tsx` — `ModuleNotificationDetail`
- `index.ts` — barrel; also re-exports the notification vocabulary for the
  sibling queue module (`modules/queues/notifications`) to consume once wired.

## Data layer

| File                                | Owns                                                                                                                                                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `notification-compose.types.ts`     | `NotificationEvent`, `NotificationTemplate`, `ComplaintOccurrence`, `NotificationComposeFormValues` (the one type with the `Record<string, unknown>` index signature — see `.types.ts` header comment) |
| `notification-compose.constants.ts` | `PURPOSE_LABELS`, `STATUS_TONES` (feeds `PollingNotice`/status region), `TERMINAL_STATUSES` / `isTerminalStatus`, `VARIABLE_LABELS`                                                                    |
| `notification-compose.schema.ts`    | `buildComposeSchema(templates)` — a **function**, not a static `z.object`, because the required `variables` keys change with the selected purpose. Read its header comment before touching validation. |
| `notification-compose.utils.ts`     | `renderTemplate` (shared by the fixture's freeze and the live preview) and `resolveVariableValue` (fills a variable field from the complaint + occurrence when the operator picks an occurrence)       |
| `notification-compose.api.ts`       | The integration seam — fixture-backed, no mock server, no latency                                                                                                                                      |
| `notification-compose.fixtures.ts`  | 4 templates (one deliberately inactive), 3 occurrences, 3 seeded events (queued / sent / SMS permanent-failure) on the shared seed's `cmp-001`                                                         |
| `notification-compose.hooks.ts`     | `notificationKeys` (`createQueryKeys("notification")`), reads, `useCancelNotification`, `useArchiveNotification`                                                                                       |

**This module does not import the registry module's types.** It reads complaint
identity from the shared seed (`@/lib/fixtures`) directly and defines its own
`NotificationComplaintContext` — see `.types.ts` header and the file-jail
rationale documented in the sibling `forwarding/handoff` module.

## Components

| Component                        | Question it answers                                                                                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `components/compose-sections`    | The `FormShell` chrome + every compose field, in wireframe order. The only place `submitLabel` ("Queue it" vs "Build the recipient list first") is computed. |
| `components/occurrence-picker`   | "What is this about?"                                                                                                                                        |
| `components/variable-fields`     | "Values this wording needs" — generated from `template.variables`, never hand-picked                                                                         |
| `components/recipient-list`      | "Who is this going to?"                                                                                                                                      |
| `components/message-preview`     | "Exactly what will be sent" (live, pre-freeze)                                                                                                               |
| `components/frozen-record-panel` | "What was sent" (detail page, post-freeze)                                                                                                                   |
| `components/attempts-table`      | "Dispatch attempts" — wraps `@/components`'s `AppendOnlyTrail`                                                                                               |

## Common edit targets

| Task                                | Files                                                                                                                                         |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Add a purpose                       | `notification-compose.types.ts` (`NotificationPurpose`) → `.constants.ts` (`PURPOSE_LABELS`) → a template in `.fixtures.ts`                   |
| Add a template variable             | `.constants.ts` (`VARIABLE_LABELS`) → `.utils.ts` (`resolveVariableValue`) — the field itself needs no change, it is generated                |
| Change the dedup rule               | `queueNotificationFixture` in `.fixtures.ts`                                                                                                  |
| Change polling backoff/terminal set | `TERMINAL_STATUSES`/`isTerminalStatus` in `.constants.ts`; the interval curve itself lives in `@/components`'s `usePollingInterval`, not here |
| Cancel/Archive eligibility          | `notification-detail.tsx` (`canCancel`/`canArchive`) + the matching guard in `.fixtures.ts`                                                   |

## Known risks / do not touch

- Do not add a `useEffect` to sync `variables` from the occurrence — the
  imperative `handleOccurrenceChange` in `compose-sections.tsx` does this on
  the picker's `onChange` instead, so a value the operator has since hand-edited
  is never silently overwritten except by a fresh occurrence pick.
- Do not give `FormShell` an `isLoading` or `onSubmit` prop — neither exists;
  submit always calls `FormWrapper`'s own `handleSubmit` via `finalSubmitFn`.
- Retry is **absent** from the detail page's actions, not disabled — it is an
  administrator action outside this module's scope.
- `modules/queues/notifications` (the queue list) is a sibling built
  independently — do not read or write there, and do not assume its shapes
  match this module's until the orchestrator wires the two together.
