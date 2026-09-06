# Pattern — Quiet, degraded and no-results

"No data" is five facts in this product (see `../design/DESIGN.md` → Five
states). This pattern is how each is drawn. The rule under all of them: quiet is
**content**, drawn on the same surface and at the same weight as a story card.
Never a centred illustration, never grey italics, never a toast.

## `QuietBlock` — nothing happened

- What was checked (a `Figure`, bound to the ledger) · the window · coverage,
  including anything blocked · tripwire distances (`TripwireMeter` × n) · **the
  baseline sentence**: _"Volume is within the normal band for a Tuesday.
  Nothing has crossed a carrier-class boundary in nine days."_
- On Today, when nothing changed, the block **becomes** the screen and expands.
  It is the primary state, not an empty one.
- Next step is implicit and stated: the watch chips link to each watch.

## `DegradedBand` — collection failed

- Persistent, non-dismissible, attached to the **analysis** it affects — above
  the cards, not on a settings page.
- Status icon (`WarningIcon`, `--bit-red`) · what is missing · the window · the
  effect on the figures below · a link to the ledger.

## Not collected

What is in scope, what is not, and an **add source** action. Never the same
words as "nothing happened".

## Insufficient baseline

A full-width band, not a footnote: abnormality claims are suppressed
system-wide for this subject, and the date baselines become available.

## Below confidence floor

One sentence — _"signals present, insufficient to characterise"_ — and nothing
stronger.

## Lists

`DataTableShell` owns loading, error-with-retry, filtered no-results and virgin
empty for list pages; configure `searchScopeLabel` and let the shell render
them. On Evidence, the no-results state additionally names what was searched,
the window, sources covered, sources blocked or missing, and offers a widening.

## Copy

Absence is a result: _"No stories crossed a threshold"_, _"41 sources checked ·
38 returned · 3 blocked"_. Never _"Nothing to show"_, never _"we found"_.
