# Communications Tab — AI Map

## Purpose

The Communications tab of the complaint workspace. Renders four independent
feeds for one complaint: internal notes (staff-only), public responses (what
the complainant may read), supplements (what the complainant added, always
transcribed by staff), and feedback (one per complaint, ever).

## Module type

Sub-page of `WorkspaceShell` (a `MultiPageModule`) — mounted as `children` at
`/complaints/[id]/communications`. Not independently routable; the shell
resolves the complaint and renders the tab bar around it.

## Route

`/complaints/[id]/communications` — reads `id` via `useParams()`, same
pattern as `ModuleRegistryEdit`. No props.

## Entry files

- `communications.tsx` — `WorkspaceCommunications`, the tab's root
- `index.ts` — barrel

## The rule this tab exists to enforce

**Every card's add-button sits on its heading row, right-aligned**, not under
the list. A button below a list that may run to twenty rows is one the operator
has to scroll to find, and its position moves with the data. The heading's
supporting line carries the caveat that used to sit beside the button ("no
reason needed"). Feedback's button is still _absent_ rather than disabled once a
record exists — there is nowhere for a second submission to go.

**A response's visibility and its lifecycle are two different fields.**
`status` (`draft → pending_publish → published → revised → archived`) only
ever moves forward. `isPubliclyVisible` is a second, orthogonal axis an
administrator's moderation act can move independently, with no controls for
that act anywhere in this tab. Every visibility chip binds to
`isPubliclyVisible` — see `components/response-list/response-list.tsx`'s
`visibilityChip()`. Binding it to `status` instead is the single most likely
way to show a complainant something that was deliberately withdrawn.

**`published` is reachable only from `pending_publish`.** There is no
publish-from-draft shortcut. Offered actions are derived from `status` via
`RESPONSE_ACTIONS` in `communications.constants.ts` — never hard-coded per
row.

**Publishing sends no message to anyone.** There is no complainant-facing
portal in this release; everything on the public side arrives by phone,
counter, email, or post. See `NO_PORTAL_NOTICE`.

**Feedback is one-per-complaint, forever.** `useFeedback` returning a
non-null record means the "Record feedback" action is **absent**, not
disabled — see `components/feedback-card/feedback-card.tsx`.

**Moderation (hide / reject / restore) is administrator-only and absent
here** — `components/supplement-list` and the response visibility chip are
both read-only on that axis.

## Common edit targets

| Task                                                  | Files                                                              |
| ----------------------------------------------------- | ------------------------------------------------------------------ |
| Data contract for all four feeds                      | `communications.types.ts`                                          |
| Status labels, action-by-status map, empty-state copy | `communications.constants.ts`                                      |
| Validation                                            | `communications.schema.ts`                                         |
| Fixture data (delete once API lands)                  | `communications.fixtures.ts`                                       |
| Fetch/mutation functions                              | `communications.api.ts`                                            |
| Query keys + `useQuery`/`useAppMutation` hooks        | `communications.hooks.ts`                                          |
| Internal notes column                                 | `components/note-list/`, `components/note-composer-modal/`         |
| Public responses column                               | `components/response-list/`, `components/response-composer-modal/` |
| Supplements column                                    | `components/supplement-list/`                                      |
| Feedback card                                         | `components/feedback-card/`                                        |

## State ownership

- All four feeds: React Query, one query key root each (`noteKeys`,
  `responseKeys`, `supplementKeys`, `feedbackKeys` in `communications.hooks.ts`)
  — kept separate so a note mutation can never invalidate the response list.
- Which modal is open, and whether the response modal is composing vs
  correcting: local `useState` in `communications.tsx` — not shared beyond
  this tab.

## Do not do

- Do not bind any chip in `response-list` to `PublicResponse.status`. Bind
  visibility chips to `isPubliclyVisible` only.
- Do not add a publish action to a `draft` response — `RESPONSE_ACTIONS.draft`
  is `["ready"]` only, by design.
- Do not add moderation controls (hide/reject/restore) to `supplement-list`
  or `response-list`. That is an administrator act with no surface here.
- Do not show the "Record feedback" action once `useFeedback` returns a
  record — hide it, don't disable it.
- Do not import from `apps/gunaso/lib/fixtures` outside `communications.fixtures.ts`.
