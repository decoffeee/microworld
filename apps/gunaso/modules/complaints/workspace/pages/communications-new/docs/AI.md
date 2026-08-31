# Record Supplement / Feedback — AI Map

## Purpose

Answers two independent questions on one page: what did the complainant add
(a supplement, transcribed by staff), and what is their verdict on how this
was handled (feedback, captured once, permanently). UC-008.

## Module type

Sub-page of `WorkspaceShell` (a `MultiPageModule`), mounted at the
`communications/new` segment. Not independently routable outside the
workspace, and not one of the seven tab-bar tabs — reached from the
Communications tab, not from the tab bar itself.

## Route

`/complaints/[id]/communications/new`

## Entry files

- `communications-new.tsx` — `WorkspaceCommunicationsNew`
- `index.ts`

## Common edit targets

| Task                                   | Files                             |
| -------------------------------------- | --------------------------------- |
| Form A — supplement fields/copy        | `components/supplement-form/`     |
| Form B — feedback fields/copy          | `components/feedback-form/`       |
| Query keys / reads / mutations         | `communications-new.hooks.ts`     |
| Endpoint seam                          | `communications-new.api.ts`       |
| Fixture data (delete when live)        | `communications-new.fixtures.ts`  |
| Shapes                                 | `communications-new.types.ts`     |
| Copy, channel/satisfaction option data | `communications-new.constants.ts` |
| Validation                             | `communications-new.schema.ts`    |

## State ownership

- Server data: React Query. `useExistingFeedback` (this page's own
  `feedbackKeys.detail(complaintId)`, root `"communications-new-feedback"`)
  gates Form B between the capture form and the read-only view.
  `useComplaint` (from `../../workspace.hooks`) is read for the defensive
  loading fallback only — the shell already fetches it.
- Both forms: `FormWrapper` (two separate instances — see "Rules specific to
  this module"). No Zustand, no local form state outside `FormWrapper`.
- `FeedbackForm`'s confirm-before-submit dialog is local to
  `ConfirmAndSubmitButton` (`modals.openConfirmModal`), not a store.

## Data contract

No backend digest exists yet (`docs/backend/` has no `communications` entry
for gunaso). Proposed endpoints, derived from
`.references/ux-flows/wireframes/supplement-new.html`:

- `POST /api/v1/communications/complaints/{id}/supplements/`
- `GET /api/v1/communications/complaints/{id}/feedback/` — `null` when unset.
- `POST /api/v1/communications/complaints/{id}/feedback/` — refused, not
  merged, if a record already exists.

Run `/sync-api gunaso communications` when a real contract lands; reconcile
`communications-new.types.ts` and `communications-new.api.ts` against it.

## Rules specific to this module

- **Two `FormWrapper` instances, never one form with a mode switch.** A
  supplement and a feedback verdict are different acts with different
  consequences — see each form component's own doc comment.
- **`receivedAt` is the supplement's date, not the typed-at instant.**
  Defaults to today but is rendered prominently, captioned, and meant to be
  changed — see `components/supplement-form`'s doc comment for the Friday
  batch-transcription scenario this exists to prevent.
- **No client-side BS/AD conversion.** `DateInput` captures the AD date only;
  the BS filing date is a server-assigned value, per the same rule
  `@/components/bs-date` documents. Do not add a browser-side BS calendar
  computation to "complete" the dual-date display.
- **`quotedText` has no character limit or clean-up affordance beyond the
  server's own** — verbatim transcription, including complaints about this
  office, is the whole point of Form A.
- **The submit button on both forms binds to `useFormControls().isLoading`**,
  which `FormWrapper` flips via a synchronous ref-guard — this is what makes
  "disable after first press" actually race-proof, not just visually so.
- **Feedback is immutable and singular.** `useExistingFeedback` gates the
  form/read-only split; `recordFeedback` also refuses server-side (fixture:
  throws `"FEEDBACK_ALREADY_RECORDED"`) — both checks are load-bearing, not
  redundant, because the read and the write are separate requests.
- **Recording feedback never touches complaint status.** No status mutation
  is called from `FeedbackForm`, and the neutral note is rendered, not just
  true in the API.
- **This page's query-key roots are deliberately distinct from the sibling
  `pages/communications/` tab's** (`communication-feedback`,
  `communication-supplements`) — see `communications-new.hooks.ts`'s doc
  comment. The two modules were built by concurrent agents against the same
  backend resources; reconciling the key roots into one shared set is a
  follow-up for whoever wires both together, not a fix either builder should
  make solo mid-build.

## Do not do

- Do not fetch in `useEffect` — every read is `useQuery`.
- Do not import `@mantine/*` directly — go through `@peppermint/ui`; icons
  through `@peppermint/ui/icons`.
- Do not add `ModuleErrorBoundary`, page-level padding, or `FormShell` here —
  the first two belong to `WorkspaceShell`; `FormShell` would add a second
  full-page header and does not fit this page's two-forms-on-one-page shape.
- Do not add a leave-confirmation / `hasDirtCheck` to either form — both
  components' doc comments explain why this is a deliberate omission, not a
  gap.
- Do not read from or write into `pages/communications/`'s files — that
  module is owned by a different builder; this page's types, fixtures, and
  query keys are intentionally self-contained until an orchestrator
  reconciles the two.
