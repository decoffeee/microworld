# Overview Module AI Map

## Purpose

`/` — the signed-in landing page. **What needs a human right now?**

Four counts, three exception strips, one chart. Built **last** in the plan
because every figure is a count taken from a list that had to exist first.

## Module type

`[NOT_CONTAINED]`. No shell: there is no collection here and nothing to
create. It is a reporting surface, and `DESIGN.md` 5C's signal board rather
than 5A's list.

## Routes

| Route | `app/` file            | Renders          |
| ----- | ---------------------- | ---------------- |
| `/`   | `app/(admin)/page.tsx` | `ModuleOverview` |

## Files

| File                          | Holds                                                                       |
| ----------------------------- | --------------------------------------------------------------------------- |
| `overview.types.ts`           | `TileCount`, `OverviewCounts`, `OrderVolume` — **none of them a wire type** |
| `overview.constants.ts`       | The two windows, the three caveats, and `ACTIONABLE_STATUSES`               |
| `overview.keys.ts`            | One factory, deliberately separate from the modules it counts               |
| `overview.hooks.ts`           | The four counts, the chart window, the three strips, and the bucketing      |
| `overview.tsx`                | `ModuleOverview`                                                            |
| `components/count-tile/`      | One figure, its pending skeleton, and its own retry                         |
| `components/exception-strip/` | A few rows of something, with a link to the real screen                     |

**There is no `overview.api.ts` and no `overview.fixtures.ts`, on purpose.**
This module has no endpoints of its own — it composes the sibling modules'
`list*` functions through their barrels. At the Phase 10 cutover it needs no
change at all: the four modules it reads switch to the real API underneath it.

## Risks and the reasoning behind them

**1. Every figure is `meta.count` with `?page_size=1`. There is no analytics
endpoint.**
A tile asks a list endpoint for **one row** and reads the total off the
envelope — `listOrders` and its siblings already return `{ rows, total }` where
`total` _is_ `meta.count`. **Never fetch full pages to count rows.** The one
exception is declared in risk 4.

**2. "Orders needing action" is three queries summed, and it is pending until
all three land.**
`?status=` takes one value (`orders` §"Filters"), so there is no single request
for "pending or confirmed or processing". A partial sum shown as a total is a
wrong number shown confidently, which is the one thing a dashboard must never
do — so `fromMany` reports pending if _any_ part is pending and errored if
_any_ part errored, and its retry refetches all of them rather than leaving one
fresh count mixed with two stale ones.

**Where the two collide, error wins.** `CountTile` checks `isError` before
`isPending`, so one failed part beside one still in flight shows "could not
count" rather than a skeleton. That is the right way round: the sum can
already never come out right, and the retry is what the operator wants in
their hand now rather than a second later.

**3. `shipped` is not an actionable status.**
It is in a courier's hands and nothing on this screen can move it. A tile that
counted all eight statuses would count the whole shop and mean nothing.

**4. The chart is the only query that reads rows, and it can be truncated.**
The queue has **no date filter and no aggregate**, so a per-day chart can only
be built by reading a page of the newest orders and bucketing by `placed_at`.
It is capped at `VOLUME_SAMPLE_SIZE`, and when the cap is hit the window is
**truncated, not empty** — `VOLUME_TRUNCATED_NOTE` says so, because thirty
columns with a flat left-hand side is indistinguishable from thirty quiet days
and a busy shop would read its own success as a slump.

Every day in the window gets a row, including empty ones: a chart that skips
empty days draws thirty columns over a window longer than thirty days and
silently rescales its own axis.

**4b. The buckets are Nepal days, not UTC days.**
`placed_at.slice(0, 10)` was the first version of this and it was wrong in the
worst way — invisibly. The UTC/NPT boundary is **18:15Z**, so every order taken
after quarter past midnight Nepal time, and every Nepali evening's takings,
landed in the previous day's column. `nepalDay` in `@/lib/bs` is the same
conversion `audit` uses for its NPT calendar-day filters; it lives in `lib`
precisely so there is one of it.

**5. "Unpaid or part-paid" is a count, not a rupee total — and the label says
so.**
The requirement asked for a **value**. `meta.count` gives how many, never how
much, and a rupee total would need every matching order fetched and summed
client-side — the exact pattern risk 1 forbids. Recorded as surviving RED in
`docs/requirements/mwi-admin.md`; the answer is a backend aggregate, and the
honest count ships now.

**6. A pending or failed count is not a zero.**
`TileCount.value` is `0` in all three cases, and a confident `0` beside "Variants
low on stock" is the most dangerous thing this page could draw: it is
indistinguishable from good news. `CountTile` keeps the three apart — skeleton,
retry line, number — and `nothingToDo` in `overview.tsx` only says "nothing
needs attention" when all four counts actually **settled** at zero.

**7. Every region fails alone.**
Four counts, three strips and the chart are separate queries. A broken
low-stock count leaves the other three figures readable, with a retry in its own
tile. A dashboard where one failure blanks the page is worse than no dashboard,
because the operator cannot tell "nothing is low" from "we could not ask".

**8. The page says when it was read.**
`FRESHNESS_NOTE`, under the tiles. These are separate queries that **do not
agree with each other to the second** — `DESIGN.md` Part 3, Truth. A dashboard
is the one screen where an uncaveated number gets acted on immediately.

**9. `overviewKeys` is separate from the modules it counts, and nothing
invalidates it.**
A `?page_size=1` count is not the same query as the list the operator opens —
same endpoint, different params, different answer. Sharing a key would let
opening `/orders` overwrite the dashboard's cached count with a page of rows.
And no sibling mutation invalidates these keys: the dashboard is a reading taken
at a moment, and re-counting silently behind the operator would make
`FRESHNESS_NOTE` a lie in the other direction.

**10. This is the console's one expressive surface.**
`design-system.md` §1.4. The dot-matrix figures and the cell chart live here and
nowhere else; the CRUD tables stay quiet and efficient. Putting a chart on a
list screen is what this rule exists to prevent.

**11. The strips are not tables, and their empty states are not shared.**
Five rows exist to tell the operator whether it is worth going; the link takes
them to the real screen. Each strip's `emptyNote` is its own, because an empty
moderation queue is **good news** and an empty audit log on a running shop is
**suspicious** — one shared "No items" would flatten that into furniture.

## What not to touch

- The `pageSize: 1` on any count — risk 1.
- `fromMany`'s all-or-nothing pending and error — risk 2.
- `ACTIONABLE_STATUSES` — risk 3.
- The cap and the truncation note — risk 4.
- `nepalDay` on both sides of the bucketing — risk 4b. `slice(0, 10)` is the
  bug this replaced.
- `UNSETTLED_TILE_LABEL`'s wording — risk 5. It is a count and must not claim
  to be a value.
- `CountTile`'s three-state split, or `nothingToDo`'s `allSettled` guard —
  risk 6.
- The per-region queries — risk 7. Combining them into one is a regression.
- `FRESHNESS_NOTE` — risk 8.
- `overviewKeys`' separation — risk 9.
- Each strip's own `emptyNote` — risk 11.
