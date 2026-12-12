# Products Module AI Map

## Purpose

`/catalogue/products` · `/new` · `/[id]` — which products are ready to sell,
and which are stuck; and the one page a product is entered, completed,
published and maintained on. Contract: `inventory` 1.16.1.
Requirements: `apps/mwi-admin/docs/requirements/product-editor.md`.

## Module type

`[MULTI_PAGE]`. The list is `DataTableShell`. **`/new` and `/[id]` are the same
page** — `ProductEditor`, one `FormWrapper`, one Save, no tabs, no `FormShell`.

## Routes

| Route                      | `app/` file                                    | Renders             |
| -------------------------- | ---------------------------------------------- | ------------------- |
| `/catalogue/products`      | `app/(admin)/catalogue/products/page.tsx`      | `ModuleProducts`    |
| `/catalogue/products/new`  | `app/(admin)/catalogue/products/new/page.tsx`  | `ModuleProductNew`  |
| `/catalogue/products/[id]` | `app/(admin)/catalogue/products/[id]/page.tsx` | `ModuleProductEdit` |

## Files

| File                                                                                  | Holds                                                                                                                                                                 |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `products.tsx` · `products.columns.tsx`                                               | The list — server mode, server `?ordering=`, tri-state featured filter                                                                                                |
| `products.types.ts`                                                                   | Read models; the write shapes `products.api.ts` takes; the editor's drafts (`VariantDraft`, `ImageDraft`, `RelatedDraft`, `ProductEditorValues`)                      |
| `products.constants.ts`                                                               | Status tones, copy, `ProductsErrorCode`, `productsRefusalFor`, `variantWriteMessage`, `relatedWriteMessage`                                                           |
| `products.keys.ts`                                                                    | `productKeys`                                                                                                                                                         |
| `products.api.ts`                                                                     | The API seam; owns `attribute_value_ids`↔`coordinates`, money strings, the out-of-range-page absorb, `recordOpeningStock`                                             |
| `products.save.ts`                                                                    | **The editor's Save** — one click into ordered section writes; returns a `SaveOutcome`. No React, no cache, no notifications                                          |
| `products.hooks.ts`                                                                   | `useProduct` + click mutations only (list row actions; header Publish / Archive / Delete)                                                                             |
| `products.modals.tsx`                                                                 | `openDeleteProductModal` — the one delete confirm, used by the editor header and the list row menu                                                                    |
| `products.utils.ts`                                                                   | `toOrdering`, coordinate/facet flattening, spec group↔rows, `isBlankVariant`, the leaf-category picker helpers                                                        |
| `pages/new/` · `pages/edit/`                                                          | Thin: `/new` renders the editor empty; `/[id]` loads the record and its load states, then renders the editor                                                          |
| `components/product-editor/`                                                          | `ProductEditor` (form, save, rebase, layout), its context, and `ProductEditor.utils.ts` (values, schema, bridge, merge, anchors)                                      |
| `components/editor-card/`                                                             | The bordered card every region uses; shows its section's "Not saved" reason                                                                                           |
| `components/editor-header/` · `components/save-bar/`                                  | Back / title / Publish · Archive · Delete; the sticky Discard · Save bar and `reportInvalid`                                                                          |
| `components/details-card/` · `search-listing-card/`                                   | Name (drives the slug on a new product), descriptions, video · slug, meta title, meta description                                                                     |
| `components/media-card/`                                                              | Dropzone (anything not JPEG/PNG/WebP ≤ 5 MB is converted to WebP on drop, via `toUploadableImage`), staged and saved tiles, primary / order / remove, the image modal |
| `components/variants-card/`                                                           | `VariantsCard` picks the shape: `SingleVariantFields` (no axes) or `VariantGenerator` + `VariantGrid`                                                                 |
| `components/specifications-card/` · `related-card/`                                   | Groups → label/value rows · staged related links via the shared `ProductPicker`                                                                                       |
| `components/status-card/` · `organisation-card/` · `filters-card/` · `warranty-card/` | The rail                                                                                                                                                              |
| `components/product-category-select/`                                                 | The leaf-only, department-grouped category `Select`                                                                                                                   |
| `components/blocked-dialog/` · `product-edit-states/`                                 | The "no, and here's why" dialog · Loading / NotFound / Failure for `/[id]`                                                                                            |
| `components/quick-fill-card/`                                                         | "Fill from Claude": the copied prompt, the paste → form mapping (`QuickFillCard.utils.ts`), image download                                                            |

## How the editor works — read before editing

**1. One form, one Save, six endpoints.** Every field is in one `FormWrapper`.
Save calls `saveProduct` (`products.save.ts`), which writes only what changed,
in this order: record → variants (deletes, updates, creates + opening stock) →
specifications → filters → images (uploads, patches, deletes) → related. A
refused record **stops the run**; every later section and row is independent.

**2. After a save the form is rebased, not remounted.** `ProductEditor` re-reads
the product, `form.setValues(mergeUnsaved(...))`, `form.resetDirty(server)`.
Saved work stops being dirty; refused rows/sections keep the operator's values,
stay dirty, and their card shows the reason (`sectionErrors`). Do not replace
this with a `key` remount — a partial save would lose the refused work.

**3. `/new` does not navigate after its first save.** The address becomes
`/catalogue/products/<id>` via `history.replaceState`; the component stays
mounted, so staged images that failed to upload are still staged. A
`router.push` here throws them away.

**4. The bridge.** `FormWrapper` takes `validation` and `finalSubmitFn` at mount,
from outside the form; the axes a valid variant needs and the form instance the
save rebases exist only inside it. `createEditorBridge()` gives the outside
stable functions that forward to what `EditorBody` registers in an effect. It is
a plain closure, not refs passed as props — the React compiler lint refuses the
latter.

**5. Collections are drafts.** A row's `key` is its server id, or a generated
one until saved. An unsaved row removed is dropped; a saved row removed is
marked `removed` (struck out, Undo) and deleted on Save. **Staged image `File`s
are not form values** — they live in a `Map` in `EditorBody`, keyed by draft key.

**6. The product type is derived client-side** from the category chosen in the
form (`flattenTree(tree) → product_type`), because on `/new` the server has not
copied it yet. It decides the Variants card's shape and the Filters card's
fields. `saveProduct` drops any axis/filter value keyed by another type's
attribute before writing.

**7. Axis completeness is enforced in the schema and visible in the row.**
`inventory` §9: the server accepts a variant missing an axis and never reports
it. `checkVariants` adds an issue at `variants.<i>.axisValues.<axisId>`, and
every axis is an always-visible column of `VariantGrid`. Never move an axis
behind the row's caret, and never make it optional.

**8. A blank unsaved variant row is ignored** (`isBlankVariant`) by validation
and by the save. `SingleVariantFields` shows a stand-in that is not in the form
until the first keystroke — so a bare draft is not refused for lacking a SKU.

**9. Filters offer only non-axis attributes.** An axis value sent to
`PUT …/attributes/` is `INVENTORY_VARIANT_COORDINATES_INVALID`.

**10. Category moves.** A saved product moving to a category of another product
type while its saved variants carry coordinates is refused client-side
(`categoryMoveBlocked` → an issue on `category` and an `Alert`). A type-changing
move that is allowed drops the old type's filters server-side; the card warns.

**11. Opening stock** is typed on an unsaved variant row and recorded after the
create as an `initial` stock movement (`recordOpeningStock`). A saved row shows
`stock_cached` read-only with a link to its ledger. If the movement fails the
variant is still saved and the card says to use the ledger.

**12. Image alt text** is required by the backend; a tile left blank is sent as
`"<name> — image n"` (`defaultAltText`). A staged image's variant can be chosen
in its modal; a saved image's variant is fixed (PATCH is metadata only).

**13. Slug.** On a never-saved product it follows the name for as long as it
still equals the name's slug (`DetailsCard`); no flag is kept. A changed slug on
a published product warns inline (`SlugField`) and confirms on Save.

**14. Only `DELETE /products/<id>/` and `DELETE /variants/<id>/` are
superadmin-gated.** The header's Delete and the remove control on a _saved_
variant row are absent for an admin. Image delete and related unlink are not gated.

**15. Publish saves first.** With unsaved work the header button reads "Save and
publish" and publishes only if the save landed whole. A blocked publish opens the
dialog listing what is missing; each line scrolls to its card.

**16. Validation feedback.** `FormWrapper.handleSubmit` returns silently on
invalid input, so `SaveBar` validates first and calls `reportInvalid` — a count
and a scroll to the first card at fault (`anchorOfPath`).

**17. List pagination, ordering and the featured filter** are unchanged — see
`products.tsx`'s docblock (out-of-range page absorbed in `listProducts`; single
server `?ordering=`; `featured` is the column key, tri-state).

**18. Images are `AuthedImage` wherever they are saved**, URL as returned. Only a
staged tile uses a local object URL.

**19. Fill from Claude** (`QuickFillCard`, top of the main column; open on
`/new`, collapsed on `/[id]`). _Copy prompt_ builds a prompt from the live
taxonomy — active brands, active leaf categories as `Department > … > Leaf
[type]`, and each used type's option and filter values — so Claude answers in
the shop's own words. The paste is one JSON object read leniently (a bad field
becomes empty, never a refusal of the whole answer) and matched **by name**
(case, spaces and punctuation ignored; `16 GB` = `16` + unit `GB`). Anything that
does not match is a "Still to do" line, never a guess. Rules: text overwrites; a
never-saved product's slug follows the name; a **saved product keeps its
category**, and **saved variants are never replaced**. Images are fetched from
the browser — a host without CORS fails, and its link is listed for a manual
drop — re-encoded to WebP when not JPEG/PNG/WebP or over 5 MB, and staged
like dropped files (`holdFile`). Nothing is saved; Discard undoes the fill.

## What not to touch

- The save order in `products.save.ts`, especially uploads-before-deletes and
  deletes-before-creates for variants.
- The rebase after save (2) and the no-navigation create (3).
- The bridge (4) — do not pass refs into `EditorBody` as props.
- `File`s outside form values (5).
- The always-visible axis columns and the schema guard (7).
- The Filters card's non-axis-only list (9).
- The superadmin gate on product / saved-variant delete only (14).
- The `featured` column key on the list.
- `light-dark()` anywhere — this app's pipeline lowers it into nothing; use
  `[data-mantine-color-scheme="dark"]`.
