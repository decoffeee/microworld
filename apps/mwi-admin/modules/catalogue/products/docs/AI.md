# Products Module AI Map

## Purpose

`/catalogue/products` · `/new` · `/[id]` — which products are ready to sell,
and which are stuck. The largest surface in the build: records, SKUs, media,
and the publish gate. Contract: `inventory` 1.16.1.

## Module type

`[MULTI_PAGE]`. List on `DataTableShell`, `/new` a four-field `FormShell`
form, `/[id]` a **six-tab workbench with no `FormShell`** — see risk 1.

## Routes

| Route                      | `app/` file                                    | Renders             |
| -------------------------- | ---------------------------------------------- | ------------------- |
| `/catalogue/products`      | `app/(admin)/catalogue/products/page.tsx`      | `ModuleProducts`    |
| `/catalogue/products/new`  | `app/(admin)/catalogue/products/new/page.tsx`  | `ModuleProductNew`  |
| `/catalogue/products/[id]` | `app/(admin)/catalogue/products/[id]/page.tsx` | `ModuleProductEdit` |

## Files

| File                                                                                        | Holds                                                                                                                                                        |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `products.tsx`                                                                              | The list — `DataTableShell`, server mode, server `?ordering=`, tri-state featured filter                                                                     |
| `products.types.ts`                                                                         | Row/Detail (with `primary_image_url`, `price_min/max`, `stock_total`, `video_url`), `VariantAdmin`, `Image`, `RelatedLink`, `ProductAdminOrdering`, forms    |
| `products.constants.ts`                                                                     | Status tones, explainers, `ProductsErrorCode`, `productsErrorCode`/`Details`/`HttpStatus`, `productsRefusalFor`, `variantWriteMessage`/`relatedWriteMessage` |
| `products.keys.ts`                                                                          | `productKeys` — one `createQueryKeys("products")`                                                                                                            |
| `products.api.ts`                                                                           | The API seam; owns the `attribute_value_ids`↔`coordinates` and money-string mappings and the out-of-range-page absorb                                        |
| `products.hooks.ts`                                                                         | **Click-triggered mutations only** — see risk 2                                                                                                              |
| `products.utils.ts`                                                                         | `toOrdering`, coordinate/facet flattening, spec group↔rows, publish blockers, the leaf-category picker helpers                                               |
| `products.columns.tsx`                                                                      | List columns — a function (`buildProductColumns`) because category/brand filter dynamically                                                                  |
| `pages/new/product-new.tsx`                                                                 | `FormWrapper` + `FormShell`, four fields, `POST` creates a draft                                                                                             |
| `pages/edit/product-edit.tsx`                                                               | The six-tab workbench, `ModuleProductEdit`                                                                                                                   |
| `components/product-identity-fields/`                                                       | `name`→`slug`→`brand`→`category`, shared by `/new` and Basics. Slug is the shared `SlugField` from `@/components`                                            |
| `components/product-category-select/`                                                       | The leaf-only, department-grouped category `Select`                                                                                                          |
| `components/basics-tab/`                                                                    | One `FormWrapper`, `PATCH /products/<id>/`; `video_url`; live-slug confirm; attribute refetch after a category change                                        |
| `components/variants-tab/` + `components/variant-form/` + `components/variant-axis-fields/` | The variant table, its modal (SKU upper-cased as typed), and the axis-completeness guard (risk 3)                                                            |
| `components/specifications-tab/`                                                            | Accordion of groups → rows, client-side duplicate check before submit                                                                                        |
| `components/attributes-tab/`                                                                | Non-axis `MultiSelect`s only — axis attributes are never rendered here (risk 4)                                                                              |
| `components/images-tab/` + `components/image-describe-form/`                                | Dropzone → describe step → upload; `AuthedImage` thumbs (`?w=320`) and preview (`?w=1024`); `Radio.Group` for `is_primary`                                   |
| `components/related-tab/`                                                                   | Table + add modal; shared `ProductPicker` with `excludeIds` = this product + already linked                                                                  |
| `components/publish-readiness-strip/`                                                       | The persistent pre-publish blocker strip                                                                                                                     |
| `components/blocked-dialog/`                                                                | The one shape every "no, and here's why" dialog takes                                                                                                        |
| `components/product-edit-states/`                                                           | Loading/NotFound/Failure for `/[id]`                                                                                                                         |
| `components/slug-field/`                                                                    | **Emptied — to be deleted** (`git rm -r`). Superseded by `@/components` `SlugField`; nothing imports it                                                      |

## Known risks — read before editing

**1. `/[id]` has no `FormShell`, on purpose.** `forms.md` §0: six tabs write
six endpoints and no call saves a product whole. Basics/Specifications/
Attributes are `FormWrapper`-only forms (one save each); Variants/Images/
Related are tables with a modal. Do not wrap the page in `FormShell` — there
is no single submission to shell around.

**2. Every `FormWrapper`-submitted write calls `products.api.ts` directly
inside `finalSubmitFn` — none of them has a `useAppMutation` hook.**
`mint-module-builder/reference/contained-multi-page.md` Step 7: `finalSubmitFn`
already owns the failure notification; wrapping an always-notifying
`useAppMutation` inside it double-notifies. `products.hooks.ts` only holds
click-triggered mutations (Publish, Archive, Delete, variant/image/related
delete, the Active switch, the primary-image radio). Adding a hook for Basics/
Specifications/Attributes/the Variant or Related modals rebuilds this bug.

**3. Axis completeness is enforced by construction, not by validation.**
`inventory` §9: the server accepts a variant missing an axis and never reports
it. `VariantAxisFields` renders one **required** `Select` per variant-axis
attribute of the product's type — there is no way to submit with one unset.
Do not turn this into an optional field with a Zod `.min(1)` "helper"; the
guard has to be structural.

**4. The Attributes tab renders only non-axis attributes.** Sending an axis
value to `PUT …/attributes/` is `INVENTORY_VARIANT_COORDINATES_INVALID`. The
tab prevents the error by never offering the axis attributes at all, plus a
line naming them and pointing at Variants — do not add a "show all
attributes" toggle.

**5. `attribute_value_ids` on write, `coordinates` on read.** The mapping
lives in `products.utils.ts` (`axisValuesToIds`/`coordinatesToAxisValues`,
`facetValuesToIds`/`attributeLinksToFacetValues`) and is called from
`products.api.ts` only. No component ever builds that array by hand.

**6. `product_type` is auto-copied from the category and never offered as a
field.** `ProductCategorySelect` shows it as a read-only line. Changing the
category **is refused while variants carry coordinates of the old type** —
`BasicsTab` shows an inline `Alert` when `category` is dirty and
`hasCoordinatedVariants(product.variants)`. A move that changes the type also
**deletes the product's old attribute links** (1.13.0): a second `Alert` says
so while links exist, and a saved category change invalidates the attribute and
attribute-value lists (`attributeKeys`/`attributeValueKeys` from taxonomy) as
well as the detail, so the Attributes tab re-reads.

**7. Only `DELETE /products/<id>/` and `DELETE /variants/<id>/` are
superadmin-gated.** `useCanUse("inventory.product.delete")` /
`("inventory.variant.delete")`. Image delete and related unlink are
**admin-available** — never gate those.

**8. Refusals that become dialogs, not toasts.** `useAppMutation` still toasts
the one-line `productsRefusalFor` sentence; the caller `mutateAsync`es and adds
the dialog:

| Code                                                 | Where                                 | Dialog                                                          |
| ---------------------------------------------------- | ------------------------------------- | --------------------------------------------------------------- |
| `INVENTORY_VARIANT_DELETE_BLOCKED` (409)             | variant delete                        | "Deactivate instead" action                                     |
| `INVENTORY_PRODUCT_PUBLISH_BLOCKED` (400) on variant | deactivate, delete of a variant       | "Archive the product first" (last active variant / last images) |
| `INVENTORY_PRODUCT_PUBLISH_BLOCKED` (400) on image   | image delete                          | last image of a published product                               |
| `INVENTORY_PRODUCT_PUBLISH_BLOCKED` (400) on publish | header Publish                        | the blocker list with deep links                                |
| `INVENTORY_PRODUCT_DELETE_BLOCKED` (400)             | product delete                        | why only a never-published draft can go                         |
| `…_COORDINATES_TAKEN` / `_INVALID`, taken SKU        | variant modal (`variantWriteMessage`) | form-level message; SKU text read from `details.sku`            |
| `VALIDATION_ERROR` vs `NOT_FOUND`                    | related add (`relatedWriteMessage`)   | 400 = bad body, 404 = well-formed id that does not exist        |

The variant delete is confirmed first and says **how many images go with it**
(their files too, 1.13.0); the mutation invalidates the detail, which carries
`images`, so the Images tab refetches.

**9. List pagination goes through `listParams()` from `@/lib/pagination`,
and an out-of-range page is absorbed in `products.api.ts`'s `listProducts`**
(`isPageOutOfRange`), never surfaced to `DataTableShell` as an error. An unknown
`?category=<uuid>` is also a 404 (Gap 9) — page 1 shows it as an error, which is
the honest outcome for a stale filter.

**10. Ordering is server-side and single-key.** `name`, `created_at`
(hidden by default) and `updated_at` are `sortable`; `toOrdering` turns the
shell's primary sort into `?ordering=` (`-` prefix for descending) and drops any
other field. `price`, `stock` and the rest carry no arrow — the endpoint cannot
order by them, and a sort that does nothing is a lever with no linkage.
`lib/pagination.ts`'s docblock still says no admin list takes `ordering`; it is
out of date for this endpoint, and `ordering` rides in `filters`, which reaches
the wire unrenamed.

**11. The featured filter is tri-state, keyed `featured`.** Since 1.13.0
`?featured=false` means "not featured", so the column's select offers
Featured / Not featured and clearing it is "any". The column's `key` is
`featured` (the API param) while its accessor is `is_featured` — the shell
sends filter keys verbatim. Values are the strings `"true"`/`"false"`; anything
else is a 400, so "any" is absence, never an empty string.

**12. Images are `AuthedImage` everywhere, URL as returned.** A draft's bytes
need the bearer token a bare `<img src>` cannot send. List thumbnail and gallery
thumbs pass `productWidth={320}`; the eye-button preview passes `1024`. Never
prefix, rewrite or hand-build the path (`toApiPath` does the only transformation).

**13. The slug is the shared `SlugField`.** Edit passes `published` and
`savedValue` (via `ProductIdentityFields`' `published`/`savedSlug`); Basics also
confirms a live slug change in `finalSubmitFn` (no redirect exists).

## What not to touch

- The absence of `FormShell` on `/[id]` — risk 1.
- Adding a `useAppMutation` hook for a `FormWrapper`-submitted write — risk 2.
- `VariantAxisFields`' one-required-`Select`-per-axis shape — risk 3.
- The Attributes tab's non-axis-only filter — risk 4.
- The `attribute_value_ids`/`coordinates` mapping's location (`products.utils.ts` + `products.api.ts` only) — risk 5.
- The category-change guards in `BasicsTab` — risk 6.
- The superadmin gate on product/variant delete only — risk 7.
- The `featured` column key — risk 11.
- `keepMounted={false}` on the workbench's `Tabs.Panel`s — six queries on first paint otherwise.
- `light-dark()` anywhere — this app's pipeline lowers it into nothing; use `[data-mantine-color-scheme="dark"]`.
