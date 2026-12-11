# Home Browse Module AI Map

## Purpose

`/storefront/browse` — **the category tabs on the storefront home's "Browse
based on categories" section.** Each row pins one category, with an optional tab
label, a published flag and a place in the order. At most **12**. The storefront
shows each published, visible tab with the category's top 16 products, ranked by
the backend (featured → 30-day page views → newest; subcategories included).

Contract: `docs/api-contracts/content.md` → Home Browse sections (content 1.4.0).
Plan of record: `docs/requirements/home-category-tabs.md`. The storefront side
is `apps/mwi-web/modules/home/sections/category`.

## Module type

`[CONTAINED]` — one route, `ModalTableShell`. Pin and edit are one three-field
modal form; everything else is on the row. Built on the hero module's pattern,
file for file — read `../hero/docs/AI.md` for the reasoning shared by both.

## Route

| Route                | `app/` file                              | Renders            |
| -------------------- | ---------------------------------------- | ------------------ |
| `/storefront/browse` | `app/(admin)/storefront/browse/page.tsx` | `ModuleHomeBrowse` |

Admin and superadmin alike — no `useCanUse` gate.

## The one thing to know first

**"Not shown" has two causes, and only one is in the admin data.** A published
section is off the storefront when its category (or department) is inactive —
`is_visible: false` — **or** when the category has no product the storefront
lists, which `HomeSectionAdmin` does not say. So the module also reads the
storefront's own `GET /content/public/home-sections/` (a public endpoint ignores
the staff token) and marks a published, visible section missing from it as "no
listed products". While that read is pending or failed, `shown` is `undefined`
and no such cause is claimed.

**No brand narrowing, no icon.** A tab is the category's own image and the
label; an Apple-only tab is an Apple subcategory pinned here.

## Read by task

| Task                                 | Read                                                                                                         |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Change a column                      | `home-browse.columns.tsx`, the cells under `components/`                                                     |
| Change a form field                  | `components/home-browse-form/HomeBrowseFormFields.tsx`, then `home-browse.schema.ts`, `home-browse.utils.ts` |
| Change the picker's options          | `HomeBrowseFormFields.tsx` → `categoryGroups`, `home-browse.utils.ts` → `buildCategoryOptions`               |
| Change the Storefront state          | `components/home-browse-state-cell`, `home-browse.utils.ts` → `notShownReasonFor`                            |
| Change what the server refuses, says | `home-browse.utils.ts` → `homeSectionRefusalFor`, `serverFieldError`                                         |
| Change the reorder                   | `home-browse.hooks.ts` → `useMoveHomeSection`, then `lib/positions.ts`                                       |
| Change an endpoint                   | `home-browse.api.ts`                                                                                         |

## Files

| File                                     | Holds                                                                                          |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `home-browse.tsx`                        | `ModuleHomeBrowse` — the shell, the context provider, the pin/edit wrappers that keep refusals |
| `home-browse.types.ts`                   | `HomeSectionAdmin`, list result, write body, form values, server errors, `CategoryOption`      |
| `home-browse.constants.ts`               | cap 12, paths, heading limit, not-shown reasons, helper texts, `EMPTY_HOME_SECTION_FORM`       |
| `home-browse.schema.ts`                  | Zod: category required, heading ≤ 80 trimmed                                                   |
| `home-browse.keys.ts`                    | `homeSectionKeys` (admin list), `publicHomeSectionKeys` (the storefront read)                  |
| `home-browse.api.ts`                     | list / create / update / publish / position / remove, `listShownHomeSectionIds`                |
| `home-browse.hooks.ts`                   | list, public read, category options, publish + unpin mutations, `useMoveHomeSection`           |
| `home-browse.context.ts`                 | `HomeBrowseContext` — rows, total, shown ids, categories, move, last refusal                   |
| `home-browse.columns.tsx`                | `HOME_BROWSE_COLUMNS`                                                                          |
| `home-browse.utils.ts`                   | form ↔ wire, category paths, not-shown cause, error helpers                                    |
| `components/home-browse-form/`           | `HomeBrowseForm` (`FormWrapper`) + `HomeBrowseFormFields`                                      |
| `components/home-browse-category-cell/`  | name, "inactive", the path below                                                               |
| `components/home-browse-state-cell/`     | `LiveState` with the per-row cause                                                             |
| `components/home-browse-order-cell/`     | ↑/↓ for one row                                                                                |
| `components/home-browse-row-actions/`    | Edit · Publish/Unpublish · Unpin (confirm)                                                     |
| `components/home-browse-header-actions/` | `n / 12` and "Pin category"                                                                    |

## Behaviour that is easy to get wrong

- **One cache entry, two readers** — the shell and `useHomeSections` share
  `homeSectionKeys.lists()` and `{ rows, total }`, as in the hero.
- **Every write also invalidates the public read**, because publishing, moving
  or unpinning changes what the storefront shows.
- **The picker disables categories pinned by another section** (one per
  category); the section being edited keeps its own. Inactive categories stay
  pickable — a section may be staged.
- **Category options come from the taxonomy's cache** (`useCategoryTree`,
  `useDepartments`) — no second category query. A
  `CONTENT_HOME_SECTION_CATEGORY_INVALID` refusal reloads it.
- **`CONTENT_HOME_SECTIONS_FULL` is a notification**, never inline, though it is
  filed under `details.category`.
- **Deleting the category in inventory deletes its section** — a later PATCH
  404s; the module notifies and reloads.

## Output contract

| State                | Where                                                                                  |
| -------------------- | -------------------------------------------------------------------------------------- |
| Loading, empty       | the shell's table skeleton and empty state                                             |
| Request-failed       | the shell's error state with Retry                                                     |
| Public read failed   | `shown` stays `undefined`; no "no listed products" cause; nothing else changes         |
| Pending mutation     | the modal's Save; ↑/↓ wait on `movePending`; the row menu notifies                     |
| Cap reached          | "Pin category" `aria-disabled` + tooltip; server `CONTENT_HOME_SECTIONS_FULL` notifies |
| Field errors         | inline, from client validation then `error.details`                                    |
| Permission-denied    | N/A — admin and superadmin may both do everything                                      |
| Read-only / conflict | N/A — last write wins                                                                  |
