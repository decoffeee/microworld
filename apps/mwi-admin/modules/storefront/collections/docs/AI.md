# Collections Module AI Map

## Purpose

`/storefront/collections` · `/new` · `/[id]` — hand-picked product collections:
the cards on the storefront home page and the `/featured/<slug>` pages. Contract:
`apps/mwi-admin/docs/api-contracts/content.md` → Collections, Collection items,
Image uploads. Plan: `docs/requirements/mwi-admin-rebuild.md` → Module 3.

## Module type

`[MULTI_PAGE]`. List on `DataTableShell` (server mode, tabs, ↑/↓ order), `/new` a
single-page `FormShell` form, `/[id]` a **workbench with no `FormShell`** (see risk 1).

## Routes

| Route                          | `app/` file                                        | Renders                |
| ------------------------------ | -------------------------------------------------- | ---------------------- |
| `/storefront/collections`      | `app/(admin)/storefront/collections/page.tsx`      | `ModuleCollections`    |
| `/storefront/collections/new`  | `app/(admin)/storefront/collections/new/page.tsx`  | `ModuleCollectionNew`  |
| `/storefront/collections/[id]` | `app/(admin)/storefront/collections/[id]/page.tsx` | `ModuleCollectionView` |

## Files

| File                                                                      | Holds                                                                                                                 |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `collections.tsx`                                                         | The list — server-mode `DataTableShell`, tabs All/Live/Drafts, search on `?q=`                                        |
| `collections.columns.tsx`                                                 | `buildCollectionColumns` — order, thumb, name, state, products, window, row menu                                      |
| `collections.api.ts`                                                      | Every request. `listCollections` (supports `q`, exported), `listAllCollections` (walks pages), items, images, reorder |
| `collections.hooks.ts`                                                    | Queries + click mutations + `useServerFieldErrors`                                                                    |
| `collections.keys.ts`                                                     | `collectionKeys`, `collectionItemsKey(id)` (under detail), `collectionOrderKey`                                       |
| `collections.types.ts`                                                    | `CollectionAdmin`/`CollectionRow`, `CollectionItem`, payloads, form values                                            |
| `collections.constants.ts`                                                | Limits, copy, product status tones, error codes + readers                                                             |
| `collections.schema.ts`                                                   | Zod: details (limits, slug pattern, hex colour) and schedule (end after start)                                        |
| `collections.utils.ts`                                                    | Form ↔ payload mapping, Nepal-time display, `moveId`, tab filters, `collectionsRefusalFor`, `fieldErrorEntries`       |
| `collections.context.ts`                                                  | `UnsavedSectionsContext`: which sections hold unsaved edits, so the header can hold Publish until they are saved      |
| `collections.modals.tsx`                                                  | Delete confirm; `confirmLiveSlugChange` (a Promise)                                                                   |
| `pages/new/collection-new.tsx`                                            | `FormWrapper` + `FormShell`; create → `/[id]`                                                                         |
| `pages/view/collection-view.tsx`                                          | Header + Products + Details + Schedule + Images                                                                       |
| `components/collection-form-fields/`                                      | The shared fields (`grouped` on `/new`, flat in Details)                                                              |
| `components/collection-details-section/`                                  | Details form on the saved record; confirms a live slug change                                                         |
| `components/collection-schedule-section/`                                 | `WindowFields` form                                                                                                   |
| `components/collection-items-section/` + `-items-table/` + `-item-adder/` | The products: table + ↑/↓ + remove; `ProductPicker` add                                                               |
| `components/collection-images-section/`                                   | Two `MediaSlot`s, one `PATCH` per file                                                                                |
| `components/collection-header/`                                           | Title, `LiveState`, Publish/Unpublish, Delete                                                                         |
| `components/collection-order-cell/`                                       | List's ↑/↓ cell; locks under a search or non-All tab                                                                  |
| `components/collection-color-field/`                                      | `ColorInput` hex with a clear button (`""`)                                                                           |
| `components/collection-save-bar/`                                         | Dirty-aware Save for in-page forms                                                                                    |
| `components/form-error-bridge/`                                           | Gives the page the form's `setFieldError` (slug taken, window invalid)                                                |
| `components/dirty-reporter/`                                              | Renderless; reports its section's `isDirty` to `UnsavedSectionsContext`                                               |
| `components/collection-states/`                                           | Loading / NotFound / Failure for `/[id]`                                                                              |

## Common edit targets

| Task                             | Files                                                                              |
| -------------------------------- | ---------------------------------------------------------------------------------- |
| Add/remove a field               | `collections.types.ts`, `.schema.ts`, `.utils.ts` (map), `collection-form-fields/` |
| Change a limit or sentence       | `collections.constants.ts`                                                         |
| A new request                    | `collections.api.ts` + a hook in `collections.hooks.ts`                            |
| List columns or row menu         | `collections.columns.tsx`                                                          |
| Items behaviour                  | `collection-items-section/`, `collection-items-table/`, `collection-item-adder/`   |
| Overview / palette need a lookup | import `listCollections` from the module barrel                                    |

## Known risks — read before editing

**1. `/[id]` has no `FormShell`, on purpose.** Details and Schedule are two
`PATCH`es, items write per action, images per file. One footer would promise a
single save the API cannot honour.

**2. `FormWrapper` writes call `collections.api.ts` directly in `finalSubmitFn`.**
It owns the failure notification; an always-notifying `useAppMutation` inside it
double-notifies. Hooks cover only click-triggered acts.

**3. Forms are keyed on the server's values + a save counter.** `initial` is read
once. Keying on `updated_at` instead would remount (and wipe typing) on every
image upload, because saving a collection's own fields moves it.

**4. Reorder is ↑/↓, never drag.** `@peppermint/ui` re-exports no drag
primitive. Items: one `PUT …/items/order/` carrying every id (`moveId`), answer
written to the cache; `ORDER_INVALID` → refetch + "Someone else changed this
list". Collections list: no bulk endpoint, so `useMovePosition`
(`@/lib/positions`) swaps two positions (renumbers a tied list once) against the
**full** list (`useAllCollections`) — which is why the buttons lock under a
search or a Live/Drafts tab.

**5. Tabs are client-side `forceFilter`.** The API has no status filter. The
header count and pager describe the unfiltered set. Live = `is_live`; Drafts =
`!is_published` (Scheduled/Ended appear under All only).

**6. State is `LiveState` with `visible: visible_item_count > 0`.** A live
collection with no storefront-visible product is "Not shown" (red).
`is_live` is server truth — never recomputed here.

**7. Slug.** `409 CONTENT_COLLECTION_SLUG_TAKEN` → the slug field (not a
shared handler with inventory). A changed slug on a published record warns
inline (`SlugField published/savedValue`) and confirms before the `PATCH`.

**8. Images.** Header + card, one multipart `PATCH` per file, `null` JSON to
remove; set from `/[id]` only. URLs go to `AuthedImage` exactly as returned.
Saving details changes both `?v=` values.

**9. Duplicate add (409) is inline**, so `useAddCollectionItem` is a plain
`useMutation` that toasts every other failure itself.

## What not to touch

- The absence of `FormShell` on `/[id]` — risk 1.
- A `useAppMutation` around a `FormWrapper` submit — risk 2.
- The form `key`s — risk 3.
- Sending `null` for a text or colour (400) — clear with `""`.
- `listCollections` / `CollectionRow` exports — the overview and command palette import them.
