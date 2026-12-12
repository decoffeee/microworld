# Taxonomy Module AI Map

## Purpose

`/catalogue` — **how the shop is organised, and where a product can actually
live.**

Six `inventory` resources on one route: departments, the category tree, brands,
product types, attributes, attribute values. Everything a product hangs off.

`inventory`'s own dependency order (§6) is why it is one screen: a category needs
a department, a **leaf** category needs a product type, an attribute needs a
product type, a value needs an attribute. Split across four routes, building a
catalogue would be four navigations per decision.

## Module type

`[CUSTOM]`. Two of the four tabs are not tables — a depth-3 tree and a
master-detail panel — so no single shell fits. The two flat tabs use
`ModalTableShell` **inside** this host, which is the point of the tag: compose,
rather than reach for a shell that cannot render a tree.

## Route

| Route        | `app/` file                      | Renders          |
| ------------ | -------------------------------- | ---------------- |
| `/catalogue` | `app/(admin)/catalogue/page.tsx` | `ModuleTaxonomy` |

**One route, and the tab is component state — not a `?tab=` param.** The
confirmed surface decision is that this is one place; four bookmarkable
addresses would argue the opposite.

## Four tabs, six resources

| Tab                        | Resources                                              | Shape               |
| -------------------------- | ------------------------------------------------------ | ------------------- |
| **Categories** _(default)_ | `categories/`                                          | explorer-style tree |
| Departments                | `departments/`                                         | `ModalTableShell`   |
| **Product types**          | `product-types/` + `attributes/` + `attribute-values/` | master-detail       |
| Brands                     | `brands/`                                              | `ModalTableShell`   |

Categories leads because it is the tab the operator returns to; the others are
set up once and left alone.

### Why the last tab is one tab and not three

`attributes/` is filtered by `?product_type=` and `attribute-values/` by
`?attribute=`, so as sibling tabs each would demand a selector before showing
anything. And the decision that matters — **axis versus facet** — is made
relative to a type's _other_ attributes. `AttributePanel`'s docblock has the full
reasoning; the short version is that seeing all five of a laptop's attributes at
once makes the call obvious, and one row at a time behind a selector makes it a
guess.

## Files

| File                                                            | Holds                                                                                                                                                                                                                                                                                   |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `taxonomy.tsx`                                                  | The `Tabs` host. `keepMounted={false}` on every panel                                                                                                                                                                                                                                   |
| `taxonomy.types.ts`                                             | The six resources (inventory 1.16: category image + SEO + product counts, brand `logo_url` + SEO, attribute `display_as`, value `swatch_hex` + `usage_count`), the form shapes, `CategoryNode`                                                                                          |
| `taxonomy.constants.ts`                                         | Every explainer, the `TaxonomyErrorCode` union, `taxonomyErrorCode`/`Details`, `IN_USE_BLOCKERS`, `attributeEditRefusalFor`, `DISPLAY_AS_LABELS`, the swatch pattern and hint                                                                                                           |
| `taxonomy.keys.ts`                                              | `createQueryKeys` × 6 — **array form only**                                                                                                                                                                                                                                             |
| `taxonomy.api.ts`                                               | The six resources' calls, live, plus `setCategoryImage` (one file, or JSON `null`) and the brand `remove_logo` → `logo: null` mapping                                                                                                                                                   |
| `taxonomy.hooks.ts`                                             | Queries for all six; mutations for **only** the three the shells do not own                                                                                                                                                                                                             |
| `taxonomy.modals.tsx`                                           | `openConfirmTaxonomyDelete` — the confirm before a category, product type, attribute or value delete (departments and brands confirm through their shell)                                                                                                                               |
| `taxonomy.utils.ts`                                             | `buildCategoryTree`, `flattenTree`, `isLeaf`, `depthUnder`, `categorySummary`, `MAX_CATEGORY_DEPTH`. Slugs come from `@/lib/slug`                                                                                                                                                       |
| `components/category-tree/`                                     | The categories tab's body: departments as top rows, categories as compact indented rows under them (caret to open, any number open at once), each with its image at icon size beside the name, `CategoryKind`, counts and actions. Nested lists + disclosure buttons, not `role="tree"` |
| `components/category-actions/`                                  | Every category row's controls (Edit, Add inside, a menu with Move up/down and Delete) and the `CategoryHandlers` shape                                                                                                                                                                  |
| `components/category-kind/`                                     | The leaf/folder badge — risk 1                                                                                                                                                                                                                                                          |
| `components/category-form/`                                     | The structural-vs-leaf decision, and the depth-filtered parent picker                                                                                                                                                                                                                   |
| `components/attribute-panel/`                                   | A type's attributes, values inline behind a twisty                                                                                                                                                                                                                                      |
| `components/attribute-form/`                                    | The two switches the storefront depends on                                                                                                                                                                                                                                              |
| `components/attribute-value-list/`                              | Inline add; two buttons for a boolean; a swatch editor (hex) and the usage count                                                                                                                                                                                                        |
| `components/seo-fields/`                                        | Meta title / description for categories and brands                                                                                                                                                                                                                                      |
| `components/categories-tab/`, `departments-tab/`, `brands-tab/` | The tab bodies. The brands tab owns the logo column, the remove-logo switch and the 2 MB check                                                                                                                                                                                          |
| `components/delete-blocked-dialog/`                             | What a `*_IN_USE` 409 looks like                                                                                                                                                                                                                                                        |
| `components/types-tab/`                                         | The master list (cards) + its hand-rolled modal                                                                                                                                                                                                                                         |

## Known risks — read before editing

**1. A structural category silently cannot hold products.**
`product_type: null` means the category is a folder. There is no warning later —
the product form simply will not offer it, and
`INVENTORY_PRODUCT_CATEGORY_INVALID` is the only thing that would ever mention
it. So every row carries `CategoryKind`, which shows leaves and folders
with **two different glyphs and two different words**. The summary card repeats
that as a legend, and the form carries a live explainer. **Do not reduce that to
a colour**: the palette has two jobs and neither is "category kind".

**2. Axis versus facet is only discoverable on the storefront.**
`is_variant_axis` decides what the variant picker picks with; `is_filterable`
decides what the filters filter by. Both are plausible for most attributes and
**nothing in the admin ever complains** about either being wrong. The two
switches carry a sentence each saying what they do _to the shop_. That copy is
the highest-value text in the module.

**3. Only three of the six resources have mutation hooks, and that is correct.**
Departments, brands and product types are created and edited by their shells —
`ModalTableShell` owns the query, the three mutations, the notifications and the
invalidation. Writing hooks for them would rebuild a primitive. What has hooks is
what no shell covers: the tree, attributes, and values.

**4. There is no `get` for any of the six, and adding one would call nothing.**
§9: _"Taxonomy resources have no single-record GET — read from the list."_ So no
`onEditTrigger` anywhere, and every edit form is populated from the row in hand.

**5. All six deletes are superadmin-only, and hidden rather than disabled.**
`useCanUse("inventory.<resource>.delete")`. For the shells, the gate is
**omitting `onDeleteApi`** — that is what removes the button. §3 asks that an
admin _"should not be shown the control at all"_.

**6. A `*_IN_USE` 409 is a dialogue, not a toast.**
Six codes, six different blockers. The operator's next step is to go and detach
something, possibly on another tab — a toast fades before they work out where.
`IN_USE_BLOCKERS` maps each code to its own clause. Note `ModalTableShell` does
**not** consult `getErrorMessage` on delete, which is why the two flat tabs wrap
their delete and rethrow.

**7. A reorder sends two fields, never the form shape.**
`reorderCategory` writes `parent` and `display_order` only. Sending the whole
`CategoryFormValues` would carry a stale `product_type` from a row nobody opened
and silently change a category's type.

**8. A move is silent on success and loud on failure.**
Moves are Move up / Move down in each category row's menu, not drag. That
follows the owner's ↑/↓ decision of 2026-12-10. `useMoveCategory` plans with `planMove`
(`lib/positions.ts`), which renumbers tied siblings once. There is no
notification for a successful move, because the row already moved. A refused
or half-applied move _must_ notify and reload, or the screen shows an order the
server does not hold. A move to a different parent goes through the edit form's
_Inside_ field.

**9. Depth and cycles are enforced by absence, not by refusal.**
A node at depth 3 has no "add inside" action, and the parent picker omits the
category itself, its descendants, the ceiling, and anything in another
department. `INVENTORY_CATEGORY_TREE_INVALID` covers four causes with one code,
so the server's message cannot say which — which is why the UI prevents three of
them and the sentence names the rule rather than guessing.

**10. `value_number` is server-derived and has no field.**
Shown beside the text it came from — the only place a mismatch (a stray space, a
comma) is visible — and never sent.

**11. A boolean attribute's values are literally `"true"` and `"false"`.**
`INVENTORY_ATTRIBUTE_VALUE_INVALID` fires otherwise. Two buttons instead of a
text input, so the invalid state is unreachable rather than validated.

**12. A brand logo 404s when the brand is inactive.**
`logo_url` is root-relative and versioned (`?v=`), rendered with `AuthedImage`.
Deactivating a brand 404s that route, so the cell renders a preview only when
the brand is **active and has a logo**.

**13. Removing a logo or a category image sends JSON `null`.**
The brand form's "Remove the logo" switch (`remove_logo`, form-only) becomes
`logo: null`; a category's image is its own `MediaSlot` on edit
(`setCategoryImage`). Multipart is sent only when a `File` is present.

**14. Logos are ≤ 2 MB. Product images are 5 MB.**
Two different ceilings in one app, and this is the smaller one.

**15. The two locks disable their control rather than waiting for a 400.**
`INVENTORY_CATEGORY_TYPE_LOCKED` and `INVENTORY_ATTRIBUTE_TYPE_LOCKED` fire once
dependents exist. By the time a 400 arrives the operator has already decided what
they wanted, so the control is disabled with the reason. The lock is derived
from what the API reports: a category's `product_count > 0`, an attribute with
any values (type) or any value with `usage_count > 0` (the axis switch).

**16. Product types have no slug and no `is_active`.**
§7: admin-facing only, never on the storefront. Adding either would be inventing
a field.

**17. Every list is unpaginated.**
No `listParams`, no `page_size`, no out-of-range-page handling in this module.
`lib/pagination.ts` is for the four endpoints in the backend that paginate, and
none is here.

## What not to touch

- The leaf/folder badge (`CategoryKind`) on every row — risk 1.
- The two switch explainers — risk 2.
- The absence of mutation hooks for departments, brands and product types —
  risk 3. Adding them rebuilds the shell.
- `reorderCategory`'s two-field payload — risk 7.
- The silence on a successful move — risk 8.
- The parent picker's filtering — risk 9. It is three of the four
  `TREE_INVALID` causes, prevented.
- The `is_active && logo` guard on the brand logo cell — risk 12.
- `keepMounted={false}` on the tab panels. Keeping four mounted fetches six
  lists on first paint and leaves three tables' state alive behind a tab nobody
  is looking at.
- `light-dark()` in the category tree's `.module.css`. `design-system.md` §6: the
  pipeline lowers it into nothing. Anything scheme-specific is written against
  `[data-mantine-color-scheme="dark"]`.
