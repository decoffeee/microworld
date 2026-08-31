# Registry — AI map

**The question:** which complaint am I looking for, and what state is it in?

A **`MultiPageModule`** — the list on `DataTableShell`, plus two form routes on
`FormWrapper` + `FormShell`.

| Route                 | Page           | Answers                                   |
| --------------------- | -------------- | ----------------------------------------- |
| `/registry`           | `registry.tsx` | which complaint, and what state?          |
| `/registry/new`       | `pages/new/`   | what was reported, and from where?        |
| `/registry/[id]/edit` | `pages/edit/`  | is this right, and ready to be permanent? |

**There is no `/admin` prefix.** That belongs to the future administrator
console, which is a separate app.

Source of truth: UC-003 (list) and UC-002 (capture and register) in
`.references/ux-flows/use-cases.md`, with their diagrams under
`.references/ux-flows/diagrams/`. The lifecycle comes from
`uc-013-drive-to-closure/states.md`.

| File                    | Role                                                             |
| ----------------------- | ---------------------------------------------------------------- |
| `registry.tsx`          | `ModuleRegistry` — the shell call and the status tabs            |
| `registry.api.ts`       | **the integration seam** — read this before wiring an API        |
| `registry.fixtures.ts`  | the dummy rows; delete it when the endpoint lands                |
| `registry.hooks.ts`     | `registryKeys` + the `QueryParams` → endpoint-params translation |
| `registry.columns.tsx`  | the six decision columns, the row levers, and their filters      |
| `registry.constants.ts` | status/channel/identity vocabulary, channel glyphs, the tab set  |
| `registry.types.ts`     | `Complaint`, the ten statuses, list params, form values          |
| `registry.schema.ts`    | Zod, incl. the anonymous-carries-identity refusal                |
| `pages/new/`            | draft capture — creates, never registers                         |
| `pages/edit/`           | draft edit, the register flow, and the frozen state              |
| `components/`           | shared fieldsets, credential reveal, register action             |

## What the list page is made of

Everything but the columns comes from `DataTableShell`. The module adds no
chrome of its own — no filter card, no header, no pagination — because the shell
already owns all of it. What the module decides is the vocabulary and the four
calls below.

**Status tabs, not ten.** `TAB_STATUSES` picks the five working states — `draft`
first, then the lifecycle order — and the other five stay reachable through the
status filter. Draft earns a tab because it is the only state owed work by the
operator, and a draft is absent from every fiscal-year view (it has no
registration date), so without a tab it is easy to lose. One tab per status would put ten
segments on the row and charge a decision on every glance (DESIGN.md §1.6). Each
tab carries a `filter`, never a `forceFilter`, so switching one is a query
parameter and the count and pagination stay true.

**Search carries its scope.** `SEARCH_SCOPE_LABEL` fills the shell's
`searchScopeLabel`, so the box reads "Searches the complaint ID and title only"
and the no-results state repeats it. UC-003 requires this to be permanent rather
than confessed in an empty state: someone who types a complainant's phone number
gets silence, and has to be able to see why. **Identity is deliberately
unsearchable** — do not add it to the search, whatever a future ticket asks.

**No row selection.** `disableActions` turns off the checkbox column and the bulk
bar. UC-003 defines no bulk operation and UC-009 is explicit that nothing is ever
merged or deleted, so a checkbox would be a lever leading nowhere.

**No row-level `onClick`, either.** A registered row's target is its title, a
real `Anchor` — middle-click, hover preview and keyboard focus all work, which a
row `onClick` would not give. A **draft's title is not a link at all**: it used
to open the edit form, which meant an ordinary click on a row someone was only
reading dropped them into an editor.

**Two levers per row, on the right.** Explicit `ActionIcon` links, derived from
state and _absent_ rather than disabled where they do not apply — registered
rows get "Open the workspace" and "Open the classification tab", drafts get
"Edit this draft" and "Register this draft" (both the same screen, reached for
two reasons; the register panel lives below that form). Icons rather than the
framework's `rowActionsColumn` ⋮ menu, because two acts do not earn a menu.

**Status is a control, not a badge — and it is the whole cell.** The Status
cell renders `ComplaintStatusMenu` (`@/components`) with `fill`, which makes the
`Button` the cell itself: full column width, full row height, square corners,
tinted `light` in the status's own tone, with the tone dot and the word together
at the left edge and the caret pushed to the right. Never a pill, because DESIGN.md §1.9
forbids a lever wearing the shape this system reserves for a fact — and a solid
tinted block, which nothing else in the table is, says "press me" at a glance
while turning the column into a colour band readable straight down. The column
sets `cellsStyle: () => ({ padding: 0 })`; without that the block stops short of
the row's edges. The tint is `light` rather than solid so ten saturated blocks
do not shout over the titles beside them, and the label keeps full contrast —
colour is never the only carrier. Its items come from `complaintMovesFor` in the
workspace's constants, so a status this row cannot legally reach is structurally
unable to appear, forwarding-owned statuses never appear at all, and a move out
of `resolved`/`closed` still demands a ten-character reason. A draft's only item
is a link to the register screen — nothing irreversible happens from a table row.

**Channel carries a glyph.** `CHANNEL_ICONS` sits beside `CHANNEL_LABELS` in
`registry.constants.ts` — one map, so a complaint cannot arrive by one channel
on the list and another on the Overview fact tile. Nine channel names are close
enough in length and shape ("Web form", "Walk-in", "Referral") that the eye
reads each one; a distinct silhouette settles it a beat sooner. **Glyph _and_
label, never the glyph alone** — the icon is `aria-hidden`, and the word is what
a screen reader gets. `other` is a question mark on purpose: it means "we did
not record how this arrived", and a neutral glyph would hide that.

**Every cell is the same height.** Stacked cells render into `CellLines`, a fixed
`mih={30}` box that both the present and absent branches use, so a draft row and
a registered row line up. A table whose row height changes with state makes the
eye re-find each column on every row.

## Registering — read this before touching `pages/edit/`

Register is the one irreversible act in the module. It mints the public ID,
freezes the narrative, and discloses a tracking credential **that no endpoint
can ever produce again**. Everything about the flow follows from that:

- The confirmation lists consequences rather than asking "are you sure?" — the
  latter defends against neither a slip nor a mistake (DESIGN.md §1.10).
- Register is unavailable while the form is dirty. Registering freezes what the
  _server_ holds, and an operator with unsaved edits on screen would assume
  those were included.
- `CredentialReveal` has no close button, no backdrop dismiss, no Escape, and an
  inert `onClose`. The only exit is an explicit "I have recorded it" checkbox.
  This friction is the feature; do not soften it.
- The credential lives in component state and **nowhere else** — never
  persisted, never logged, never in a URL.

Three failures must stay distinguishable, and **none of them is a retry**:
`already_registered` (the credential went to whoever got there first),
`rate_limited` (60/h; the draft is untouched), and a timeout — which says
nothing about whether it succeeded, so it is re-read and escalated, never
retried. `handleRegisterFailure` in `pages/edit/` owns this.

## After registration the content is frozen

Only the staff summary is still accepted. `pages/edit/` reads `isRegistered`
rather than inferring from `status`, renders every other field read-only, and
narrows the PATCH body to `{ staffSummary }` — sending the whole object would be
rejected wholesale.

## The form is three sections, not a stepper — and not boxes

`FormShell` supports a stepper; this form deliberately does not use one. The
operator transcribes while a complainant talks, in whatever order the story
comes out, so demanding the channel before the narrative would fight the task.
Sections group; they do not sequence.

They are `FormSection` (label + rule), not `Fieldset`. A box around each group
would stack its own padding inside the shell's and spend attention on chrome
that proximity already provides (DESIGN.md §1.2). The outer `Stack` uses
`gap="xl"` against the sections' internal `"md"` — that difference is the only
thing separating one group from the next, so do not flatten it.

Anonymous **disables** the personal block rather than hiding it, with an
explanation. A hidden block teaches nothing to the operator who picked Anonymous
by mistake. The same rule is enforced twice on purpose — in the Zod
`superRefine` and by the server (`COMPLAINTS_IDENTITY_MODE_INVALID`) — so the
operator learns it at the keyboard instead of after a round trip.

## The two things a draft breaks

A draft has **no public ID** and **no registration date**, and both columns render
an em dash rather than a placeholder. No ID is minted until registration
(UC-002), and rendering something ID-shaped would be a lie the dictation-safe
format cannot afford. The fixture list leads with a draft for this reason — it is
the row most likely to break a column that assumes the fields are present.

A draft's title is plain text, not a link: there is no workspace for a complaint
that was never registered, and the edit screen is reached from the row's icons.

## Filters take one value each

UC-003: the enum filters accept a single value; a multi-status view is several
requests merged on the client. `toComplaintListParams` in `registry.hooks.ts`
reads every filter as one string and is the only place that knows the endpoint's
parameter names. Do not "improve" it into emitting lists.

Fiscal year filters on _registration_ time, so drafts vanish from any fiscal-year
view. That is the backend's behaviour, not a bug to paper over.

## Status vocabulary diverges from the dashboard — on purpose

`ComplaintStatus` here has ten values from the UC-013 state diagram.
`GrievanceStatus` in `modules/core/dashboard` has six and does not match
(`in-review`, `unclassified`). The dashboard's set is a frontend proposal written
before the lifecycle diagram was read; this one is derived from it.

There is, however, exactly **one** status→colour map for complaints:
`COMPLAINT_TONES` in `@/components/complaint-status-chip`. This module used to
carry a second one that disagreed with it on six of the ten statuses; it is gone.
Do not reintroduce a local colour map here.

**Do not merge them by editing this file to match the dashboard.** When the
backend contract arrives, run `/sync-api gunaso registry`, reconcile both against
it, and lift the shared type somewhere both can import.

## Wiring the real API

`registry.api.ts` holds five real functions whose bodies return fixtures — list,
get, create, patch, register. Unlike the dashboard, this **is** a REST
collection, so `createResourceApi` applies to the first four and
should replace the file rather than sit beside it — it brings the
`meta.count → total` remap and DRF `ordering` with it. Swap the body, delete
`registry.fixtures.ts`, and nothing above it moves. `register` is a custom
action, not part of that surface — keep it a hand-written call.

The fixture keeps drafts in a module-level `Map`, which lives for one session
and dies on reload. That is deliberate: it is not persistence and must not be
built on.

## Output-contract states

| State             | Where it lives                                                               |
| ----------------- | ---------------------------------------------------------------------------- |
| Loading           | shell — `fetching` on the table                                              |
| Empty             | shell — "Nothing here yet"                                                   |
| No-results        | shell — distinct copy, repeats the search scope, offers Clear filters        |
| Request-failed    | shell empty-state error variant; `ModuleErrorBoundary` catches render throws |
| Permission-denied | **N/A** until `lib/api.ts` gains auth callbacks                              |
| Read-only         | a row with no legal move renders the plain chip instead of the status button |
| Pending mutation  | the status button shows a loader while its move is in flight                 |
| Conflicting edits | the move's own error notification, via `useAppMutation`                      |
| Archived          | **N/A** — a soft-deleted complaint never appears in the list                 |

## Do not

- Do not add identity or description to the search scope.
- Do not add a bulk action bar; there is no bulk operation on a complaint.
- Do not render a placeholder public ID for a draft.
- Do not turn the tab filters into `forceFilter` — it would desync the count.
- Do not build a mock API; the seam is `registry.api.ts`.
- Do not add a "save and register" shortcut — UC-002 puts review between them.
- Do not make the credential reveal dismissible, and never persist or log the
  credential.
- Do not retry a failed register. Re-read the complaint instead.
- Do not turn the form into a stepper.
- Do not add a local status colour map; `COMPLAINT_TONES` is the only one.
- Do not build the status menu's options from the `ComplaintStatus` enum.
- Do not register a complaint from a table row — the one-time tracking credential
  must be recorded on a screen the operator is not about to click away from.
