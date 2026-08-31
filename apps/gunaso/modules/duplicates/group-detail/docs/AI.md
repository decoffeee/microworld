# Group Detail Module AI Map

## Purpose

A duplicate group's detail screen (UC-009). Shows which complaints the office
currently believes describe one incident, and everything that has ever
happened to that grouping. **Grouping is not a merge and never removes a
complaint** — every complaint keeps its own id, complainant, attachments,
timeline and tracking credential, and stays worked on its own. This is the
one behavioural rule every file in this module exists to protect.

## Module type

ContainedModule

## Route

`/duplicates/groups/[code]` — reads `code` via `useParams<{ code: string }>()`,
no props.

## Entry files

- `group-detail.tsx` — `ModuleDuplicateGroupDetail`
- `index.ts`

## Common edit targets

| Task                                         | Files                                                                                 |
| -------------------------------------------- | ------------------------------------------------------------------------------------- |
| Change what "current members" shows          | `components/members-table/`                                                           |
| Change the trail / history copy              | `components/history-table/` (thin wrapper over `AppendOnlyTrail` from `@/components`) |
| Group-level actions (link/edit/review/close) | `components/group-actions-panel/`                                                     |
| Administrator-only console link              | `components/group-actions-panel/` + `group-detail.constants.ts` (`adminConsoleUrl`)   |
| Edit-title-and-summary form                  | `components/edit-group-modal/`, `group-detail.schema.ts`                              |
| Link-another-complaint form                  | `components/link-member-modal/`                                                       |
| Header line (title, code, status, count)     | `components/group-header/`                                                            |
| Loading/error for members+events             | `components/membership-sections/`                                                     |
| DTO shapes                                   | `group-detail.types.ts`                                                               |
| Endpoints / integration seam                 | `group-detail.api.ts`                                                                 |
| Fixture data (Ward 6 group + closed group)   | `group-detail.fixtures.ts`                                                            |
| Query keys / mutations                       | `group-detail.hooks.ts`                                                               |
| Status/label vocab, reason min-length        | `group-detail.constants.ts`                                                           |

## State ownership

- Server data: React Query — `useGroup` (by `code`), `useGroupMembershipsAndEvents`
  (by the group's opaque `id`, gated on the first query resolving).
- Mutations: `group-detail.hooks.ts` — `useEditGroup`, `useMoveToUnderReview`,
  `useCloseGroup`, `useUnlinkMembership`, `useLinkMember`. All via
  `useAppMutation`; all invalidate the same three keys (`invalidateGroup`).
- Modal open/close: local `useState` in `group-detail.tsx` (`editOpen`,
  `linkOpen`) — two booleans, below the `.store.ts` threshold.
- Administrator flag: `useSessionUser().isSuperuser` from `@/modules/core/auth`.

## The two lookups that matter

- The route only knows the group's **`code`** (`DG-2083-02W5AT`). Every
  nested endpoint (`members/`, `events/`, `close/`, `status/`, and the
  membership-level `unlink/`) is addressed by the opaque **`id`** the first
  response carries. Fetch the group before fetching anything else — see
  `group-detail.api.ts`'s own doc comment.
- Membership rows are keyed on **`membershipId`**, never `complaintId`.
  Re-linking a previously-unlinked complaint creates a **new** membership
  row with a **new** id; the old row stays `unlinked` forever. Any client
  state touching a membership must use `membershipId`.

## Known risks / traps

- **Group auto-promotion is one-directional.** `open → active` happens
  automatically on the first link; unlinking the last member never demotes
  it back. See `linkMemberFixture` / `unlinkMembershipFixture` in
  `group-detail.fixtures.ts`.
- **`split` is a real `GroupStatus` value but this module never sets it.**
  Reopening and splitting are administrator acts performed in the console;
  the controls are absent here, not disabled — see `GroupActionsPanel`.
- **The words "merge" and "delete" (and their conjugations) must not appear
  anywhere in this module** — not in copy, not in a variable name, not in a
  comment. Grep before adding new copy.
- **Closing never touches a membership row.** `closeGroupFixture` only ever
  changes `plan.group.status` — if a future edit makes it touch
  `plan.memberships`, that is the bug this module exists to prevent.

## Do not do

- Do not collapse `MembersTable` and `HistoryTable` into one table with a
  status column — the split is what keeps an unlink from reading as a
  complaint disappearing.
- Do not key any local state, cache entry, or optimistic update on
  `complaintId` for a membership — always `membershipId`.
- Do not render the "Administrator only" panel disabled for non-admins;
  it must be entirely absent.
- Do not fetch in `useEffect` — `useGroup` / `useGroupMembershipsAndEvents`
  own every read.
- Do not import `@/lib/fixtures` outside `group-detail.fixtures.ts`.
