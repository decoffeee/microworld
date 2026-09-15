# Products Module AI Map

## Purpose

`/catalogue/products` · `/new` · `/[id]` — which products are ready to sell,
and which are stuck. The largest surface in the build: records, SKUs, media,
and the publish gate.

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
| `products.tsx`                                                                              | The list — `DataTableShell`, server mode, no sort, a featured `Switch` toggle                                                                                |
| `products.types.ts`                                                                         | `ProductAdminRow`/`Detail`, `VariantAdmin`, `VariantCoordinate`, `Image`, `SpecificationRow`, `ProductAttributeLink`, `RelatedProductRef`, form-value shapes |
| `products.constants.ts`                                                                     | Status tones, every explainer, `ProductsErrorCode`, `productsErrorCode`/`Details`, `PRODUCTS_ERROR`, `productsRefusalFor`                                    |
| `products.keys.ts`                                                                          | `productKeys` — one `createQueryKeys("products")`                                                                                                            |
| `products.api.ts`                                                                           | The API seam — real signatures, stubbed bodies, the real `api.*` call per docblock; owns the `attribute_value_ids`↔`coordinates` and money-string mappings   |
| `products.fixtures.ts`                                                                      | The stand-in server. Enforces the rules — see risk 9 for the reachable-error table                                                                           |
| `products.hooks.ts`                                                                         | **Click-triggered mutations only** — see risk 2                                                                                                              |
| `products.utils.ts`                                                                         | Coordinate/facet flattening, spec group↔rows, publish blockers, the leaf-category picker helpers                                                             |
| `products.columns.tsx`                                                                      | List columns — built as a function (`buildProductColumns`) because category/brand filter dynamically                                                         |
| `pages/new/product-new.tsx`                                                                 | `FormWrapper` + `FormShell`, four fields, `POST` creates a draft                                                                                             |
| `pages/edit/product-edit.tsx`                                                               | The six-tab workbench, `ModuleProductEdit`                                                                                                                   |
| `components/product-identity-fields/`                                                       | `name`→`slug`→`brand`→`category`, shared by `/new` and the Basics tab's Identity section                                                                     |
| `components/product-category-select/`                                                       | The leaf-only, department-grouped category `Select`                                                                                                          |
| `components/slug-field/`                                                                    | Local copy of taxonomy's slug-derivation control (`slugify` reused from taxonomy)                                                                            |
| `components/basics-tab/`                                                                    | One `FormWrapper`, `PATCH /products/<id>/`                                                                                                                   |
| `components/variants-tab/` + `components/variant-form/` + `components/variant-axis-fields/` | The variant table, its modal, and the axis-completeness guard (risk 3)                                                                                       |
| `components/specifications-tab/`                                                            | Accordion of groups → rows, client-side duplicate check before submit                                                                                        |
| `components/attributes-tab/`                                                                | Non-axis `MultiSelect`s only — axis attributes are never rendered here (risk 4)                                                                              |
| `components/images-tab/` + `components/image-describe-form/`                                | Dropzone → describe step → upload; `Radio.Group` for `is_primary`                                                                                            |
| `components/related-tab/`                                                                   | Table + add modal, excludes self from the picker                                                                                                             |
| `components/publish-readiness-strip/`                                                       | The persistent pre-publish blocker strip                                                                                                                     |
| `components/blocked-dialog/`                                                                | The one shape every "no, and here's why" dialog takes (delete-blocked, variant-delete-blocked, last-image-blocked)                                           |
| `components/product-edit-states/`                                                           | Loading/NotFound/Failure for `/[id]`                                                                                                                         |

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
`hasCoordinatedVariants(product.variants)`.

**7. Only `DELETE /products/<id>/` and `DELETE /variants/<id>/` are
superadmin-gated.** `useCanUse("inventory.product.delete")` /
`("inventory.variant.delete")`. Image delete and related unlink are
**admin-available** — never gate those.

**8. A blocked variant delete offers "Deactivate instead."**
`INVENTORY_VARIANT_DELETE_BLOCKED` is a **409**; `VariantsTab` catches it and
opens `openBlockedDialog` with an action that calls `setVariantActive(id,
false)` rather than just refusing.

**9. The fixture enforces the rules, not just the shapes** — every branch
below is reachable against the seeded catalogue (the published Zephyrus, the
draft Zenbook, the axis-less Odyssey monitor):

| Exercise                                           | How                                                                   |
| -------------------------------------------------- | --------------------------------------------------------------------- |
| `INVENTORY_PRODUCT_PUBLISH_BLOCKED`                | publish the Zenbook (no variant, no image)                            |
| `INVENTORY_PRODUCT_PUBLISH_BLOCKED` (last image)   | delete the Odyssey's only image once published                        |
| `INVENTORY_PRODUCT_DELETE_BLOCKED`                 | delete the published Zephyrus, or the Odyssey (seeded stock movement) |
| `INVENTORY_VARIANT_DELETE_BLOCKED`                 | delete the Zephyrus's 16/512 variant (seeded stock movement)          |
| `INVENTORY_VARIANT_COORDINATES_INVALID` / `_TAKEN` | omit an axis, or repeat 16/512/Eclipse Grey                           |
| `INVENTORY_PRODUCT_SPEC_DUPLICATE`                 | repeat a group+label on the Zephyrus                                  |
| `INVENTORY_RELATED_SELF_LINK` / `_DUPLICATE`       | link the Zephyrus to itself, or to the Zenbook twice                  |
| the "no axes" line                                 | open the Odyssey's Variants tab — its type declares none              |

**10. List pagination goes through `listParams()` from `@/lib/pagination`,
and an out-of-range page is absorbed in `products.api.ts`'s `listProducts`**
(`isPageOutOfRange`), never surfaced to `DataTableShell` as an error.

**11. No sort affordances on the list.** `inventory` §3: no admin list in
this backend accepts an ordering param. Columns are not `sortable`.

**12. The featured filter is a `Switch`, never a `booleanColumn` select.**
`inventory` §3: `?featured=false` deactivates the filter rather than
inverting it, so a true/false select would silently do nothing on the false
branch. `ModuleProducts` sends `{ featured: "true" }` through `forceFilters`
only when the switch is on.

## What not to touch

- The absence of `FormShell` on `/[id]` — risk 1.
- Adding a `useAppMutation` hook for a `FormWrapper`-submitted write — risk 2.
- `VariantAxisFields`' one-required-`Select`-per-axis shape — risk 3.
- The Attributes tab's non-axis-only filter — risk 4.
- The `attribute_value_ids`/`coordinates` mapping's location (`products.utils.ts` + `products.api.ts` only) — risk 5.
- The category-change coordinate guard in `BasicsTab` — risk 6.
- The superadmin gate on product/variant delete only — risk 7.
- `keepMounted={false}` on the workbench's `Tabs.Panel`s — six queries on first paint otherwise.
- `light-dark()` anywhere — this app's pipeline lowers it into nothing; use `[data-mantine-color-scheme="dark"]`.
