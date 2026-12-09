# Audit Module AI Map

## Purpose

What happened, who did it, and when — read-only. The central, immutable,
cross-app activity history: `authenticate`, `inventory`, `company`, `content`,
`promotions` and `backups` emit into it — and historical `orders` / `customers`
events stay visible even though those screens were removed (owner decision); `audit` §"Endpoints" is the whole
contract, three endpoints, all read-only over HTTP.

**The one sentence every other fact here is subordinate to:** emission is
best-effort. A successful action may have no event. This log is an
aggregate, never proof that something did or did not happen. `audit.tsx`
renders that sentence above the table, unconditionally.

## Module type

`[MULTI_PAGE]`. A filtered, paginated log plus a dedicated event view — the
same shape as `catalogue/stock`'s queue-plus-ledger, for the same reason:
`DESIGN.md` Part 5F rules a paginated table out of an overlay, and an event
is the thing one operator sends another ("look at what happened here").

## Routes

| Route         | `app/` file                       | Renders           |
| ------------- | --------------------------------- | ----------------- |
| `/audit`      | `app/(admin)/audit/page.tsx`      | `ModuleAudit`     |
| `/audit/[id]` | `app/(admin)/audit/[id]/page.tsx` | `ModuleAuditView` |

## Files

| File                            | Holds                                                                                                                          |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `audit.types.ts`                | `AuditEvent`, `AuditChanges`, `AuditFacets`, the wire filters, and the screen's own `AuditFilterState`                         |
| `audit.constants.ts`            | Every sentence the requirements doc names, `OUTCOME_TONES`, `ACTOR_TYPE_LABELS`, the error-code helpers                        |
| `audit.utils.ts`                | The wire ⇄ screen filter translation, `isFiscalYear` (consecutive BS years, e.g. `2082/83`), the NPT day helper, the deep link |
| `audit.keys.ts`                 | `createQueryKeys` × 2 — events and facets, kept separate on purpose (risk 2)                                                   |
| `audit.api.ts`                  | The three `audit` calls, live                                                                                                  |
| `audit.hooks.ts`                | `useAuditFacets`, `useAuditEvent` — the paginated list read lives in `audit.tsx`'s own `queryGetFn`                            |
| `audit.columns.tsx`             | The list page's one column set                                                                                                 |
| `audit.tsx`                     | `/audit` — `ModuleAudit`                                                                                                       |
| `pages/view/audit-view.tsx`     | `/audit/[id]` — `ModuleAuditView`                                                                                              |
| `components/audit-filters-bar/` | Every filter control, and the record-timeline pinned banner — risk 1                                                           |
| `components/copyable-id/`       | A truncated, copyable UUID — shared by the list's Entity column and the view page's Context section                            |
| `components/changes-diff/`      | `changes` as a before/after diff, generic and `unknown`-valued                                                                 |
| `components/metadata-bag/`      | `metadata` as an open key/value bag, same posture as `changes-diff`                                                            |

## Known risks — read before editing

**1. Filter state is split across two components on purpose, and the split is not optional.**
`DataTableShell` fetches its own data and accepts no children, so a control
that needs the shell's own page-reset (`useTableStore`) has to render
_inside_ the shell — through `headerRight`, the only extension point that
does. But `forceFilters` is a prop `<DataTableShell>` needs _before_ it
renders its children, so the filter **values** have to live one level up, in
`audit.tsx`. `AuditFiltersBar` (rendered via `headerRight`) therefore takes
`value`/`onChange` rather than owning its own state — the usual
controlled-filter shape, scaled to ten. Moving
the state into `AuditFiltersBar` itself would silently break `forceFilters`,
because the parent would have nothing to compute it from.

**2. `auditEventKeys` and `auditFacetsKeys` are two factories, not one, and must stay that way.**
The facets query needs its own long `staleTime` and must never be
invalidated by anything that touches the event list — and there is nothing
in this module that ever writes, so nothing should ever invalidate either
key at all. Two factories make that fact visible instead of implicit.

**3. `success` drives `statusColumn` even though it is a real boolean, not a string enum.**
`audit.columns.tsx`'s Outcome column keys `OUTCOME_TONES` by the strings
`"true"`/`"false"` and reads `row.success` (a boolean) through it —
JavaScript coerces a boolean property access to its string form
(`tones[true]` reads `tones["true"]`), so this works at runtime even though
`statusColumn`'s generic wants a string union. See `audit.constants.ts`'s
docblock on `OUTCOME_TONES` before changing this column — a well-intentioned
"fix" to a string field would break the coercion this relies on.

**4. `?date_from=`/`?date_to=` name Gregorian, NPT-calendar-day bounds — never BS, and never a client-side conversion.**
`audit.utils.ts`'s `nptDay` converts an ISO instant to its NPT calendar day
using a **fixed UTC+5:45 offset**, which is exact and not the BS↔AD
lookup-table problem `lib/bs.ts` opts out of. Do not confuse the two: `nptDay`
is a timezone conversion (always correct, no table needed); a BS↔AD
conversion is the thing this app never does anywhere, including here. There
is deliberately no BS date picker — `?fiscal_year=` is the BS-aligned range
filter, typed by the operator and checked by `isFiscalYear` (two consecutive
years). The backend owns the BS calendar; this app never derives a fiscal year
from `created_at`.

**5. The record-timeline deep link is the module's one export a sibling needs, and it is a function, not a route.**
`auditRecordTimelineHref(entityType, entityId)` builds
`/audit?entity_type=…&entity_id=…&order=asc` — `audit` §"A record's timeline":
there is no per-record history endpoint, but this filter combination is one.
Every sibling module's record screen should link here rather than
constructing the query string by hand, so the shape only ever lives in this
one function.

**6. `entity_id` has no filter control — it only ever arrives pinned, via the deep link.**
`AuditFiltersBar` locks the Entity type select while `value.entityId` is set,
because changing it without also changing the pinned UUID would silently ask
for a UUID under a different type. "Show the full log" clears both together;
there is no way to edit `entity_type` while `entity_id` stays pinned, by
design.

**7. `PERMISSION_DENIED` hides the whole list page, not a row or a control.**
`audit` §8's own instruction: _"hide the audit UI."_ `audit.tsx` catches the
code via `DataTableShell`'s `onError` and swaps the entire shell for a plain
refusal. This is defensive rather than reachable in practice — permission
keys here are descriptive, not enforced, and the real gate is `is_staff`
(`audit` Gap 9) — but the digest is explicit enough to build for.

**8. `changes` and `metadata` are rendered generically, on purpose — there is no schema to type against.**
`ChangesDiff` and `MetadataBag` both run `Object.entries` over an
`unknown`-valued map and format each value with `audit.utils.ts`'s
`formatJsonValue`, which is safe against a nested object. Inventing a typed
shape for either would break the first time an emitting app added a key.

**9. `"staff"` renders, and is never offered as a filter.**
The tier was removed from the backend 2026-08-18, but historical rows may
still carry it. `audit.utils.ts`'s `offerableActorTypes` filters it out of
the Actor type dropdown's options; `ACTOR_TYPE_LABELS` and the view page's
`STAFF_ACTOR_HISTORICAL_NOTE` still render it wherever an event carries it.

**10. No `source` column, anywhere — not the list, not the view page's Context section is the exception.**
`audit` §9: only `authenticate` populates `source`, so a column would read
empty for every other app. The view page's Context section deliberately does
not list it either, for the same reason — `entity_type` and `source` both
look structured (`app.model`) but that shape is a convention, never parsed
anywhere in this module.

## What not to touch

- The two-component filter-state split (risk 1) — do not move state into
  `AuditFiltersBar`.
- The separate `auditEventKeys`/`auditFacetsKeys` factories (risk 2).
- The boolean-via-string-keyed-tones trick on the Outcome column (risk 3).
- `nptDay`'s fixed-offset conversion and the absence of any BS↔AD conversion
  anywhere in this module (risk 4).
- `auditRecordTimelineHref` as the one place the deep-link URL shape is built
  (risk 5).
- The locked Entity type select while `entity_id` is pinned (risk 6).
- The `AUDIT_NOT_PROOF_NOTE` sentence, and its unconditional placement above
  the table — it is not decoration.
