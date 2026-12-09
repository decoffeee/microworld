# Hero Module AI Map

## Purpose

`/storefront/hero` — **the slides at the top of the storefront's home page.** Each
slide is a product, a YouTube video, a quote, an optional display price and an
optional window. At most **20**.

Contract: `docs/api-contracts/content.md` → Home hero. Plan of record:
`docs/requirements/mwi-admin-rebuild.md` → Module 1.

## Module type

`[CONTAINED]` — one route, `ModalTableShell`. Create and edit are one short modal
form; everything else is on the row.

## Route

| Route              | `app/` file                            | Renders      |
| ------------------ | -------------------------------------- | ------------ |
| `/storefront/hero` | `app/(admin)/storefront/hero/page.tsx` | `ModuleHero` |

Admin and superadmin alike — no `useCanUse` gate, no superadmin-only control.

## The one thing to know first

**The shell's toolbar is hidden on purpose, and Add is this module's own.**

The hero list takes no `?q=`, holds at most 20 rows and is fetched in one request,
so the shell runs in client mode with `hideToolbar`. That removes the search box —
which is what makes ↑/↓ safe: the rows on screen are always the full list in
server order, so a move never swaps with a row the operator cannot see.
`HeroHeaderActions` replaces the toolbar's Add (and shows `n / 20`); at the cap it
is `aria-disabled` with the reason in a tooltip, which the shell's own Add cannot
express. The shell's bulk bar is off too (`disableActions`) — delete is the row
menu's, in one place.

## Read by task

| Task                                 | Read                                                                                                                     |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Change a column                      | `hero.columns.tsx` (module-scope; cells read the list through `HeroContext`)                                             |
| Change a form field                  | `components/hero-form/HeroFormFields.tsx`, then `hero.schema.ts`, `hero.utils.ts` (`toHeroFormValues` / `toHeroPayload`) |
| Change what the server refuses, says | `hero.utils.ts` → `heroRefusalFor`, `serverFieldError`                                                                   |
| Change the reorder                   | `hero.hooks.ts` → `useMoveHeroSlide`, then `lib/positions.ts`                                                            |
| Change the cap                       | `hero.constants.ts` → `HERO_CAP`, `CAP_REASON`                                                                           |
| Change an endpoint                   | `hero.api.ts` (every function names its method and path)                                                                 |

## Files

| File                              | Holds                                                                                       |
| --------------------------------- | ------------------------------------------------------------------------------------------- |
| `hero.tsx`                        | `ModuleHero` — the shell, the context provider, the create/edit wrappers that keep refusals |
| `hero.types.ts`                   | `HeroSlideAdmin`, `HeroListResult`, `HeroSlideWrite`, `HeroFormValues`, `HeroServerErrors`  |
| `hero.constants.ts`               | `HERO_CAP`, the endpoint path, field limits, helper texts, `EMPTY_HERO_FORM`                |
| `hero.schema.ts`                  | Zod: required fields, the YouTube pattern (mirrors the digest), price, window order         |
| `hero.keys.ts`                    | `heroKeys` (`createQueryKeys("hero-slides")`)                                               |
| `hero.api.ts`                     | list / create / update / publish / position / remove                                        |
| `hero.hooks.ts`                   | the list query, publish and delete mutations, `useMoveHeroSlide`                            |
| `hero.context.ts`                 | `HeroContext` — rows, total, move, last refusal — the seam into columns and form            |
| `hero.columns.tsx`                | `HERO_COLUMNS`                                                                              |
| `hero.utils.ts`                   | form ↔ wire, Nepal-time display, error-code helpers                                         |
| `components/hero-form/`           | `HeroForm` (`FormWrapper`) + `HeroFormFields`                                               |
| `components/hero-order-cell/`     | ↑/↓ for one row                                                                             |
| `components/hero-row-actions/`    | Edit · Publish/Unpublish · Delete (confirm)                                                 |
| `components/hero-header-actions/` | `n / 20` and Add                                                                            |

## Behaviour that is easy to get wrong

- **One cache entry, two readers.** The shell (client mode) and `useHeroSlides`
  share `heroKeys.lists()` and the `{ rows, total }` shape from `listHeroSlides`.
  Change one and the other breaks.
- **Page size is 100, not 20.** The cap is unlocked server-side, so a race can
  overshoot it; asking for the maximum shows an overshoot instead of hiding it on
  page 2. `total` is `meta.count`; at or above 20, Add is disabled.
- **`position` is never in the form.** A create appends; a reorder is one PATCH per
  moved slide via `useMovePosition` (a tied list is renumbered on the first move).
- **Windows are Nepal wall time** in the form and `+05:45` on the wire
  (`toHeroPayload`). `null` clears `shows_from` / `shows_until` / `display_price`
  — and nothing else.
- **State is `LiveState`.** `visible` is `is_visible`. "Not shown" (live, but the
  storefront hides the product) is red with a tooltip; the API names no cause.
- **Refusals reach the form.** The shell's mutation owns the request, so
  `createSlide` / `editSlide` in `hero.tsx` catch the error, keep
  `{ code, details, submitted }` in state and rethrow (the shell still notifies and
  stays open). A field shows `details[field][0]` only while it still holds the
  submitted value, so editing clears it. `CONTENT_HERO_FULL` (filed under
  `details.product`) is a notification, never an inline error.
- **A 404 on write** (the product was deleted in inventory, which deletes its
  slides) notifies "deleted in the meantime" and reloads the list.

## Output contract

| State                | Where                                                                     |
| -------------------- | ------------------------------------------------------------------------- |
| Loading, empty       | the shell's table skeleton and empty state                                |
| Request-failed       | the shell's error state with Retry                                        |
| Pending mutation     | the modal's Save; ↑/↓ wait on `movePending`; the row menu notifies        |
| Cap reached          | Add `aria-disabled` + tooltip reason; server `CONTENT_HERO_FULL` notifies |
| Field errors         | inline, from client validation then `error.details`                       |
| Permission-denied    | N/A — admin and superadmin may both do everything                         |
| Read-only / conflict | N/A — last write wins                                                     |
