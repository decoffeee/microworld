# Classification tab — AI map

**The question:** what kind of matter is this, where did it happen, and how
urgently and carefully must it be handled?

Route: `/complaints/[id]/classification`. Entry: `WorkspaceClassification` in
`classification.tsx`, mounted by the `complaints/[id]` segment layout
(`../../workspace.layout.tsx`) inside `WorkspaceShell`'s tab content. Source:
UC-004 (assign) and UC-005 (review/finalize) in
`.references/ux-flows/use-cases.md`; wireframe:
`.references/ux-flows/wireframes/workspace-classification.html`.

| File                          | Role                                                                                                     |
| ----------------------------- | -------------------------------------------------------------------------------------------------------- |
| `classification.tsx`          | `WorkspaceClassification` — states, layout, the submit-row gating logic                                  |
| `classification.api.ts`       | **the integration seam** — read before wiring a real endpoint                                            |
| `classification.fixtures.ts`  | dummy data; session-only `Map`; delete when the endpoint lands                                           |
| `classification.hooks.ts`     | `classificationKeys` / `vocabularyKeys` + record + vocabulary reads + `useAppMutation` for assign/revise |
| `classification.constants.ts` | priority/sensitivity vocabulary, field labels, blank form, lifecycle banner text                         |
| `classification.types.ts`     | `ClassificationRecord`, `ClassificationContent`, form values split                                       |
| `classification.schema.ts`    | Zod — vocabulary ids required, dates `YYYY-MM-DD`, AD not in the future                                  |
| `classification.utils.ts`     | `getNepalTodayAd`, `vocabularySelectData`, `childrenOf` (cascade filter)                                 |
| `components/`                 | `ClassificationFormFields`, `SettingRow`, `ClassificationReferencePanel`                                 |

Layout is the same three columns Overview uses: **two for the settings, one for
everything you read while deciding** — the classified/unclassified alert, the
stage list, what was reported, and the change trail.

**The stages appear here without their move buttons.** `ComplaintStages` from
`../../components/complaint-pipeline` is the read-only half of that vocabulary;
`StagePanel` on Overview is the same list wrapped in levers. On this tab the
thing that advances the stage _is_ the form on the left, and a second control in
the rail would be two ways to do one job.

## It is a settings list, not a form

Name on the left, value on the right, one per divided row, grouped into four
bordered panels (what it is · where · when · how it is handled).

Nobody fills a classification in once, top to bottom, from a blank page. It is a
set of decisions about a record that mostly already has values, revisited one at
a time — usually because exactly one is wrong. A stacked form makes every visit a
pass over eleven labelled boxes; this lets the eye run down the left column, stop
at the line that is wrong, and change only that.

**Every control carries an `aria-label` and no `label` prop.** The name in the
row is the only one drawn, so it has to be the one a screen reader hears. That
is the cost of the layout and it is paid at each call site on purpose — see
`SettingRow`'s doc. A control added here without an `aria-label` is unnamed to
assistive tech; that is a correctness bug, not a lint nit.

**Incident location is the one long control** (`Textarea`, `minRows={5}`).
Everything else is a choice from a list or a short string; that field is a
sentence someone writes, and a single-line box tells them to write less than they
should.

The submit button reads **"Update classification"** in both cases. The first
submit is still the one-way act it always was — the confirm modal spells it out
and the line under the button says so before it is pressed — but the button names
what the operator is doing, not which of two endpoints it happens to hit. The
modal keeps its own "Assign classification" wording, because that modal exists
precisely to say _this one is the first, and it cannot be undone_.

## Read this before touching the file

**A 404 on the record GET means "unclassified," not broken.** `useClassification`
throws `ClassificationNotFoundError` for a complaint with no classification
yet — a real, expected state (UC-004). `classification.tsx` branches on the
error's `name`, exactly as `WorkspaceShell` branches on `ComplaintNotFoundError`,
and renders the **assign** form, never a failure panel, for that case.

**Assigning is one-way.** The first submit on an unclassified complaint moves
the complaint from `registered` to `under_classification`
(`assignClassificationFixture` mutates the seed complaint object directly —
same pattern as `registry.fixtures.ts`'s `registerComplaintFixture`) and
there is no un-classify endpoint anywhere in this app. `confirmFirstAssignment`
in `classification.tsx` warns before that specific call, and only that call.

**Municipality and ward are free text; everything else classifiable is a
vocabulary id.** Nepal's 753 local units are not curated in this system —
see the note rendered between the two field groups in
`ClassificationFormFields`, and `classification.types.ts`'s doc comment on
`ClassificationContent`.

**Priority and sensitivity need a reason only to _change_.** Setting either
for the first time needs none. Changing either on an already-classified
record opens `openReasonConfirmModal` before the mutation fires — see
`requireChangeReason` in `classification.tsx`.

**Only the fields that actually changed write a revision row.**
`diffContent` in `classification.fixtures.ts` compares stored vs. submitted
values field by field; a resubmitted value already on record produces
nothing. `reason` is attached only to `priority`/`sensitivity` rows.

**Neither review nor finalize moves the complaint's own `status`.** They move
only `ClassificationRecord.lifecycleStatus`
(`provisional → reviewed → finalized`, and `finalized → revised` on a later
edit). `reviewClassification` / `finalizeClassification` exist in
`classification.api.ts` for a future review-queue screen; this tab does not
render buttons for them — only Assign and Skip are on this page, per the
wireframe.

**The submit row bypasses `FormWrapper`'s `finalSubmitFn` on purpose.**
`useAssignClassification` / `useReviseClassification` already notify via
`useAppMutation`; routing through `finalSubmitFn` too would double the
notification on failure. `ClassificationSubmitRow` calls the mutations
directly instead, the same shape `WorkspaceOverview`'s `handleMove` uses.

## Do not

- Do not add a municipality/ward `Select` — there is no vocabulary to back one.
- Do not let a subcategory or district survive its parent's change — clear it
  (`ClassificationFormFields`'s `onChange` handlers already do).
- Do not compute "today" from `new Date()` directly — use `getNepalTodayAd()`.
- Do not wire Assign/Revise through `finalSubmitFn`.
- Do not render a review/finalize action here; that lifecycle belongs to a
  different screen even though the endpoints already exist.
