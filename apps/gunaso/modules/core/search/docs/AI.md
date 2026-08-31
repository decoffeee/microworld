# Search — AI map

**The question:** does this complaint already exist, and where is it?

A **`ContainedModule`** — one query box, one flat grid of results, no nested routes.
Source of truth: UC-003 in `.references/ux-flows/use-cases.md` and
`.references/ux-flows/wireframes/search.html`.

| Route     | Page         | Answers                                   |
| --------- | ------------ | ----------------------------------------- |
| `/search` | `search.tsx` | which complaint matches this ID or title? |

| File                  | Role                                                                          |
| --------------------- | ----------------------------------------------------------------------------- |
| `search.tsx`          | `ModuleSearch` — the box, the scope note, and the five output states          |
| `search.api.ts`       | **the integration seam** — read this before wiring an API                     |
| `search.fixtures.ts`  | the dummy filter over `SEED_COMPLAINTS`; delete it when the endpoint lands    |
| `search.hooks.ts`     | `searchKeys` + `useComplaintSearch` — debounced query, N/A submit button      |
| `search.constants.ts` | debounce timing + idle/no-results copy (scope strings come from the registry) |
| `search.types.ts`     | `SearchResult`, `SearchResponse`                                              |

## Why not `DataTableShell`

This searches exactly two fields — Complaint ID and title — and returns a flat
list an operator scans, not sorts or filters. A table implies columns, and
columns imply filters that this endpoint does not have. The registry already
owns the `DataTableShell` experience for the five real filters (status,
channel, identity, date, fiscal year); this screen is not a second, smaller
version of that page.

## Identity is not searchable — this is the whole point of the module

A complainant's name, phone, or email will never surface a row here, even
though `SEED_COMPLAINTS` (via `SEED_PEOPLE`) technically carries that data.
`search.fixtures.ts` filters on `title` and `publicId` only — never add a
third field to that filter, whatever a future ticket asks. The scope is stated
**permanently** under the search box (not only in the no-results state),
because an operator who types a phone number gets silence and has to be able
to see why without guessing.

`SEARCH_SCOPE_LABEL` and `SEARCH_PLACEHOLDER` are imported from
`modules/core/registry`, not redeclared — the registry wrote this vocabulary
first for the same rule (UC-003) and its own search box uses the same two
constants via `DataTableShell`'s `searchScopeLabel`/`searchPlaceholder` props.

## Three states before/around results, not two

- **Idle** — no query typed yet. Distinct from no-results: nothing was asked,
  so nothing failed.
- **No-results** — a query ran and matched nothing. Expected, not a fault
  (UC-003) — repeats the scope and links to `/registry` as the way to narrow
  by category, place, status, or date.
- **Results** — a responsive `SimpleGrid` of cards (3 columns at `lg`, 2 at
  `sm`, 1 below); title links to `/complaints/{id}`, the line below it uses
  `ComplaintStatusChip` and `BsDate` from `@/components`.

`useComplaintSearch` in `search.hooks.ts` returns `trimmedQuery` alongside the
query result specifically so the page can tell "idle" apart from "loading" —
`useQuery` reports `isPending: true` for both while `enabled` is false.

## Debounced, not submit-gated

`search.hooks.ts` fires on a 300ms debounce rather than an explicit Search
button — see the doc comment there for why a submit button would be the wrong
amount of friction for a two-field lookup. If a future requirement needs an
explicit submit (e.g. the query becomes expensive), that is a hook change, not
a component change — `search.tsx` only reads `useComplaintSearch`'s output.

## This is not the richer cross-field search

Content, geography, category, and date-range search live behind the
registry's filtered list (`registry.types.ts` → `ComplaintListParams`), not
here. If a future endpoint widens `q` to those fields, that is a new module's
contract to write, not a silent widening of `SEARCH_ENDPOINT` — the permanent
scope label on this page would become false the day the backend outgrew it
without this module being told.

## Output-contract states

| State                                  | Where it lives                                                                                                        |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Idle (before any query)                | `search.tsx` — `idle` branch, `IDLE_MESSAGE`                                                                          |
| Loading                                | `search.tsx` — `loading` branch, three `Skeleton` cards in the same grid                                              |
| No-results                             | `search.tsx` — `results.length === 0` branch, repeats scope + link                                                    |
| Request-failed                         | `search.tsx` — `failed` branch, retry button calls `refetch()`                                                        |
| Empty                                  | **N/A** — no state where the endpoint succeeds with an empty scope; only an empty result set, which no-results covers |
| Permission-denied                      | **N/A** — gunaso has no auth yet                                                                                      |
| Read-only, archived, conflicting-edits | **N/A** — this page mutates nothing; it only navigates                                                                |

## Do not

- Do not widen the fixture filter (or a future real endpoint call) to
  `description`, `staffSummary`, or any identity field.
- Do not turn this into a `DataTableShell` — see "Why not" above.
- Do not add a Search submit button; the debounce is deliberate.
- Do not redeclare `SEARCH_SCOPE_LABEL` / `SEARCH_PLACEHOLDER` — import from
  the registry.
- Do not build a mock API; the seam is `search.api.ts`.
