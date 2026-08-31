# AI Map — the complaint workspace

## What this is

The portal's spine. One complaint, read seven ways.

> A complaint is never _in_ another module — only seen from another angle. There
> is no "classification record" screen and no "attachments page": there is this
> complaint, and seven tabs over it.

A `MultiPageModule`. `workspace.tsx` is rendered by the `complaints/[id]`
**segment layout** (`workspace.layout.tsx`, re-exported by
`app/(staff)/complaints/[id]/layout.tsx`), so the header and tab bar mount once
and survive every tab navigation. Each tab is its own route under `pages/`.

## Files

| File                     | Role                                                          |
| ------------------------ | ------------------------------------------------------------- |
| `workspace.tsx`          | `WorkspaceShell` — header, tabs, and the three shared states  |
| `workspace.layout.tsx`   | the segment layout the `app/` route re-exports                |
| `workspace.api.ts`       | **the integration seam** — read this before wiring an API     |
| `workspace.fixtures.ts`  | the dummy data; delete it when the endpoints land             |
| `workspace.hooks.ts`     | `complaintKeys` + `useComplaint` / the two mutations          |
| `workspace.constants.ts` | **the transition map** — the tab list and `complaintMovesFor` |
| `workspace.types.ts`     | `ComplaintRecord`, typed on `ComplaintDetailSerializer`       |
| `components/`            | the header, the tab bar, and `ComplaintPipeline`              |
| `pages/`                 | eight route panels — seven tabs plus `communications-new`     |

## What the shell owns, so a tab must not repeat it

- **Loading** — the header's shape as a skeleton, so the page does not jump.
- **Not found** — a 404 covers both an id that never existed and a complaint an
  administrator soft-deleted. **Deletion is never disclosed to staff**, so the
  two render identically. Retry is offered on a genuine failure and withheld on
  the 404, where it could never work.
- **Request-failed** — retry in place; the operator usually arrived from a queue
  and losing their position costs more than the request did.
- **The error boundary** and **the page padding** — the latter now lives on the
  tab panel, not the shell's root.

**The tab panel is a full-bleed tinted band.** The header and the tab bar sit on
the page's own surface with their own `px="md"`; everything below the tab bar
sits on `gray.1` (`dark.8` in dark mode) that runs the full width. That one
change does the work three borders used to — it says where the record's chrome
stops and the tab's content begins without drawing a line (DESIGN.md §1.2). It
is **not inset** inside the shell's padding: a tinted box with a gap on both
sides reads as a card, one more object on a page that has plenty; full-bleed it
reads as ground. The `md` padding moved onto that band, so a tab still gets the
padding promised below and must still not add its own.

The tint is faint on purpose — the theme's white is `#fefefe`, so the step down
is small. It is doing separation, not emphasis; the white bordered cards inside
the band are what carry the contrast.

**The band runs to the bottom of the viewport, on every tab.** Two halves hold
that up and neither works alone: the shell's root `Stack` takes `flex={1}` and
the band takes `flex: 1 0 auto`. **Do not write `mih="100%"` here** — that is
what it used to be, and `AdminShell` gives `AppShell.Main` a `min-height`, never
a `height`, so the percentage resolves against nothing and collapses. The band
then stopped exactly where the tab's content did, and the page's own white
showed below it — a page split in two on any tab with little in it. The band's
`0 auto` basis (rather than `1 1 0%`) is what also keeps a long tab sizing from
its own content instead of leaning on `min-height: auto` to undo a zero basis.

One thing about that CSS worth not relearning: the dark value goes through
`[data-mantine-color-scheme="dark"]` rather than `light-dark()` or Mantine's
`@mixin dark`, because **this repo has no `postcss-preset-mantine` configured**
— the mixin would not compile. That applies to every CSS module in these apps,
not just this one.

A tab that adds its own `ModuleErrorBoundary`, its own padding, or its own
not-found state is duplicating the shell.

## The header is the whole record's control surface

`WorkspaceHeader` answers three things on every tab and never changes shape
between them: which complaint, what state, and where it can go.

- **One meta line.** The ticket and the registration fact are two badges on a
  single `nowrap` row. The registration **date lives inside the Registered
  badge**, not trailing after it — the date is what "registered" means here, not
  a separate fact standing beside it. Loose text wrapped onto two or three lines
  at ordinary widths and made the header's height depend on a username's length.
- **The status is a lever, and it lives at the right edge.** `ComplaintStatusMenu`
  from `@/components` is pushed there by `justify="space-between"` on the meta
  row: facts left, the one act right. It used to sit third in that row, directly
  after the two badges, which is a control shoulder to shoulder with the facts it
  changes — position now separates them before shape has to (DESIGN.md §1.9). It
  is still a `Button` with a tone dot and a caret, never a pill, and where no move
  is legal it renders `ComplaintStatusChip` — the plain fact — rather than a
  disabled control. Its dropdown opens `bottom-end` for the same reason.
- **A menu item states the act and its consequence**, exactly as the stage
  panel's buttons do — nature glyph, label, the `move.consequence` sentence,
  "Reason required" where the gate applies. Same moves offered twice; an operator
  who learns the red lock on Overview must find it here. Destructive items are
  **not** tinted red: the glyph carries the nature, and a red item among plain
  ones reads as an error rather than as the ordinary end of a complaint's life.
- The moves used to be a stack of buttons three cards down the Overview tab.
  That cost a scroll and required already knowing they were on Overview rather
  than on one of the other six tabs. **Do not put them back on a tab.** The
  Overview status card now only reports where the record stands.

## The tab bar carries weight, not just a border

`workspace-tabs.module.css`: labels are `xs`, the active tab is `fw 700`, the
inactive ones sit at `opacity: .5`, lifting to 1 on hover and on `:focus-visible` — a focus ring at
half opacity fails contrast, and a tab you are about to choose has to look
reachable. `variant="outline"` draws a border under the active tab, but at seven
tabs that line is something the eye hunts for.

## Every tab reads the same complaint

Each panel calls `useComplaint(id)`. React Query dedupes them onto the shell's
one request and one cache entry — which is what keeps the header's status chip
and a tab's own reading of the status from ever disagreeing.

Tabs needing more than the complaint (attachments, the forwarding log, the seven
history feeds) own their own `.api.ts` alongside this one.

## The transition map is the module's core

`workspace.constants.ts` → `complaintMovesFor(status, isDraft)`, which wraps
`availableStatusMoves` with the two dedicated-endpoint moves. It is the **one**
expression the whole app uses — the registry's status cell and this module's
header both call it, so the two can never disagree about what is legal.

**Actions are computed from state, never listed from the enum.** Three specific
things follow, and each is a correctness rule rather than a preference:

1. **`ready_to_forward`, `forwarded` and `forwarding_failed` are never offered.**
   Each is a consequence of a real SMTP conversation. "Mark as forwarded" would
   let an operator claim a referral was sent when no message left the ministry —
   the worst lie this system could tell a complainant.
2. **A reason is required whenever the _current_ status is `closed` or
   `resolved`** — not whenever the target is. This is the rule people get
   backwards. `StatusMove.requiresReason` encodes it; trust the field.
3. **`closed` has no outgoing map entry.** It moves only through the dedicated
   reopen endpoint, which is why `REOPEN_MOVE` is separate.

`draft` has no entry at all: a draft leaves that state by being _registered_,
which is its own endpoint and its own irreversible dialogue on
`/registry/[id]/edit`, not a status change.

## Identity

`ComplainantIdentity.isRedacted` is the field to branch on — **never `mode`**.

- **confidential** → every personal field `null`, `isRedacted: true`. For
  administrators too.
- **anonymous** → the same nulls, `isRedacted: false`. There was never anything.

Rendering both the same way tells the operator that a record with a phone number
on file has no phone number. `RedactedField` from `@/components` handles the
wording; do not invent a masked placeholder.

Revealing is an administrator act, taken in the console, and recorded. There is
no control here — **not a disabled one either**, because probing an identity
reveal is itself an audited event.

## The Overview tab is three columns

`pages/overview/` — and the split is the page's argument.

**Columns 1–2: what this complaint _is_.** Six stat tiles (`FactGrid`) across
the top, then a two-up card grid — narrative, staff summary, provenance,
`HandoffCard`, `ComplainantPanel`. The tile type scale is deliberate: **`xs`
uppercase label, `xl` value, 20px between them**. A tile whose label and value
are the same size makes the eye read both to find the one that matters; the
scale is what lets six tiles be scanned in one pass. The section cards use the
same `xs` uppercase heading, so the page has one heading scale rather than two.

**A fact tile never takes a tone.** All six carry the same border and the same
surface; where a value matters — `confidential` identity, an unclassified
record — the colour lands on the **value text only**, and the label stays dimmed
on every tile. A tinted card recolours a region of the page and reads as a state
the card is in, when what is true is one word inside it. Do not reintroduce
`backgroundColor` on these tiles.

**Column 3: where it _stands_, and how to move it.** `StagePanel` — the five
stages top to bottom, the outstanding one carrying the sentence that explains
it, a gateway button to the screen that completes it, and the legal moves
grouped by **direction**: "Take it forward", "Send it back", "Park it". A flat
list of four buttons makes an operator work out for themselves that Reopen and
Mark resolved pull opposite ways.

**The tab is tight between cards and roomy inside them.** Column gap, row stack
and card grid stay a step below Mantine's default at `sm` — the record and the
panel that moves it are read side by side, so how much of the tab lands in one
screen is the point, and the card borders already do the separating a 16px gap
was paying for. Inside, every card on the tab — section cards, `HandoffCard`,
`ComplainantPanel`, `StagePanel` — is `p="md"`, the fact tiles included: at `sm`
all round, the text sat on its own border, and the inside of a card is where the
eye actually rests. One padding for every card on the tab — a card at `md`
beside cards at `sm` reads as a mistake rather than as emphasis.

**Three of the five stages are a link, not a button.** They are finished by
filling in a form and the status follows. A next-stage button that set the
status directly would let someone mark a complaint classified without
classifying it, or forwarded with no message having left the ministry. Only
moves the transition map permits are buttons, and each keeps its confirmation
and reason gate. `StatusMove.direction` (`advance` / `back` / `hold`) is a
fixed table in `workspace.constants.ts`, not a rank comparison —
`awaiting_manual_update` has no position on the journey at all, so calling it
either way would be a lie.

**A move button states the act and its consequence.** Each one is a two-line
target: the label (`"Mark this as resolved"`, `"Close this complaint"` — the act
on _this_ complaint, never a bare status word), the `move.consequence` sentence
under it, "Reason required" where the gate applies, and a right-aligned arrow
saying the press opens a confirmation rather than performing the act. The
consequence is the **same string** the confirmation shows, so what is read before
pressing and after cannot drift. Do not go back to a bare label — that made the
confirmation the place someone discovered what they had picked.

**The glyph carries the nature, the chrome does not.** `moveNature` +
`MOVE_NATURES` live in `workspace.constants.ts` — **not** in either component —
because the stage panel and the status menu offer the same moves and a complaint
must not close under a red lock in one and an unmarked item in the other. They
map `direction` + `destructive` → `finish` (teal check) · `stop` (red lock) ·
`return` (orange undo) · `park` (blue hourglass), computed, never matched off the
label: the copy lives in `MOVE_COPY` and rewording a button must not repaint it.
Every button stays `variant="default"`, Close included: a red-filled
block would make the ordinary end of a complaint's life the loudest thing in the
panel, and the reason gate is what actually guards it. Four natures, not three
directions, because `advance` covers both resolving and closing.

**Two controls, one source.** The header's `ComplaintStatusMenu` is the compact
form for the six tabs with no room for the panel. Both read `complaintMovesFor`,
so they cannot disagree about what is legal. Overview itself renders **no status
chip** — the header carries the fact.

**Colour is used where it changes what an operator does next** — a confidential
complainant, an unclassified record, a failed delivery — and nowhere else, so
the coloured things still mean something. Every coloured thing is paired with an
icon and a word.

`ComplainantPanel` wears its confidentiality: an orange left edge, a lock, and a
badge stating the rule. Orange, not red, and the wording stays flat — a
confidential identity is redacted on every read, administrators included. That
is the system working, not this operator being distrusted. An **anonymous**
complainant gets none of it; `isRedacted` decides, never `mode`.

## The three process tabs share one strip

`components/complaint-pipeline/` holds **one calculation and two pictures**:

- `useComplaintStages(complaint)` — the only place the forwarding read is wired
  to the stage calculation. It takes `undefined` so a caller can call it before
  its own loading guard, and it turns the query **off** for a draft rather than
  asking a question whose answer is known. Three consumers used to split
  themselves into a branch component apiece to avoid calling a hook; that is
  what `useForwardingEvents`' `enabled` argument now exists for.
- `ComplaintPipeline` — the horizontal strip, for a tab that needs a one-line
  reminder (Forwarding).
- `ComplaintStages` — the vertical list, for a rail where the operator is
  deciding (Overview's `StagePanel`, the Classification rail). **It is a picture,
  never a control.** Whether the stages can be changed is the caller's business:
  Overview wraps it in move buttons, Classification does not, because the form on
  that page is what advances the stage. An operator
  arriving on Classification straight from the unclassified queue has no other way
  to see which stage they are standing in or what their work unblocks, and drawing
  three different pictures of the same journey would be worse than drawing none.

Each of the two work tabs then states its own position in words before it shows
a field:

- **Classification** opens on `WhereThisStands` — classified or not, and what
  submitting changes. The sentence about the first assignment being one-way used
  to live only under the button, i.e. after the decision.
- **Forwarding** takes the same three columns. The left is **one card**: the
  current step named at the top, then the draft form, then — between the message
  and "Mark ready" — the evidence picker and the identity notice, then the three
  buttons. Both of those panels are checks you make _after_ writing and _before_
  committing, which is why they sit there and not off to one side; `DraftForm`
  takes them through a `beforeActions` slot. The rail carries the prerequisite
  alert, the five handoff steps as a `Timeline`
  (`StepStrip orientation="timeline"`), and the previous handoffs.

  **The complaint's own stage list is deliberately not in this rail.** Two
  five-step lists side by side, one about the complaint's lifecycle and one
  about this handoff, is a rail an operator has to disambiguate before they can
  read either. On the Forwarding tab the handoff steps are the ones being
  worked; the complaint's stages are on Overview and Classification.

  **`IdentityNotice` branches on `identity.mode`, not `isRedacted`** — the one
  place in the app that does, and deliberately. Everywhere else the question is
  "may I see this", which `isRedacted` answers; here it is "what did we promise",
  and anonymous and confidential are two different promises that both read as
  redacted. It sits above the commit because the one irreversible mistake
  available on this screen is naming a complainant in free text who was promised
  they would not be named. The prerequisite is **stated, not enforced** — the backend
  owns the rule, and a form the operator cannot see is a form whose shape they
  cannot understand. `StepStrip` carries a caption per step, because five bare
  labels read as ceremony, and an operator who cannot see the reason for a step
  will look for a way round it.

  **`EvidencePanel` stays inside `FormWrapper`**, however much it looks like
  reference material: it reads and writes `attachmentIds` through
  `useFormInstance`. The rail on both tabs is read-only by design — do not put a
  control in it.

  Both it and `IdentityNotice` render as **divider-headed sections of the draft
  card**, not as cards of their own: choosing evidence and checking the
  complainant are steps in writing the handoff, not things consulted beside it
  (DESIGN.md §1.2 — a rule before a border). The files are **cards in a
  three-across grid**, not a checkbox column: filenames are long, often
  Devanagari, and each carries a clearance word that changes what it means. The
  whole card is a `<label>` around the checkbox, so the hit target is the card
  and the accessible name is still one checkbox.

## The tabs

| Tab                  | Route                  | The one question                             |
| -------------------- | ---------------------- | -------------------------------------------- |
| `overview`           | `/complaints/[id]`     | what is this, and what may I do to it?       |
| `classification`     | `…/classification`     | what kind of complaint is it, and where?     |
| `duplicates`         | `…/duplicates`         | is this the same incident as something else? |
| `communications`     | `…/communications`     | what has been said, internally and to them?  |
| `communications-new` | `…/communications/new` | what did they just tell us?                  |
| `attachments`        | `…/attachments`        | what evidence is there, and can I open it?   |
| `forwarding`         | `…/forwarding`         | who else needs to deal with this?            |
| `history`            | `…/history`            | what has happened to this record?            |

## Do not do

- Do not add a second `ModuleErrorBoundary` or page padding inside a tab.
- Do not build a status picker from `ComplaintStatus` — call
  `complaintMovesFor`.
- Do not move the status moves back onto a tab; the header owns them.
- Do not add `ready_to_forward` / `forwarded` / `forwarding_failed` back into the
  offered moves.
- Do not branch identity rendering on `mode` instead of `isRedacted`.
- Do not render an administrator control as disabled — omit it.
- Do not build a mock API. The seam is `workspace.api.ts`.
- Do not put a second status chip or status control in a tab; the header
  already carries both.
