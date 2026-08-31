# Handoff Module AI Map

## Purpose

The last two steps of forwarding a complaint to an external government body:
previewing the exact message before it leaves (UC-010), and following one
handoff event through delivery afterward (UC-011). This module does not build
the draft — that is `modules/complaints/workspace/pages/forwarding/`, a
sibling built independently. This module starts once a draft is marked ready.

## Module type

Two top-level `RouteModule`-style pages sharing one data layer. Neither is
reached from the other via a router — the preview page navigates to the
detail page on a successful confirm, and that's the only link between them.

## Routes

| Route                           | Export                    | Entry file            |
| ------------------------------- | ------------------------- | --------------------- |
| `/forwarding/[eventId]/preview` | `ModuleForwardingPreview` | `handoff-preview.tsx` |
| `/forwarding/[eventId]`         | `ModuleForwardingDetail`  | `handoff-detail.tsx`  |

Both read `eventId` via `useParams<{ eventId: string }>()`, matching
`ModuleRegistryEdit`. Neither takes props.

## Entry files

- `handoff-preview.tsx` — `ModuleForwardingPreview`
- `handoff-detail.tsx` — `ModuleForwardingDetail`
- `index.ts` — barrel; exports both modules, the hooks, the constants, and
  every type

## Independence from sibling modules

Three modules are being built against the same UC-010/UC-011 flow at once:
this one, `modules/complaints/workspace/pages/forwarding/` (the draft form),
and `modules/queues/forwarding/` (the queue list). **This module owns its own
types (`handoff.types.ts`) and its own fixture seam
(`handoff.fixtures.ts`/`handoff.api.ts`) rather than importing either
sibling's.** When the real contract lands, `/sync-api gunaso forwarding`
reconciles all three at once — do not hand-reconcile the type shapes before
then.

## Data layer

| File                   | Role                                                                                         |
| ---------------------- | -------------------------------------------------------------------------------------------- |
| `handoff.types.ts`     | `HandoffEvent`, `HandoffPreview`, `DeliveryAttempt`, `HandoffStatus`                         |
| `handoff.api.ts`       | **the integration seam** — read this before wiring the real API                              |
| `handoff.fixtures.ts`  | dummy data, projected from `SEED_COMPLAINTS` / `SEED_BODIES`; delete when the endpoints land |
| `handoff.hooks.ts`     | `handoffKeys` + every query/mutation hook                                                    |
| `handoff.constants.ts` | the 5-step strip, status labels, `isTerminalHandoffStatus`, the sender, the reason floor     |

`createResourceApi` is **not** used — a handoff event is not a listable REST
collection an operator edits; it is one read shape plus four narrow verbs
(`confirm`, `cancel`, `archive`, `return-to-draft`), each with its own
refusal semantics a generic `update` would blur. `createQueryKeys` **is**
used.

Five fixture events cover every reachable state: `ready` (`cmp-014`, only
one previewable — this is the only fixture the preview page can meaningfully
render pre-confirm), `queued` (`cmp-001`, the wireframe's own example),
`retrying` mid-backoff (`cmp-013`), `gave_up` on a 550 address rejection
(`cmp-005`), and `sent` (`cmp-004`).

## Components

| Component                | Role                                                                                               |
| ------------------------ | -------------------------------------------------------------------------------------------------- |
| `step-strip`             | the 5-step orientation strip — read-only, not navigation                                           |
| `rendered-message-panel` | the From/To/Cc/Subject/body card, live or frozen by `isFrozen`                                     |
| `confirm-handoff-form`   | the reason textarea + `modals.openConfirmModal` consequence gate — see "Confirm is two acts" below |
| `frozen-record-panel`    | detail page's "What was sent" — the confirm-time snapshot                                          |
| `attempts-table`         | delivery attempts on `AppendOnlyTrail`, never a hand-rolled table                                  |

## Confirm is two acts, not one

The reason textarea on the preview screen is an ordinary required field,
validated on blur like every other reason field in this app. "Confirm and
queue" does **not** submit it directly — it opens
`modals.openConfirmModal` (padded via `styles.inner`, per the shared modal
rule) restating that the send cannot be recalled, and only _that_ click calls
the mutation. This is deliberately not `openReasonConfirmModal` (which would
ask for the reason a second time inside the dialogue): the reason is already
captured on the page, and the dialogue's only job is the final consequence
gate. `Cancel` and `Archive` on the detail page, by contrast, **do** use
`openReasonConfirmModal` — matching the primitive's own listed use ("close,
reopen, unlink, reject, cancel, override, archive").

## Polling

`ModuleForwardingDetail` is the long-running-job screen. It tracks the
event's `status` in local `useState`, one render behind the fetch that
produced it, so `usePollingInterval({ isTerminal })` can compute the _next_
interval from data the _current_ `useQuery` call already has — this is not
`useEffect`-fetching, only state sync after a fetch resolves, feeding the
same query's own `refetchInterval` option. Polling backs off 5s → 60s and
stops dead at `sent`, `gave_up`, `cancelled`, or `archived`.

## Administrator retry — deliberately absent, not disabled

Nothing in this module renders a retry control. The app has no auth/role
context wired yet (`apps/gunaso/docs/AI.md` § API — "Permission-denied is
N/A until `lib/api.ts` gains its auth callbacks"), so there is no signal to
gate a control on. Rather than render a disabled button with no real
permission check behind it, retry is left out of this module entirely — the
correct default until an administrator console exists to hold it. When one
does, it belongs there, not here.

## Output-contract states

Both pages document their full contract in a header comment —
`handoff-preview.tsx` and `handoff-detail.tsx`. Short version: neither page
has an empty/no-results state (both are single-record views); both have
loading and request-failed(retry); permission-denied is N/A app-wide for now;
the preview page's read-only state is `isConfirmed`; the detail page's
**whole mode is read-only-plus-two-actions** (Cancel, Archive) with an
`archived` variant that removes both; conflicting-edits is N/A on both (the
worker is the only writer); long-running-job applies only to the detail page.

## Do not do

- Do not import from `modules/complaints/workspace/pages/forwarding/` or
  `modules/queues/forwarding/` — build against this module's own types.
- Do not auto-retry `confirmHandoff` — it is throttled 60/h server-side and a
  client retry would defeat the point of the throttle.
- Do not hide the Cancel button preemptively because a worker _might_ have
  started. Let the click fail and show the refusal — see `useCancelHandoff`.
- Do not merge `retrying` and `gave_up` into one colour or one word anywhere.
- Do not add a retry control to this module. It belongs to an administrator
  surface that does not exist yet.
- Do not render `HANDOFF_SENDER` as an editable field. It is fixed per
  deployment.
