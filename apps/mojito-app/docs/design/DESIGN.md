# mojito-app — Design Direction

The doctrine is `.claude/DESIGN.md`. This file says how mojito-app applies it:
what the product feels like, what its screens must do that a generic admin does
not, and where its safety rules become layout. Tokens are `./design-system.md`;
motion is `./motion-system.md`. The product thinking behind every rule is the
Mintwater document set in `docs/` — chiefly _Frontend_ (the eleven laws) and
_Frontend UX Specification_ (screens and components).

## Personality

A professional instrument used at 8am under a ten-minute budget and at 2am
during a crisis. **Dense, calm, exact.** Closer to a terminal or a trading
screen than to a marketing dashboard: compact rows, generous space _between_
groups, no illustration, no decoration. The **bit language** carries it —
dot-matrix figures, mono labels, one red, charts made of squares on a lattice,
pill controls on rectangular paper. Colour is rare and always has a job.

The measure of a good screen here is **how much it left out**. A screen that
shows more is worse.

## The one bold moment

Today's hero (route `/`): a dot-matrix count that is a _change_ — "**3** things
changed overnight" — with the sentence completing it in the mono voice, and the
quiet block drawn at the same weight as the news beneath it. This is the only
expressive surface. Tables, filters, forms, the drawer and every list are
deliberately recessive (`DESIGN.md` 1.1: emphasis is bought by suppression).

## The eleven laws, as doctrine

| Law (Mintwater _Frontend_ §2)                            | Where it lands                                                                                                              | Doctrine                     |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| L1 The headline is never a count                         | no screen, card or brief leads with mention volume; `independent_sources` is the lead figure, mentions are `Mono` and muted | Part 2 one question per page |
| L2 No percentage without its denominator                 | `DenominatorPair` is one element                                                                                            | Truth                        |
| L3 Every number links to its evidence                    | `Figure` opens the evidence drawer; a figure with no destination does not render                                            | Truth; 1.3                   |
| L4 Every claim carries its status                        | `ClaimChip` leads the statement                                                                                             | Layer 4 words first          |
| L5 Confidence is a band, never a decimal                 | `ConfidenceBand`                                                                                                            | Truth                        |
| L6 Absence is a finding                                  | `QuietBlock`, never an empty-state style                                                                                    | Truth; Layer 6               |
| L7 Original text is always reachable                     | `ScriptToggle`, original by default; copy copies the original                                                               | Truth                        |
| L8 Behaviour, never a person                             | no per-account badge component exists; cohorts render as aggregate counts; "bot" appears nowhere                            | Safety                       |
| L9 Charts default to change                              | velocity first, volume behind a toggle                                                                                      | Part 2                       |
| L10 Nothing renders that cannot walk down to source      | unresolvable `Figure` shows the break, not the conclusion                                                                   | Truth                        |
| L11 Machine-drafted judgement arrives visibly incomplete | `GapMarker`; no clean view exists                                                                                           | Truth; Layer 5               |

Where a law and the doctrine's decision ladder meet, the ladder already agrees:
Safety and Truth sit above Clarity, Speed and Aesthetics.

## Five states, not one

"No data" is five different facts here, and conflating any two produces a false
finding (UX Spec D4). Every screen that can produce them keeps them apart:

| State                  | Renders as                                                                                                       |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Nothing happened       | `QuietBlock`: what was checked, the window, coverage, tripwire distances, the baseline sentence                  |
| Not collected          | what is in scope, what is not, and how to add it                                                                 |
| Collection failed      | `DegradedBand`, non-dismissible, attached to the analysis, naming the window and the effect on the figures below |
| Insufficient baseline  | abnormality claims suppressed, with the date they become available                                               |
| Below confidence floor | _"signals present, insufficient to characterise"_ — never a weaker conclusion                                    |

The shell's `DataTableShell` states (loading, error with retry, filtered
no-results, virgin empty) still apply to lists; these five sit above them on
analysis surfaces. Every one says what to do next.

## Screens and their patterns

Six screens exercise every component and every state; the rest are
recombinations. Anchors follow `DESIGN.md` 1.1 — one per page, one per region.

| Screen        | Pattern                                      | Page anchor                                         | Stays quiet                                                                                                                                |
| ------------- | -------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Today `/`     | C dashboard — **the bold moment**            | the hero count + sentence                           | ≤ 5 change cards with one link each; quiet block at equal weight; status line                                                              |
| Conversation  | B detail with E gravity                      | the `FindingBand` before any data                   | sort-order toggle with its persistent delta line; the tree, collapsed to top level, indented to depth 3; the filter rail with its live `n` |
| Finding       | E review — a safety constraint, not a layout | classification + `ConfidenceBand`                   | indicators each against baseline; the alternative explanation at equal weight; what would change this; the cluster as an aggregate count   |
| Evidence      | A list                                       | the query and its ledger, side by side              | results with `SourceStamp`; the no-results state that names what was searched, covered and missing                                         |
| Dataset       | A list, table first                          | the table                                           | chart behind a toggle; `ContradictionFlag` inline; export prominent                                                                        |
| Case overview | B detail                                     | verified and reported-unverified as **two columns** | timeline, narrative strip, findings summary, report status                                                                                 |

Fidelity: the dashboard may be expressive; lists and forms never are
(`design-decisions` §2.5). Before finishing a screen, remove one thing.

## The shell

- **Rail** — objects, not roles. Role sets the landing screen and default
  sorts only; everyone can reach everything.
- **Context bar** — always: which watch or case, the active window, collection
  health for that window, data-as-of. Never scrolls away. See
  `../patterns/context-bar.md`.
- **Evidence drawer** — opens over, never navigates; reachable from every
  figure, including inside itself. See `../patterns/evidence-drawer.md`.
- **⌘K** — objects and actions, not corpus search. See
  `../patterns/command-palette.md`.
- Every view is a URL; "copy view" on every screen.

## Copy voice

Plain, declarative, no exclamation, no encouragement. The system states; it
does not converse: _"41 sources checked · 38 returned · 3 blocked."_ Absence is
a result, never a failure: _"No stories crossed a threshold"_, never _"Nothing
to show"_. Confidence is a word. Numbers in prose carry their denominator. The
word **bot** does not exist in the interface.

## Guardrails the interface makes impossible

- No account-level authenticity badge exists as a component.
- A private individual cannot be entered as a subject — not a warning, a form
  that does not accept it.
- A percentage cannot render without its `n`.
- An authenticity finding cannot render without its alternative explanation.
- Machine-drafted judgement renders with its gap markers; there is no clean
  view.

## Charts we will not build

The mention-volume hero; the sentiment gauge; the word cloud; the named-node
account graph; the share-of-voice pie. Each is standard in the category and
each breaks a law.

## How it should feel

Opening Today on a quiet Tuesday: one line says three watches were checked and
nothing crossed a threshold, one line says volume is within the normal band for
a Tuesday, one line says what was blocked. You close the tab in forty seconds,
informed. Opening Conversation during a flood: the finding is the first thing
you read, the denominator is beside it, and when you narrow the filter you
watch `n` fall and the finding recompute. Nothing moves that is not you.
