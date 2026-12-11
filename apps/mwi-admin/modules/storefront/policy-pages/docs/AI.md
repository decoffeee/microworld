# Policy Pages Module AI Map

## Purpose

`/storefront/pages` · `/new` · `/[id]` — the pages shoppers read before they
buy (terms, shipping, returns). Staff-authored Markdown, published or draft.
Contract: `docs/api-contracts/content.md` → Pages.

## Module type

`[MULTI_PAGE]`. List on `DataTableShell`; `/new` and `/[id]` are **one shared
`FormWrapper` + `FormShell` editor**.

## Routes

| Route                    | `app/` file                                  | Renders                |
| ------------------------ | -------------------------------------------- | ---------------------- |
| `/storefront/pages`      | `app/(admin)/storefront/pages/page.tsx`      | `ModulePolicyPages`    |
| `/storefront/pages/new`  | `app/(admin)/storefront/pages/new/page.tsx`  | `ModulePolicyPageNew`  |
| `/storefront/pages/[id]` | `app/(admin)/storefront/pages/[id]/page.tsx` | `ModulePolicyPageEdit` |

## Files

| File                                 | Holds                                                                                       |
| ------------------------------------ | ------------------------------------------------------------------------------------------- |
| `policy-pages.tsx`                   | The list — server mode, `?q=`, client-side Published/Drafts tabs, no bulk actions           |
| `policy-pages.types.ts`              | `PageAdmin`, `PageAdminRow`, `PageCreate`/`PageUpdate`, `PageState`, `PolicyPageFormValues` |
| `policy-pages.constants.ts`          | State tones, tabs, limits, copy, `policyPagesErrorCode`/`Details`, `policyPagesRefusalFor`  |
| `policy-pages.keys.ts`               | `policyPageKeys`                                                                            |
| `policy-pages.api.ts`                | list (absorbs the out-of-range 404), get, create, update, `setPagePublished`, remove        |
| `policy-pages.hooks.ts`              | `usePolicyPage`, click-triggered mutations only (row/header publish, delete)                |
| `policy-pages.schema.ts`             | The editor's Zod schema, including `markdownProblem`                                        |
| `policy-pages.utils.ts`              | form ↔ record mapping, `editorKey`, `applyPageErrors`                                       |
| `policy-pages.confirm.tsx`           | Unpublish, delete and slug-change confirmations                                             |
| `policy-pages.columns.tsx`           | `buildPolicyPageColumns`                                                                    |
| `components/policy-page-editor/`     | `FormWrapper` + `FormShell`, create vs update `finalSubmitFn`                               |
| `components/policy-page-fields/`     | `title` → `slug` → `body` → Search engines (collapsed)                                      |
| `components/policy-page-status-bar/` | State badge + Publish/Unpublish                                                             |
| `components/policy-page-states/`     | Loading / NotFound / Failure for `/[id]`                                                    |
| `pages/new/`, `pages/edit/`          | The two route entries                                                                       |

Shared assets used (not owned): `MarkdownField`, `markdownProblem`, `SlugField`
from `@/components`; `@/lib/api`, `@/lib/bs`, `@/lib/pagination`.

## Known risks — read before editing

**1. Publish is its own PATCH and is never part of Save.** `is_published` is not
a form value. The header button (`PolicyPageStatusBar`) patches only
`{ is_published }`, so unsaved edits survive it. `editorKey` deliberately
excludes `is_published` and `updated_at` for that reason — adding either remounts
the form and silently drops edits.

**2. `initial` is read once, so the editor is keyed.** `editorKey` =
id + `last_updated_at` + slug + SEO fields. After a save the cache is set from the
response, the key moves, and the form remounts from the server's NFC-normalised,
trimmed copy. A save that changes nothing leaves the form dirty — accepted.

**3. Save calls `policy-pages.api.ts` directly inside `finalSubmitFn`.** It owns
the failure notification; wrapping an always-notifying `useAppMutation` would
show the error twice. `policy-pages.hooks.ts` is click-triggered mutations only.

**4. Server errors reach fields through a ref.** `finalSubmitFn` runs outside the
form's context, so `PolicyPageFields` registers `form.setFieldError` into a ref
held by the editor. `CONTENT_PAGE_SLUG_TAKEN` (409) → slug "Already in use";
`CONTENT_PAGE_BODY_UNSAFE` → under the body, `details.body` verbatim;
`VALIDATION_ERROR` → per field. Do not share a slug handler with inventory
(its conflicts are `VALIDATION_ERROR`).

**5. Changing the slug of a published page confirms before saving.** No redirect
exists — the old address 404s. `SlugField` warns inline; `confirmSlugChange`
blocks the save. The editor reads `is_published` from the query cache, not its
prop, so a header Publish that landed after mount is honoured.

**6. Tabs filter the current page only.** The API has no status filter. The
header count and page buttons describe the unfiltered set (`forceFilter`'s
limit). Columns are not sortable: the order is fixed (title → slug).

**7. "Last updated" is the shoppers' date, not the edit date.** `last_updated_at`
moves only on a title/body change — never on publish, slug or SEO edits. The
list column ("Shoppers see") and the editor line use it; the note under the body
says so.

**8. Out-of-range `?page=` is absorbed in `listPages`** (`isPageOutOfRange`), so
deleting the last row of the last page never renders a failure.

## What not to touch

- `is_published` in the form values, or `updated_at` in `editorKey` — risk 1, 2.
- A `useAppMutation` around Save — risk 3.
- The ref bridge in `PolicyPageFields` / `PolicyPageEditor` — risk 4.
- A second slug field, Markdown renderer or confirm for slug changes — shared
  assets own those.
