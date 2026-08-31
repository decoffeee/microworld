# Column primitives — implementation notes

`src/columns/` — `StatusBadge`, `statusColumn`, `dateColumn`, `booleanColumn`.

These were the three cells every list in the repo was re-implementing. The
consolidation is not about saving lines; it is about making the _vocabulary_ the
thing a module writes, so a status label and its colour exist in exactly one
place and cannot be spelled one way in a cell and another in a filter picker.

## What each one owns

| Export          | Owns                                                            |
| --------------- | --------------------------------------------------------------- |
| `StatusBadge`   | the badge itself — colour, label, unknown-value fallback        |
| `statusColumn`  | the cell **and** the filter options, both from one `tones` map  |
| `statusOptions` | the same map projected for a `Select` or a tab strip            |
| `dateColumn`    | one-line or BS-over-AD two-line dates, and the absent-date cell |
| `booleanColumn` | three-valued yes / no / not-known, optional icon channel        |

## Decisions

**`StatusToneMap` is keyed by the raw API enum value.** Not by a frontend slug.
A row arrives with `status: "under_classification"` and that string is the key,
so there is no translation layer to get wrong and no default branch that silently
maps two server values onto one label.

**An unmapped status renders verbatim in grey, never blank.** When the backend
grows a status the frontend has not been taught, the operator must see that
something changed. Swallowing it into an empty cell turns a deployment mismatch
into a silent data-integrity question.

**`key` is forced to the accessor** on every generated column. In server-query
mode `DataTableShell` sends filter keys verbatim as request parameters, so a
prettier `key` would produce a request the API does not understand. This is the
single most likely way to break a generated column, which is why it is not
configurable.

**`dateColumn` does not parse.** The Gunaso API sends every user-facing date
pre-formatted with a `<field>_bs` Bikram Sambat companion. Re-parsing an ISO
string in the browser re-times it into the viewer's timezone — for an incident
date recorded in Nepal time that is a wrong answer, not a cosmetic one. Callers
holding a genuinely raw value pass `format`.

**BS leads, AD is dimmed underneath.** Staff work in Bikram Sambat; every
neighbouring system quotes Gregorian back at them. Both have to be on screen, and
the working calendar has to be the one the eye lands on. When the BS companion is
missing on a row whose AD date is present the cell falls back to one line rather
than rendering an empty second row that reads as a bug.

**`booleanColumn` has three states, not two.** `null` is _not known_, which is a
different claim from "no" and must not collapse into it.

**`withIcon` adds a glyph, never replaces the word.** A bare tick column is
unreadable to a screen reader and ambiguous the moment two boolean columns sit
side by side.

## What is deliberately not here

No `linkColumn` and no `idColumn`. Both looked like candidates, but the link
target is always module-specific routing logic and the identifier's typography
(monospace, dictation-safe) is a decision about _that_ identifier. Generating
them would have produced a factory whose options list was longer than the cell.

## Related

- Consumer reference: `usage-doc/admin/columns.md`
- Actions: `packages/admin/docs/actions.md`
- The column contract itself: `src/shells/DataTableShell/DataTableShell.types.ts`
