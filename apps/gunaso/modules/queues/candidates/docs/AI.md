# Duplicate Candidates Module AI Map

## Purpose

The duplicate-candidate queue — every proposed "these two complaints are the
same incident" pairing, waiting for or already carrying a decision.

## Module type

`ContainedModule`

## Route

`/queues/candidates`

## Entry files

- `candidates.tsx` — `ModuleQueueCandidates`
- `index.ts`

## Why a card list, not a table

Each row is **two complaints plus two decisions**, not one record plus one
action column. `components/candidate-card/CandidateCard.tsx` carries the full
reasoning; do not "simplify" this back into a `DataTableShell` — that shell
constrains one row to one record.

## Card anatomy

The **pair** across the top with the **action menu** at its right end, then one
divider, then everything that describes the pair rather than either complaint.

The two complaints sit **beside each other at exactly equal width**, joined by
an `ArrowsLeftRightIcon`. Equal width is load-bearing: an unequal split reads as
subject-and-detail, which is the wrong thing to say about a proposed pair. The
grid is `minmax(0, 1fr) auto minmax(0, 1fr)` — a bare `1fr` floors at
min-content and lets one long title steal the other side's width. Neither half
is ruled or boxed — the 3px edge belongs on the **card**, separating one
candidate from the next in the stack. A rule between the two complaints would
divide the one thing on this card that belongs together.

Below the divider, as chips on one line: the proposer's match factors, then the
**glance** — already-grouped or not, how far apart the two arrived, and both
channels when they differ — then the score/proposed-by line, then the recorded
decision once there is one.

Acts live in a `RowActionsMenu` (`@peppermint/admin`), not in buttons on the
card: View comparison, and — only while `pending` — link and reject. Hidden-
beats-disabled and destructive-last come from that primitive, so a decided
candidate has _no_ link/reject entry rather than two greyed ones. Do not
hand-roll a menu here and do not put the acts back on the card face.

Depth lives in `components/comparison-modal/`: a field-by-field A vs B table
with the actions in a right-hand column, opened by "View comparison".

Both read `candidates.utils.ts` (`buildComparisonGlance` /
`buildComparisonRows`), so the card's preview can never contradict the table.
Add a comparable field there, not in either component. Agreement is marked
**only** where agreeing is evidence (a shared duplicate group); matching
channels or dates are coincidences and must not get a "match" flag.

Both modal buttons re-enter the card's own confirms, so the reason floor and
the link consequence copy exist once. Nothing in the modal decides directly.

## Common edit targets

| Task                                      | Files                                                        |
| ----------------------------------------- | ------------------------------------------------------------ |
| Card layout (pair, chips, score)          | `components/candidate-card/CandidateCard.tsx`, `.module.css` |
| Which acts the menu offers                | `components/candidate-card/CandidateCard.tsx` (`actions`)    |
| Comparison fields, order, "match" marking | `candidates.utils.ts` (`buildComparisonRows`)                |
| What the card's glance previews           | `candidates.utils.ts` (`buildComparisonGlance`)              |
| Link / reject copy and confirm dialogues  | `components/candidate-card/CandidateCard.tsx`                |
| Match-factor vocabulary                   | `candidates.constants.ts` (`MATCH_FACTOR_LABELS`)            |
| Add/edit fixture pairs                    | `candidates.fixtures.ts`                                     |
| Query keys, accept/reject mutations       | `candidates.hooks.ts`                                        |
| DTO shapes, endpoints                     | `candidates.types.ts`, `candidates.api.ts`                   |
| Empty / loading / error states            | `candidates.tsx` (`CandidateList`)                           |

## Data flow

- `useDuplicateCandidates()` — `GET /api/v1/duplicates/candidates/`, one flat
  list (pending and decided candidates together — decided ones are not a
  separate view, see `CandidateCard`'s read-only branch).
- `useAcceptCandidate()` — `POST .../{id}/accept/`. Plain `modals.openConfirmModal`
  (link is reversible — unlinking later keeps the row, it does not remove it).
- `useRejectCandidate()` — `POST .../{id}/reject/`. `openReasonConfirmModal`,
  10-character reason floor (`REJECT_REASON_MIN_LENGTH`).
- All three invalidate `candidateKeys.lists()`.

## Vocabulary this module enforces

Never write "merge" or "delete" anywhere in this module — UC-009 is explicit
that accepting **links** two complaints; each keeps its own Complaint ID,
complainant, attachments, timeline and tracking credential. Say "link" /
"unlink" and "linked" / "unlinked", never "merged" or "removed".

The match score is a **colleague's hint that travelled with their proposal**,
never restated as this system's verdict. This is carried entirely by the card
copy — "proposed by", "score N" — and the doc comment above
`ModuleQueueCandidates`. There is deliberately no standing banner above the
list saying so; do not reintroduce one.

## Known risks / things to check before editing

- **Directional uniqueness.** A→B and B→A may both be legitimately `pending`
  at once (`.references/ux-flows/diagrams/uc-009-duplicates/states.md`). Do
  not add client-side deduping on `{complaintA, complaintB}` as an unordered
  pair — see the comment in `candidates.fixtures.ts` and `candidates.hooks.ts`.
- **Any complaint status may appear here**, including `draft` and any
  withdrawn/closed state — `CandidateCard`'s `CandidateSide` and the modal's
  `ComparisonHead` must both keep rendering "Draft — no public ID yet" rather
  than assuming a public ID, and the comparison's "Registered" row must keep
  its "Not registered" fallback (`registeredAtLabel` is `null` for a draft).
- **In-memory fixture state.** `acceptCandidateFixture` / `rejectCandidateFixture`
  mutate `candidates.fixtures.ts`'s own module-level array so a decision
  survives the query invalidation that follows it, for the browser session
  only. This disappears the moment `candidates.api.ts` is pointed at a real
  endpoint — see that file's "Going live" section.
- **No backend contract yet.** `docs/backend/` has no `duplicates` digest;
  `candidates.types.ts` is this module's proposal, derived from the UC-009
  state diagrams and the queue wireframe, not a synced contract. Run
  `/sync-api gunaso duplicates` when one lands and reconcile
  `candidates.api.ts` + `candidates.types.ts` against it.

## Do not do

- Do not turn this into a `DataTableShell` — see "Why a card list" above.
- Do not re-prompt a decided candidate. On the card that means the menu's
  `link` / `reject` entries stay `hidden` once `decision !== "pending"`, with
  `CandidateDecision` reporting who decided and why. The modal's
  `ComparisonDecision` mirrors it; both move together.
- Do not fetch or mutate outside `candidates.hooks.ts` / `candidates.api.ts`.
- Do not import `@/lib/fixtures` outside `candidates.fixtures.ts`.
