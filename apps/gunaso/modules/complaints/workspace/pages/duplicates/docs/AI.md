# Duplicates Tab — AI Map

## Purpose

Answers: does this complaint describe the same incident as another one
already in the system, and what has that relationship's whole history been?
Grouping only — it never merges two complaints and never deletes either one.

## Module type

Sub-page of `WorkspaceShell` (a `MultiPageModule`), mounted at the
`duplicates` segment. Not independently routable outside the workspace.

## Route

`/complaints/[id]/duplicates`

## Entry files

- `duplicates.tsx` — `WorkspaceDuplicates`
- `index.ts`

## Common edit targets

| Task                                    | Files                                  |
| --------------------------------------- | -------------------------------------- |
| Group card copy/layout                  | `components/group-status-card/`        |
| Table 1 — currently linked              | `components/current-members-table/`    |
| Table 2 — append-only history           | `components/membership-history-trail/` |
| "Search existing groups" panel          | `components/group-search-panel/`       |
| "Suggested matches" panel               | `components/suggested-matches-panel/`  |
| Query keys / reads / mutations          | `duplicates.hooks.ts`                  |
| Endpoint seam                           | `duplicates.api.ts`                    |
| Fixture data (delete when live)         | `duplicates.fixtures.ts`               |
| Shapes                                  | `duplicates.types.ts`                  |
| Copy, reason-length floor, match labels | `duplicates.constants.ts`              |

## State ownership

- Server data: React Query, five independent reads behind one
  `duplicateKeys = createQueryKeys("duplicates")` factory in
  `duplicates.hooks.ts` (`.detail(id)` for the complaint's group,
  `.list({ scope, ... })` for members/events/suggestions/group-search).
- Suggestions and group search are **`enabled: false`** — they only ever fire
  from a button's `onClick` calling `refetch()`. Never wire either to a text
  input's `onChange`.
- Local UI state only: the search query string, the "has this been
  requested/searched yet" flags, and which `membershipId`/`complaintId` a
  mutation is currently pending for — all plain `useState` in `duplicates.tsx`.

## Data contract

No backend digest exists yet (`docs/backend/` empty for gunaso's
`duplicates` domain). Proposed endpoints, in `duplicates.api.ts`:

- `GET /api/v1/duplicates/complaints/{id}/` — the group a complaint belongs
  to, or `null`.
- `GET /api/v1/duplicates/groups/{id}/members/` — Table 1.
- `GET /api/v1/duplicates/groups/{id}/events/` — Table 2.
- `POST /api/v1/duplicates/memberships/{id}/unlink/` — always with a reason.
- `GET /api/v1/duplicates/suggestions/?complaint={id}` — button-triggered only.
- `GET /api/v1/duplicates/groups/?search={query}`
- `POST /api/v1/duplicates/candidates/` — queues, does not link.

Run `/sync-api gunaso duplicates` when a real contract lands; reconcile
`duplicates.types.ts` and `duplicates.api.ts` against it.

## Rules specific to this module

- **Two tables, never one.** Table 1 (current members) and Table 2
  (append-only events) are deliberately separate — collapsing them would make
  an unlink read as a deletion. Do not add a status column to Table 1 and
  drop Table 2.
- **Neither "merge" nor "delete" appears anywhere** — copy, control labels,
  variable names, comments. If a change introduces either word on this
  screen, it is wrong.
- **Suggestions never include an already-grouped complaint.** Enforced in
  `duplicates.fixtures.ts`'s `isCurrentlyGrouped` filter (live membership
  state, not the seed's static `groupCode`) — keep any future real-endpoint
  swap honouring the same filter server-side.
- **State keys off `membershipId`, never `complaintId`.** A re-link mints a
  brand-new membership id; nothing here revives an old one. See the heavy
  comment on `DuplicateMembership` in `duplicates.types.ts`.
- **Reopening a closed group and splitting members into a new one are
  administrator console acts** — there is no control for either here, and
  none should be added, not even disabled.
- Unlink is always reason-gated via `openReasonConfirmModal`
  (`MINIMUM_UNLINK_REASON_LENGTH = 10`).

## Do not do

- Do not fetch in `useEffect` — every read is `useQuery`; suggestions/search
  are the explicit-refetch pattern above, not a different mechanism.
- Do not import `@mantine/*` directly — go through `@peppermint/ui`; icons
  through `@peppermint/ui/icons`.
- Do not add `ModuleErrorBoundary` or page-level padding here —
  `WorkspaceShell` already owns both for every tab.
- Do not write into `candidates.fixtures.ts`'s in-memory queue from this
  module's `queueCandidateFixture` — that is a different module's seam; see
  the comment on `queueCandidateFixture` in `duplicates.fixtures.ts`.
- Do not import from `@/lib/fixtures` outside `duplicates.fixtures.ts`.
