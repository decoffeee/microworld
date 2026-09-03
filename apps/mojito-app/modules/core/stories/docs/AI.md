# AI Map — Stories

**Module type:** `MultiPageModule` in the routing sense (list + detail),
**Not-Contained** in the build sense for the detail page — it is a reading
surface with three small inline mutations and no admin shell.
**Routes:** `/stories`, `/stories/[id]` (inside `(admin)`, behind the auth gate).
**Exports:** `ModuleStories`, `ModuleStoryView` from `modules/core/stories`.
**Depends on Watches** — imports `useWatchOptions`. Watches never imports Stories.

## What it is

A **story** is one real-world event, not one URL. The documents underneath it are
**items**.

That sentence is the whole module. The incumbent reports in _mentions_ — a count
of documents — so a wire story carried by fourteen syndicators reads as fourteen
things happening, and every figure built on that count inherits the lie.
Grouping the documents under the event they are about is what makes the figures
mean something, which is why `items` and `independentItems` appear together on
every surface here and never one without the other.

**The question:** which stories are moving right now, and — inside one — how is
it moving, who is telling it, and what are the items underneath?

## The one thing to know first

**Every read and write is fixture-backed.** `stories.api.ts` holds the real
functions with stubbed bodies; `stories.fixtures.ts` is the stand-in server, and
renames, overrides and hides live in module state that dies with the tab. Going
live is: replace the bodies (the snippet is in that file's docblock), delete
`stories.fixtures.ts`, run `/sync-api mojito-app stories`, and reconcile
`stories.types.ts` against the digest.

The contract as proposed is in `apps/mojito-app/docs/api-contracts/stories.md`.

## Read by task type

| Task                              | Read first                 | Then inspect                                    |
| --------------------------------- | -------------------------- | ----------------------------------------------- |
| Change a list column              | this file → List           | `stories.columns.tsx`                           |
| Change the deep link from a watch | this file → List           | `stories.tsx` → `forceFilters`                  |
| Change the story page's regions   | this file → The story page | `pages/view/story-view.tsx`                     |
| Change an item row                | this file → Items          | `pages/view/components/item-row/`               |
| Change how an override reads      | this file → Items          | `pages/view/components/item-sentiment-control/` |
| Change a word in the vocabulary   | —                          | `stories.constants.ts`, `_shared/labels.ts`     |
| Change what the endpoint is sent  | —                          | `stories.hooks.ts` → `toStoryListParams`        |
| Wire the real API                 | this file → The one thing  | `stories.api.ts`                                |

## Files

| File                   | Holds                                                                              |
| ---------------------- | ---------------------------------------------------------------------------------- |
| `stories.tsx`          | `ModuleStories` — the list, its tabs, and the `?watch=` deep link                  |
| `stories.columns.tsx`  | `buildStoryColumns(watchOptions)` — a factory, because the watch filter needs data |
| `stories.types.ts`     | The data contract (a proposal — see The one thing)                                 |
| `stories.constants.ts` | The status tones, the tone options, the default ordering, the page size            |
| `stories.hooks.ts`     | Two key spaces, `toStoryListParams`, `useStory`, `useStoryItems`, three mutations  |
| `stories.api.ts`       | The seven seam functions — the integration boundary                                |
| `stories.fixtures.ts`  | Twelve stories and their items. Delete when the API lands                          |
| `stories.utils.ts`     | `isNotFound`                                                                       |
| `stories.module.css`   | The list's cell box; the story page's grid and controls                            |
| `pages/view/`          | The story page and its eight components                                            |

## List

Ordered **loudest first** by default — the opposite of the watches list and for
the opposite reason: this list is read to find what is happening, not to look
something up by name.

- **Tone is a word over a mark**, never a mark alone. A row of coloured bars with
  no words is unreadable in monochrome and to a colour-blind operator, and the
  tone is the one thing every row is scanned for.
- **The 24h count and the independent count sit beside each other** in every row.
  Reporting the first without the second is the incumbent's mistake reproduced.
- **The sparkline is `aria-hidden`** — the numbers it draws are already in the
  two columns next to it, so a second reading of them would be noise.
- **No New button** (`disableCreateButton`). Stories are made by the machine from
  the items a watch collects; a create button would promise something the product
  cannot do.
- **The `?watch=` filter is forced, not applied.** A tab switch clears applied
  filters, and a cleared watch filter would leave the operator reading every
  story under a header that still names one watch.

## The story page

Regions, in the order the question is answered:

| Region | Component                      | Answers                                         |
| ------ | ------------------------------ | ----------------------------------------------- |
| Header | `StoryHeader`                  | what this is, whose watch, how fresh            |
| Strip  | `StatTiles` ×5                 | how it is moving, and how much of it is real    |
| Row 1  | `BitColumns`, `PressSocial`    | its shape over time, and press against social   |
| Row 2  | `StorySources`, `StorySignals` | who is telling it, and what the machine noticed |
| Items  | `ItemList`                     | every document, so the figures can be checked   |

**Rename is inline on the title.** The machine names a story from its first
headline — usually adequate, sometimes wrong — and a story nobody can name is a
story nobody refers to in a meeting. Enter saves, Escape cancels, focus lands in
the input. No confirmation: a rename is safe and reversible, and friction belongs
where being wrong is expensive.

**Press against social is one chart with two series**, not two charts. The point
is the gap between the lines, and two charts make the reader estimate it across
a gutter.

**`StorySources` prints the kind word** — syndicator, aggregator, mirror. It is
the whole basis of the independent count and the answer to "why does this story
appear fifteen times".

## Items

The region where the figures above become checkable.

- **The heading states the adjustments**: how many shown, how many hidden, how
  many overridden. A figure whose adjustments are invisible is a figure nobody
  can check.
- **The polarity word is a fact; the menu button is the lever.** They are never
  the same shape (DESIGN.md §1.9) — a polarity rendered as a coloured button is
  the worst class of admin error, acting when you meant to read.
- **An override never erases the machine's score.** It sits beside it, with an
  audit line saying who disagreed and when, and "Use the machine's score"
  restores it rather than deleting the fact that someone disagreed.
- **Hiding is reversible and stays visible.** "Show hidden" brings a hidden row
  back dimmed, with a lever to restore it. An item that vanished with no way to
  find it would make the counts unauditable.
- **Filters are `Pill` buttons, not a select.** Three or four of each, switched
  constantly while reading; a dropdown would put two clicks between the reader
  and a comparison they make twenty times. Any filter change restarts at page
  one — page 4 of a narrower list is a lie.
- **Not optimistic.** The fixture has no latency and the real latency is unknown,
  so the control shows its pending state and the row waits for the truth rather
  than showing a guess it may have to take back.

## States (output contract)

| State             | List                                                                                                      | Story page                                                               |
| ----------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Loading           | the shell's                                                                                               | `StoryLoading`; the items skeleton independently                         |
| Empty             | the shell's                                                                                               | items: "No items in this story yet."                                     |
| No-results        | the shell's, repeating "story names only"                                                                 | items: names the filter to clear, or points at Show hidden               |
| Request-failed    | the shell's + `ModuleErrorBoundary`                                                                       | `StoryFailure`; items retry inline and the rest of the page stays        |
| Not-found         | —                                                                                                         | `StoryNotFound`                                                          |
| Closed            | its own tab                                                                                               | the header says Closed; everything readable; rename still allowed        |
| Pending mutation  | —                                                                                                         | the control's loader; the row stays in place until the refetch lands     |
| Read-only         | N/A — the list mutates nothing                                                                            | N/A — a closed story is still editable in the one field that is editable |
| Permission-denied | N/A — no roles; the `(admin)` gate applies                                                                |
| Conflicting edits | N/A **for now** — no ETag. A stale override simply refetches, and the audit line shows whose call stands. |

**Every page carries an `h1` in every state.** Neither shell emits a heading
element, so the list renders a `VisuallyHidden` one and the story page's states
each carry their own.

## Do not do

- Do not add a create or a delete. A story is made and closed by the machine; the
  one thing a person may set is the name.
- Do not show a mention count without the independent count beside it.
- Do not make the polarity word pressable, or the override button look like a
  status.
- Do not overwrite `polarity` with an override. The two are separate fields and
  the row's honesty depends on it.
- Do not make hiding permanent or invisible.
- Do not expand a similar-items cluster — deliberately out of scope, which is why
  "+3 similar" is a `Pill` state and not a button.
- Do not import `stories.fixtures.ts` outside `stories.api.ts`.
- Do not import Stories from Watches. The dependency runs one way.
