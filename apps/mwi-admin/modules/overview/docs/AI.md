# Overview Module AI Map

## Purpose

`/` — the signed-in landing page. **What in the catalogue and the storefront
needs me today?** (`docs/requirements/mwi-admin-rebuild.md` → Module 14.)

Four count tiles, two composition charts and two exception strips, every region
below the tiles in its own `Panel` card. It is the console's one signal board
(`DESIGN.md` 5C): exceptions, not trends — the charts draw what the catalogue
and the campaigns are made of **now**, never a line over time (there is no
series to draw one from).

## Module type

`[NOT_CONTAINED]`. No shell and no endpoints of its own — it composes sibling
modules' `list*` functions through their barrels.

## Routes

| Route | `app/` file            | Renders          |
| ----- | ---------------------- | ---------------- |
| `/`   | `app/(admin)/page.tsx` | `ModuleOverview` |

## Files

| File                          | Holds                                                           |
| ----------------------------- | --------------------------------------------------------------- |
| `overview.types.ts`           | `TileCount`, `OverviewCounts`, `AttentionItem`, `AttentionList` |
| `overview.constants.ts`       | Copy, `STRIP_ROWS`, `STOCK_CELLS`, `ENDING_SOON_HOURS` (48)     |
| `overview.keys.ts`            | One factory, deliberately separate from the modules it counts   |
| `overview.hooks.ts`           | `useOverviewCounts`, `useAttention`, `useLowStockStrip`         |
| `overview.tsx`                | `ModuleOverview`                                                |
| `overview.module.css`         | The stock figure's column beside its meter                      |
| `components/count-tile/`      | One figure, its pending skeleton, and its own retry             |
| `components/panel/`           | The card every region below the tiles sits in                   |
| `components/cell-bar/`        | `CellBar` / `CellSwatch` — parts of a whole as a row of squares |
| `components/mix-panel/`       | A total and its parts: one split bar, or one bar per part       |
| `components/exception-strip/` | A few ruled rows in a `Panel`, with a link to the real screen   |

## What it reads

| Region                | Source                                                                                                         |
| --------------------- | -------------------------------------------------------------------------------------------------------------- |
| Products in draft     | `listProducts` `status=draft`, `pageSize: 1` → `total`                                                         |
| Variants low on stock | `listLowStockVariants`, `pageSize: 1` → `total`                                                                |
| Catalogue (chart)     | `listProducts` `status=` draft / published / archived, `pageSize: 1` each → `total`                            |
| Campaigns (chart)     | `listCampaigns` `state=` live / scheduled / draft / ended, `pageSize: 1` each → `total`                        |
| Live deals            | `listCampaigns` `state=live` (+ `state=scheduled` as the note)                                                 |
| Live on the home page | every collection (`pageSize: 100`) + every hero slide, `is_live` counted                                       |
| Needs attention       | live campaigns ending ≤ 48 h; live collections with `visible_item_count === 0`; live slides with `!is_visible` |
| Running out           | `listLowStockVariants`, first `STRIP_ROWS`                                                                     |

Campaigns with dead deals are **not** listed: finding them needs every
campaign's item list.

## Risks

1. **Counts are `meta.count` with `pageSize: 1`.** Never fetch full pages to
   count — except collections and hero slides, which are small by nature (hero
   is capped at 20) and whose rows feed "Needs attention" too.
2. **A pending or failed count is not a zero.** `CountTile` keeps skeleton,
   retry line and number apart; a confident `0` beside "low on stock" would be
   indistinguishable from good news.
3. **Every region fails alone.** Separate queries, separate retries.
4. **"Now" is read in the query function, not in render** (`useAttention`'s
   48-hour horizon) — render stays pure, and the list is as of its last fetch.
5. **`overviewKeys` is separate from the modules it counts**, and nothing
   invalidates it: a `pageSize: 1` count is a different query from the list
   the operator opens. `FRESHNESS_NOTE` says the figures are a reading taken at
   a moment.

6. **A chart is one region with several counts.** `MixPanel` shows "could not
   count" if any part failed and a skeleton if any is pending — a whole with a
   part missing cannot be drawn. The tile and the chart share a query where
   they share a scope (`draft-products`, `campaigns-live`).
7. **Charts are squares, in ink.** `CellBar` is inline SVG on the lattice with
   three ink steps; no chart library, no hue (`design-system.md` §1.2, §5).
   Every count a bar draws is also in text beside it. `allotCells` never
   draws a part that exists as zero cells.

## What not to touch

- The `pageSize: 1` on any count — risk 1.
- The per-region load and error states — risks 2 and 3.
