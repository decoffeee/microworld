# Reviews Module AI Map

## Purpose

What is waiting for a verdict. One queue, three tabs (Waiting / Published /
Rejected), and one write: `POST .../moderate/`. `customers` "Review
moderation" is the whole contract.

## Module type

`[CONTAINED]`. One route, a list, a modal — but **no create, no edit, no
delete**. The modal is a verdict, not CRUD; do not scaffold any of the three.

## Route

`/reviews` → `app/(admin)/reviews/page.tsx` → `ModuleReviews` (orchestrator-owned).

## Entry files

- `reviews.tsx` — `ModuleReviews`
- `index.ts`

## Files

| File                           | Holds                                                                                                                                                |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `reviews.types.ts`             | `ReviewStatus`, `ReviewModeration` (the row), `ModerateReviewInput`                                                                                  |
| `reviews.constants.ts`         | Labels, `REVIEW_STATUS_TONES`, `REVIEW_TABS`, `reviewExcerpt`, `ReviewsErrorCode`, `reviewsErrorCode`/`Status`, `REVIEWS_ERROR`, `reviewsRefusalFor` |
| `reviews.keys.ts`              | `createQueryKeys("reviews")` — array form only                                                                                                       |
| `reviews.api.ts`               | The API seam. Real signatures, stubbed bodies, the `api.*` call in each docblock                                                                     |
| `reviews.fixtures.ts`          | The stand-in server. **Enforces the rules**, not just the shapes. Delete on go-live                                                                  |
| `reviews.hooks.ts`             | `useModerateReview` — the one mutation. The paginated read lives in `reviews.tsx`'s own `queryGetFn`                                                 |
| `reviews.columns.tsx`          | `buildReviewColumns` — the queue's one column set                                                                                                    |
| `reviews.tsx`                  | `/reviews` — `ModuleReviews`                                                                                                                         |
| `components/verdict-modal/`    | The evidence + two-peer-button decision — see risk 2                                                                                                 |
| `components/page-range-guard/` | Recovers from a translated out-of-range page — see risk 4                                                                                            |

## Common edit targets

| Task                                   | Files                                                                                                             |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Add/change a column                    | `reviews.columns.tsx`                                                                                             |
| Change the tab set or a tab's filter   | `reviews.constants.ts`'s `REVIEW_TABS`                                                                            |
| Change the verdict modal's fields/copy | `components/verdict-modal/verdict-modal.tsx`                                                                      |
| Add a new error code's message         | `reviews.constants.ts`'s `reviewsRefusalFor`                                                                      |
| Change fixture data                    | `reviews.fixtures.ts`                                                                                             |
| Go live (Phase 10)                     | `reviews.api.ts` (swap bodies for the docblock's `api.*` calls) + delete `reviews.fixtures.ts` in the same commit |

## State ownership

- Server data (the queue, the moderate mutation): React Query, via `reviews.hooks.ts` and `DataTableShell`'s own `queryGetFn`
- Which review is open in the modal: local `useState` in `reviews.tsx` (`moderating`)
- The modal's own note field: local `useState` in `components/verdict-modal` — **not** `FormWrapper`, see risk 2
- List query state (page, active tab, filters): `DataTableShell`'s own store

## Known risks — read before editing

**1. The search icon in the toolbar is unwired, on purpose.**
`customers` documents exactly one filter on this endpoint, `?status=`,
already spent on the three tabs. There is no `?q=`. `DataTableShell` renders
a search control the instant its toolbar is visible, tabs force the toolbar
visible, and the shell has no prop to hide search alone while keeping tabs —
`hideToolbar` would remove both. `searchScopeLabel` is set to say plainly
that the box searches nothing, rather than the shell's default "Searches all
fields", which would be a false claim here. **If `DataTableShell` ever grows
a way to hide search independently of tabs, this is the first place to
simplify** — same posture as `catalogue/stock/docs/AI.md`'s risk 5 on the
empty-state override it does not have either.

**2. `components/verdict-modal` is deliberately not a `FormWrapper` form.**
`FormWrapper.md`'s own gotcha: `validation` is captured once, at mount, and
never re-read. Publish and Reject have different requirements for the note —
reject needs one (`customers` "Review moderation": _"the note only ever
reaches the customer on rejection"_), publish does not (stored, surfaces
nowhere) — and nothing about _which button gets pressed_ is knowable at mount
time or expressible as one fixed Zod shape. A `superRefine` keyed off an
`approve` **form field**, set via `form.setFieldValue` immediately before
`handleSubmit()`, was considered and rejected: `FormWrapper.handleSubmit`
reads `formRef.current`, a ref written **during render** — one render behind
a synchronous `setFieldValue` in the same click handler, so the two peer
buttons would each validate against the _previous_ click's value. The modal
follows `orders/components/transition-panel`'s proven shape instead — plain
`useState` for `note`, each button validates and submits for itself. Full
reasoning in the component's own docblock.

**3. `CUSTOMERS_REVIEW_STATUS_INVALID` closes the modal and refreshes the
queue from the modal's own `onError`, not from `useModerateReview`.**
`customers` "Review moderation" · "Error → UI Behavior": _"Someone already
moderated this."_ + refresh. `useModerateReview` (`reviews.hooks.ts`) only
invalidates on **success** — the generic, always-correct case. The
stale-row case is handled at the call site in
`components/verdict-modal/verdict-modal.tsx`'s own `onError`, because
closing the modal is a UI decision the data-layer hook should not make on
every caller's behalf. Losing either half leaves a modal open over a review
that has already left the queue.

**4. An out-of-range page is translated to empty at the API layer, and
recovered from at the table layer.** Same two-half split as
`catalogue/stock`'s risk 4: `reviews.api.ts` catches the out-of-range 404
(`isPageOutOfRange`) and returns an empty, zero-total page; `PageRangeGuard`
watches for that shape through `headerRight` and resets to page 1. This is a
**documented assumption** for the reviews endpoint specifically — `customers`
does not restate the out-of-range-page rule itself; the app's cross-cutting
requirements generalise it from the one domain that states it explicitly
(`inventory` §9) as shared DRF paginator behaviour. Confirm before Phase 10.

**5. `reviewExcerpt` and the Review column's `truncate` are two independent
guards against the same fact — a review body is unbounded user text.**
`reviews.fixtures.ts`'s `R_LONGWINDED` seed exists to prove this, not just
the tones: it is several times longer than a normal review specifically so
the column's layout is exercised against a realistic worst case, not a
convenient one. Removing either guard (the character cap in
`reviewExcerpt`, or `truncate="end"` on the column's `Text`) leaves the other
to carry a case it was not sized for alone.

**6. The row action is `hidden`, not `disabled`, outside the Waiting tab.**
`customers` "Review moderation": a review must be `pending` to be
moderated — published/rejected are read-only history, with **no** "change my
mind" action (`customers`: _"cannot be re-moderated until the customer edits
it"_). `.claude/CLAUDE.md`'s own rule is hidden over disabled for a control
that is never reachable, not merely inconvenient right now.

**7. `is_edited` is not decorative.** An edited review **re-enters
`pending`** — `reviews.fixtures.ts`'s `R_EDITED` seed is `pending` with
`is_edited: true` for exactly this reason: it is the difference between a
first opinion and a second look, and the modal's evidence region says so in
words, not just the column's badge.

**8. `moderation_note` (read) and `note` (write) are never confused.**
`customers` "Review moderation": _"the write field is `approve` + `note`, not
`moderation_note`."_ Posting the read field is a missing-required-field
`VALIDATION_ERROR`. `reviews.api.ts`'s `moderateReview` docblock carries the
real payload shape; nothing in this module reads `moderation_note` back —
approval notes surface nowhere per the contract, and the queue does not
render rejection notes either (out of scope for this build).

## What not to touch

- The `useState`-based verdict modal — risk 2. Do not convert it to
  `FormWrapper` without solving the mount-captured-validation problem some
  other way first.
- The `onError` split between `reviews.hooks.ts` (success-only invalidation)
  and `components/verdict-modal` (the stale-row close-and-refresh) — risk 3.
- The `reviewExcerpt` character cap and the column's `truncate` — risk 5, and
  keep `R_LONGWINDED` in the fixture seed.
- `hidden` over `disabled` on the row action — risk 6.
- The `searchScopeLabel` override — risk 1. Do not silently drop it to the
  shell's default.
