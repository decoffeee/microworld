# Decision — The Mintwater build path

**Status:** proposed 2026-09-06, awaiting the user's go.
**Scope:** every Mintwater module, sub-module and page in mojito-app, from the
Mintwater document set in the repo-root `docs/` (Module Map M10, UX
Specification Part C screens C1–C32, Frontend Implementation flows 1–7) and
the confirmed direction in `../design/`.

This is the order, the shape of each module, and the gate at each step. It is
not the requirements document — each phase produces one through
`/design-decisions` → `mint-requirements-tuner` before its builders start.

---

## 1. Principles that hold for every phase

1. **Components before screens.** The laws live in the atoms (L2, L3). A
   screen assembled from `DenominatorPair` and `Figure` cannot render a
   percentage without its `n`; one assembled from markup will within a month.
2. **Fixture-backed seams, as today.** Every module ships `*.api.ts` with real
   signatures and stubbed bodies, `*.fixtures.ts` as the stand-in server, and a
   proposed contract in `docs/api-contracts/<module>.md`. Going live is
   `/sync-api` per domain. Nothing above the API file knows the data is fake.
3. **One module per object.** Watch, Case, Dataset, Story, Narrative,
   Conversation, Actor, Finding, Report — one folder each under
   `modules/core/`, `MultiPageModule` unless stated. Sub-surfaces (Flow, Record)
   nest inside their parent module's `pages/`.
4. **The rail is objects, not roles.** Rows are renamed to the Mintwater
   vocabulary in Phase 1 (§3); role only sets the landing page and default sorts.
5. **Every phase:** `.todo` checkboxes → build → `pnpm format && check-types &&
lint && build --filter mojito-app` → `/design-check` on the new surfaces →
   commit in repo format → the review ask → fixes → merge to `main` and push.
6. **Parallel dispatch** inside a phase for sibling modules (`module-builder`
   per folder); the orchestrator owns barrels, `app/` routes, the parent AI
   map, the `.todo`, fixes and git.
7. **Every view is a URL.** Filters, sort, window and drawer target are search
   params from the first commit — never component state that cannot be shared.
8. **The five "no data" states** (`../design/DESIGN.md`) are enumerated in each
   module's requirements before a single happy-path component is written.

---

## 2. Module map

| Module folder             | Type      | Routes                                                                                     | Screens                                                                                     | Rail row                                      | Primitives                                                                                | Depends on                                  |
| ------------------------- | --------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------- |
| `_shared` (not a module)  | —         | —                                                                                          | vocabulary: stance, claim tiers, confidence, carrier ladder, source class, collection state | —                                             | —                                                                                         | —                                           |
| `components/` (app level) | —         | —                                                                                          | UX Spec B1–B2 atoms and molecules                                                           | —                                             | bit language                                                                              | design tokens ✔                             |
| `layouts/admin-layout`    | —         | —                                                                                          | context bar, evidence drawer host, ⌘K, hotkeys                                              | —                                             | `AdminShell`, `Drawer`, `Spotlight`, `useHotkeys`                                         | components                                  |
| `brief` → **Today**       | Contained | `/`                                                                                        | C1                                                                                          | Brief → **Today**                             | bit atoms                                                                                 | shell                                       |
| `evidence`                | Contained | `/evidence`                                                                                | C21                                                                                         | Search → **Evidence**                         | `DataTableShell`-style results, ledger panel                                              | shell                                       |
| `conversations`           | MultiPage | `/conversations`, `/conversations/[id]`                                                    | C11, C12                                                                                    | new row **Conversations** (loop block)        | `DataTableShell`, `SegmentedControl`, virtualised tree, `FilterRail`, `CorrectionPopover` | stories (a conversation belongs to a story) |
| `findings`                | MultiPage | `/findings`, `/findings/[id]`                                                              | C16, C17                                                                                    | new row **Findings** (analysis block)         | `DataTableShell`, `AlternativeExplanationBlock`                                           | conversations                               |
| `stories` (reshape)       | MultiPage | `/stories`, `/stories/[id]`, `/stories/[id]/flow`                                          | C7, C8, C15                                                                                 | Stories                                       | `Figure` lead, `TimelineStrip`, outlet groups                                             | evidence                                    |
| `watches` (reshape)       | MultiPage | `/watches` ×4                                                                              | C2, C3, C26 (subject setup as the form, `ProposalRow`)                                      | Watches                                       | `FormShell`, `TripwireMeter`, velocity `StepChart`                                        | components                                  |
| `alerts`                  | MultiPage | `/alerts`, `/alerts/rules`, `/alerts/rules/[id]`                                           | C24, C28                                                                                    | Signals → **Alerts**                          | `DataTableShell`, `TripwireMeter`, `FormShell` with history preview                       | watches                                     |
| `cases`                   | MultiPage | `/cases`, `/cases/new`, `/cases/[id]`, `/cases/[id]/edit`                                  | C4, C5, C6                                                                                  | new row **Cases** (subjects block)            | `DataTableShell`, `FormShell`, two-column verified/unverified, `TimelineStrip`            | watches, stories, findings                  |
| `narratives`              | MultiPage | `/narratives`, `/narratives/[id]`                                                          | C9, C10                                                                                     | Narratives                                    | board with drag-merge / inline rename, `NarrativeCard`, `MomentumSparkline`               | stories                                     |
| `actors`                  | MultiPage | `/actors`, `/actors/[id]`                                                                  | C13, C14                                                                                    | Entities → **Actors**                         | `DataTableShell` (default sort lead-time), `CarrierBadge`                                 | narratives                                  |
| `datasets`                | MultiPage | `/datasets`, `/datasets/[id]`, `/datasets/[id]/records/[recordId]`                         | C18, C19, C20                                                                               | new row **Datasets** (new block **Data**)     | virtualised `DatasetTable`, `ContradictionFlag`, export                                   | evidence                                    |
| `reports`                 | MultiPage | `/reports`, `/reports/[id]`                                                                | C22                                                                                         | Assessments → **Reports**                     | `ReportOutline`, `GapMarker`, export                                                      | findings, narratives, cases                 |
| `ask`                     | Contained | `/ask`                                                                                     | C23                                                                                         | new row **Ask** (loop block)                  | prose with `Figure`/`ClaimChip`, constructed-view links                                   | evidence + every object route               |
| `predictions`             | MultiPage | `/predictions`, `/predictions/[id]`                                                        | forecast ledger (Module Map M9.8, no C-number)                                              | Predictions                                   | `DataTableShell`, `ConfidenceBand`, resolve action                                        | cases                                       |
| `setup`                   | MultiPage | `/setup`, `/setup/sources`, `/setup/sources/[id]`, `/setup/knowledge-pack`, `/setup/users` | C25, C27, C29, C30                                                                          | Sources + Coverage fold in; new row **Setup** | `DataTableShell`, `FormShell`, `ProposalRow`, completeness meter                          | alerts (rules live at `/alerts/rules`)      |
| `coverage`                | Contained | `/coverage`                                                                                | the ledger view (M1.9, M1.10)                                                               | Coverage                                      | `DataTableShell`, `CollectionStatusLine`                                                  | evidence                                    |
| shell overlay             | —         | —                                                                                          | C31 ⌘K                                                                                      | —                                             | `Spotlight`                                                                               | shell                                       |
| `auth`                    | exists    | `/sign-in`, `/forgot-password`                                                             | C32 (+ workspace switcher later)                                                            | —                                             | —                                                                                         | —                                           |

Mobile (UX Spec D5): Today, Alerts, a story summary and a finding summary
render read-only below `sm`; every other module renders a one-sentence
"not available on this width" state. Built in the last phase, not per module.

---

## 3. The rail after Phase 1

```
(loop)      Today · Stories · Conversations · Alerts · Evidence · Ask
Analysis    Findings · Narratives · Reports · Predictions
Subjects    Watches · Cases · Actors
Provenance  Coverage · Setup
```

Renames: Brief → Today, Signals → Alerts, Search → Evidence, Assessments →
Reports, Entities → Actors. Sources moves under Setup (`/setup/sources`) and
its rail row goes. Every row links to a live route by the end of Phase 10;
until then `MaybeLink` keeps the ones that do not exist as text, as today.

---

## 4. Phases

Gate = what must be true before the phase is committed. Order follows UX Spec
E2: the check screen before the thesis screen, so the evidence chain is real
from the start and never retrofitted.

### Phase 0 — Atoms and molecules (`components/`, `_shared`, `lib/format`)

Build, in the bit language, with every state drawn (unresolvable figure,
insufficient confidence, pending chip, deleted node): `Figure` evidence
binding · `DenominatorPair` · `ClaimChip` · `ConfidenceBand` · `StanceChip`
`EmotionChip` `SpeechActChip` · `CarrierBadge` · `ScriptToggle` · `SourceStamp`
· `GapMarker` · `TripwireMeter` · `StanceStrip` (replaces `BitSplit` on Brief,
Stories, Watches) · `MomentumSparkline` (= `BitSpark` + direction word) ·
`CollectionStatusLine` · `DegradedBand` · `QuietBlock` · `FindingBand` ·
`SortOrderToggle` · `FilterRail` · `ChangeCard` · `CorrectionPopover` ·
`ContradictionFlag` · `CopyWithProvenance` · `NarrativeCard` · `ProposalRow`.
Grapheme-safe truncation and `lang` helpers in `lib/format`.
**Gate:** no `BitSplit` import remains; `DenominatorPair` has no percent-only
API; a `Figure` without `evidenceRef` throws in dev; `docs/components/` has one
page per atom; UX Spec E3 checks 2, 3, 4, 5, 7, 8 pass by construction.

### Phase 1 — Shell

Context bar wrapper (`layouts/`), evidence drawer host + a small store for
"open evidence for ref X" from anywhere, ⌘K `Spotlight` on the shell's search
slot, `useHotkeys` model with the input guard and the `?` sheet, rail renames,
"copy view" on every page, data-as-of in the bar.
**Gate:** every `Figure` on the three existing pages opens the drawer and
`Esc` returns focus; `g t` / `g w` work; the rail matches §3.

### Phase 2 — Evidence (`evidence`)

Query bar (text · entity · date · source · platform · language · script, all
URL params) · results with `SourceStamp` and enrichment chips · the ledger
panel permanently beside results · the five no-results states · item drawer.
**Gate:** "no results" never renders alone; E3 check 6 and 12.

### Phase 3 — Conversations (`conversations`)

List sorted by post–comment divergence; detail with `FindingBand` before data,
`SortOrderToggle` with the persistent delta line, `ThreadTree` virtualised and
collapsed to top level, depth-capped at 3 with "continue thread", `FilterRail`
with the live `n` echo, chips correctable in place, deleted-since-collection
nodes struck, partial/sampled method line at the top, keyboard `j k o t c e 1–5`.
**Gate:** filtering recomputes the band and announces the new `n` to a live
region; the tree is never flat; the thread renders 3,000 fixture nodes without
jank.

### Phase 4 — Findings (`findings`)

List; detail in the fixed order — classification + `ConfidenceBand`,
indicators each against baseline, the alternative explanation at equal weight,
what would change this, the cluster as an aggregate count — and the below-floor
sentence.
**Gate:** E3 checks 5, 8, 10; the string "bot" is absent from the module;
no navigation exists from a cluster to a profile.

### Phase 5 — Today (`brief` reshape)

Hero sentence with the Doto count · `ChangeCard` ×0–5 with the overflow card ·
`QuietBlock` at equal weight · watch chips with tripwire distance · status line
· first-run and degraded states · `j k Enter x`.
**Gate:** E3 check 1; the quiet state is the primary state, not an empty one;
the five-card cap is a constant, not a prop.

— **shippable fact-check product** —

### Phase 6 — Story, Watch, Alerts (three builders in parallel)

`stories`: `independent_sources` as the lead figure, mentions muted, pickup
timeline, outlet groups by source class with aggregators and mirrors collapsed,
linked conversations/narratives/actors, `/stories/[id]/flow` (C15, timeline
first, node-link only as a promotion). `watches`: overview with velocity vs
baseline band (volume behind a toggle), tripwires, narrative strip, coverage,
recent changes, the insufficient-baseline band; subject setup as `ProposalRow`s.
`alerts`: inbox, quiet state with tripwire distances, dismiss-with-reason,
"open a case from this?", rules with the fired-N-times preview, throttle and
quiet hours.
**Gate:** E3 checks 1, 9; the alert → case offer exists before `cases` does
(it links to Phase 7's route through `MaybeLink`).

### Phase 7 — Cases (`cases`)

List (live / frozen / archived), setup with the non-dismissible baseline-freeze
notice, overview with verified and reported-unverified as two columns,
timeline, narratives, findings summary, open questions, report status;
frozen/archived read-only with the model-versions banner. Flow 5 end to end.
**Gate:** E3 check 13 — creation writes a frozen baseline timestamp and no
path applies one retroactively.

### Phase 8 — Narratives, Actors (two builders in parallel), Flow promotion

`narratives`: board sorted momentum × risk with drag-merge, drag-reorder,
inline rename, split, manual creation; detail with lifecycle chart, carriers,
counter-narrative side by side, evidence list, recurrence panel; a narrative
below the evidence threshold does not render. `actors`: list default-sorted by
origination lead-time (not configurable away as the initial state), watchlist
action; detail with introduced-timeline, narratives carried, audience overlap.
**Gate:** volume is not a sort option on the board; the actors default sort is
a constant; no private-account path exists.

### Phase 9 — Datasets (`datasets`)

List; dataset with table-first and chart-as-toggle, column filters, virtualised
sticky-header `DatasetTable`, per-cell provenance, `ContradictionFlag`,
compliance flag on sensitive record types, export from selection with
provenance columns; record detail with per-field sources and the resolution
rule.
**Gate:** the chart is never the default view; every export carries its ledger
block (E3 check 15).

### Phase 10 — Reports, Ask, Predictions, Setup, Coverage (parallel builders)

`reports`: outline with fill status, machine sections pre-filled, judgement
sections as labelled holes, limitations auto-filled and not deletable,
`GapMarker`s with no clean view, export freezing model versions. `ask`: input,
answer with inline figures and chips, constructed-view links, cannot-answer as
a first-class response, session history. `predictions`: the forecast ledger
with resolve and a calibration figure. `setup`: hub with completeness,
sources registry, knowledge pack, users and roles. `coverage`: the ledger.
**Gate:** E3 checks 11, 14, 15; every rail row is a live route.

### Phase 11 — Mobile, print, telemetry

The read-only mobile set below `sm`; print styles that drop the drawer and
keep degraded bands; export ledger block; in-install telemetry for the metrics
in UX Spec D10 (evidence-drawer usage above all).

---

## 5. What each phase costs and what it needs from you

| Phase | Builders        | Your calls before it starts                                                  |
| ----- | --------------- | ---------------------------------------------------------------------------- |
| 0     | 1–2             | none — the atoms are specified                                               |
| 1     | 1               | rail renames (§3)                                                            |
| 2     | 1               | none                                                                         |
| 3     | 1               | thread summarisation ceiling stays open; fixtures at 3,000 nodes             |
| 4     | 1               | none                                                                         |
| 5     | 1               | net sentiment moves to the stat strip (confirmed)                            |
| 6     | 3 in parallel   | none                                                                         |
| 7     | 1               | multi-workspace: one workspace for now                                       |
| 8     | 2 in parallel   | none                                                                         |
| 9     | 1               | which record types ship as fixtures                                          |
| 10    | 4–5 in parallel | Nepali chrome (no, for now); report export format; does Ask get write access |
| 11    | 1               | none                                                                         |

Each phase runs `/design-decisions` first for its pages, fields and columns,
then the tuner, then the builders. The whole path is a `.todo` at the repo root
while it runs, phase by phase, and this file is the record of why the order is
what it is.
