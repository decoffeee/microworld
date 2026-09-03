# AI Map — Watches

**Module type:** `MultiPageModule` — a `DataTableShell` list, two `FormShell`
routes, and a detail page with no shell.
**Routes:** `/watches`, `/watches/new`, `/watches/[id]`, `/watches/[id]/edit`
(all inside the `(admin)` group, behind the auth gate).
**Exports:** `ModuleWatches`, `ModuleWatchNew`, `ModuleWatchView`,
`ModuleWatchEdit` from `modules/core/watches`.

## What it is

A **watch** is what the collector runs on: a standing subject, or an event with
a window. It replaces what the incumbent calls a saved search, and the promotion
is the whole point — a saved search lives in the toolbar of a query screen and is
forgotten, while a watch is the object every other surface is _about_. The Brief
is about one; a story is grouped under one; a signal fires on one.

**The question:** what are we watching, is each watch still collecting, and what
depends on it?

## The one thing to know first

**Every read and write is fixture-backed.** There is no watches endpoint.
`watches.api.ts` holds the real functions with stubbed bodies; `watches.fixtures.ts`
is the stand-in server, and it keeps this session's edits in a module-level `Map`
that dies with the tab. Going live is: replace the bodies with `createResourceApi`
(the snippet is in that file's docblock), delete `watches.fixtures.ts`, run
`/sync-api mojito-app watches`, and reconcile `watches.types.ts` against the digest.

The contract as proposed is recorded in `apps/mojito-app/docs/api-contracts/watches.md`.

## Read by task type

| Task                             | Read first                | Then inspect                                         |
| -------------------------------- | ------------------------- | ---------------------------------------------------- |
| Change a list column             | this file → List          | `watches.columns.tsx`                                |
| Change a row action              | this file → Acts          | `watches.columns.tsx` → `watchRowActions`            |
| Add or remove a form field       | run `/form-builder` first | `components/watch-form-fields/`, `watches.schema.ts` |
| Change what the preview says     | this file → The check     | `components/query-preview/`, `watches.fixtures.ts`   |
| Change the view page             | this file → View          | `pages/view/watch-view.tsx`                          |
| Change a word in the vocabulary  | —                         | `watches.constants.ts`                               |
| Change what the endpoint is sent | —                         | `watches.hooks.ts` → `toWatchListParams`             |
| Wire the real API                | this file → The one thing | `watches.api.ts`                                     |

## Files

| File                     | Holds                                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------------------ |
| `watches.tsx`            | `ModuleWatches` — the `DataTableShell` list, its four tabs, and the row-action wiring            |
| `watches.columns.tsx`    | The six decision columns and the row menu                                                        |
| `watches.types.ts`       | The data contract (a proposal — see The one thing)                                               |
| `watches.constants.ts`   | The status tones, every label, the option lists, `EMPTY_WATCH_FORM`, `COVERAGE_HREF`             |
| `watches.schema.ts`      | The Zod form schema, and the boolean-syntax check the field shares with the test button          |
| `watches.hooks.ts`       | Query keys, `toWatchListParams`, `useWatch`, `useWatchOptions`, `useEntitySearch`, five verbs    |
| `watches.api.ts`         | The eleven seam functions — the integration boundary                                             |
| `watches.fixtures.ts`    | Deterministic, unflattering stand-in data. Delete when the API lands                             |
| `watches.utils.ts`       | The readings: usage sentences, the sources ratio, quiet hours, `toWatchFormValues`, `isNotFound` |
| `watches.module.css`     | The list's cell box and red voice; the view page's grid                                          |
| `components/`            | The form fields, the entity picker, the preview panel, the three page states                     |
| `pages/{new,edit,view}/` | One folder per route beyond the list                                                             |

## List

Six decision columns, ordered by scan priority rather than by the record's shape:
identity, status, then the three health facts that say whether the watch is doing
its job, then what would break if it stopped. Everything else is on the view page.

- **Tabs are All · Active · Paused · Archived**, each carrying a `filter`, so
  switching one is a query parameter and the count and pagination stay true.
  Status is deliberately **not** also a column filter — two controls for one
  field disagree the moment a tab is switched.
- **`disableActions`**: no bulk operation exists on a watch. Pausing three at
  once is three decisions, and archiving three asks one reason to cover three
  different stories.
- **Every cell is the same height** (`.cell`, `min-height: 1.875rem`), so a
  one-line row and a two-line row end level.
- **Sorting** sends the column accessor; `ORDERING_FIELDS` in `watches.hooks.ts`
  maps it to the endpoint's name. An unlisted field falls back to the default
  ordering rather than being sent verbatim and ignored.

## Acts

| Act       | Where                 | Risk        | Recovery                       |
| --------- | --------------------- | ----------- | ------------------------------ |
| Edit      | row menu, view header | important   | history keeps what it replaced |
| Pause     | row menu, view header | important   | Resume                         |
| Resume    | row menu, view header | safe        | Pause                          |
| Duplicate | row menu, view header | safe        | the copy arrives paused        |
| Archive   | row menu, view header | destructive | Restore, from the Archived tab |
| Restore   | row menu, view header | safe        | Archive again                  |

- **Hidden beats disabled** in the row menu: an archived watch cannot be edited,
  paused or duplicated, and greying four items teaches nothing that removing them
  does not. The one exception is Edit on the view page, which is disabled with
  the reason attached — an operator who came there to edit needs to learn what to
  do instead.
- **Archive asks for a reason** and names the consequence, including what stops
  updating and that it can be restored. "Why did this stop updating in September"
  is a question asked in November.
- **There is no delete**, and there must not be. A watch is what every story and
  signal under it points at.

## The form

One page, three `FormSection`s and a check — **deliberately not a stepper**. The
operator refines the terms and the scope together and tests them against each
other; a wizard would put half the inputs one step away from the check that reads
them.

Order follows the work, not the record: name the thing, say how to recognise it,
say where to look, then find out what it would have collected.

**The check sits after Scope, not inside the Query section.** It runs against the
query _and_ the scope, so it belongs after both; mid-form it would send an
operator who changed a channel scrolling back up to re-run it. The boolean field
keeps `⌘`/`Ctrl`+`Enter` as a shortcut to the same act.

Conditional fields are absent rather than disabled — the window on an event, the
term lists or the expression by mode. There is nothing to explain, because the
control that decides it is one line above.

Validation catches exactly two things, both cheap at the keyboard and expensive
after a round trip: a watch that would collect nothing (no channel, no term), and
a boolean expression the parser cannot read. Everything else is the server's.

## The check

`POST /watches/preview/` against an unsaved draft — the answer to the incumbent's
most expensive failure, a saved search nobody ever tested that collects the wrong
thing quietly for a month. The panel leads with the count and immediately
undercuts it with the independent count, because those two together are the only
honest reading. Four states live in the panel: idle, pending, failed, and empty.

The button stays focusable when the check cannot run and says why in a tooltip
(`data-disabled`, not `disabled`) — a control that vanishes teaches nothing about
what would bring it back.

## View

Detail-page shape (DESIGN.md pattern B): header carries identity, state and the
primary act; the five-tile strip carries the load-bearing health; the two panels
carry what the watch actually _is_; history carries how it got that way. Archive
sits at the far right of the header, apart from the quiet secondaries — a
dangerous target is a distant one.

## States (output contract)

| State                | List                                                                                                                                                                                                                              | Form                               | View                                         |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | -------------------------------------------- |
| Loading              | the shell's                                                                                                                                                                                                                       | `WatchLoading`                     | `WatchLoading`                               |
| Empty                | the shell's, with New                                                                                                                                                                                                             | —                                  | —                                            |
| No-results           | the shell's, repeating search scope                                                                                                                                                                                               | —                                  | —                                            |
| Request-failed       | the shell's + `ModuleErrorBoundary`                                                                                                                                                                                               | `WatchFailure`                     | `WatchFailure`                               |
| Not-found            | —                                                                                                                                                                                                                                 | `WatchNotFound`                    | `WatchNotFound`                              |
| Archived (read-only) | its own tab; Edit/Pause hidden                                                                                                                                                                                                    | redirects to the view page         | Edit disabled with the reason; Restore shown |
| Pending mutation     | the menu item's loader                                                                                                                                                                                                            | the footer's submit                | the button's loader                          |
| Unsaved changes      | —                                                                                                                                                                                                                                 | `hasDirtCheck` banner + Back guard | —                                            |
| Permission-denied    | N/A — no roles; the `(admin)` gate applies                                                                                                                                                                                        |
| Conflicting edits    | N/A **for now** — there is no ETag and no concurrency strategy. Two operators editing one watch is last-write-wins, and the loser's change shows in the history rather than vanishing silently. Revisit when the real API exists. |

**Every page carries an `h1` in every state.** Neither `DataTableShell` nor
`FormShell` emits a heading element — both set their title as a `Text` — so each
route renders a `VisuallyHidden` heading of its own, outside the shell, including
the loading branch. A page with no `h1` is a hole in the tree for anyone
navigating by headings.

**Status wears two containers on purpose.** The list uses the framework's
`StatusBadge` through `statusColumn`; the view page uses the app's `Pill`, which
can carry the live dot a badge cannot. Both read the word and the tone out of the
same `WATCH_TONES` map, so the fact itself cannot drift — only the container
differs, and the detail page's container says one more true thing.

## Do not do

- Do not add a delete. Archive is the end of a watch's life and it is reversible.
- Do not route the form's submit through `useAppMutation`. `finalSubmitFn` owns
  the failure notification; a second always-notifying mutation reports one
  failure twice. The reasoning is in `watches.hooks.ts`.
- Do not count dependents in the frontend. `usage` is server-computed — the page
  holds one page of one list and would under-report on an impact warning.
- Do not write a `history` row. The server decides what counts as a change.
- Do not make the status column filterable. The tabs own status.
- Do not put a hex colour or a `--bit-*` definition in this module — the tokens
  are `config/theme/bit.css`.
- Do not colour anything red but the two health facts, and never without the
  number in words beside it.
- Do not import `watches.fixtures.ts` outside `watches.api.ts`.
- Do not add form fields without running `/form-builder` first.
