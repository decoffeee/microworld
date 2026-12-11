# FAQ Module AI Map

## Purpose

`/storefront/faq` — the questions shoppers see on the storefront, grouped by
topic, and the order they appear in. Contract: `api-contracts/content.md` → FAQ.

## Module type

`[CONTAINED]`, one route. `ModalTableShell`; add and edit are a modal (`size="lg"`).

## Route

| Route             | `app/` file                           | Renders     |
| ----------------- | ------------------------------------- | ----------- |
| `/storefront/faq` | `app/(admin)/storefront/faq/page.tsx` | `ModuleFaq` |

## Exports

`ModuleFaq` (from `index.ts`). Nothing else leaves the module.

## The one thing to know first

**The whole list is one query, and everything reads it.** `faqKeys.lists()` is the
shell's `queryKey`, the key of `useFaqList()`, and the key every mutation
invalidates — so the table, the ↑/↓ cells, the form's topic suggestions and the
`n / 200` header are one request. The list is fetched in full (two pages of 100 —
the API clamps `page_size` at 100, so asking for 200 silently returns 100) and
the shell runs in **client mode**: tabs, search and sort all happen in the browser.

## Read by task

| To change…                         | Read                                                           |
| ---------------------------------- | -------------------------------------------------------------- |
| What a column shows                | `faq.columns.tsx`                                              |
| Tabs, tones, limits, error words   | `faq.constants.ts`                                             |
| The form's fields or validation    | `components/faq-form/FaqForm.tsx`, `faq.schema.ts`             |
| How a move / publish / delete runs | `faq.hooks.ts`, `components/faq-order-cell`, `faq-row-actions` |
| The requests                       | `faq.api.ts`                                                   |

## Files

| File                          | Holds                                                                                        |
| ----------------------------- | -------------------------------------------------------------------------------------------- |
| `faq.tsx`                     | `ModuleFaq` — shell, cap, load-failed alert, the list context provider                       |
| `faq.types.ts`                | `FaqAdmin`, `FaqCreate`/`FaqUpdate`, `FaqFormValues`, `FaqListResult`                        |
| `faq.constants.ts`            | Cap, limits, copy, `FAQ_STATE_TONES`, `FAQ_TABS`, error code helpers, `faqRefusalFor`        |
| `faq.schema.ts`               | Zod schema; the answer runs `markdownProblem`                                                |
| `faq.keys.ts`                 | `faqKeys` (array form)                                                                       |
| `faq.api.ts`                  | `listFaq` (walks every page), `createFaq`, `updateFaq`, `removeFaq`                          |
| `faq.hooks.ts`                | `useFaqList`, `useFaqMove`, `usePublishFaq`, `useDeleteFaq`, the create/edit submit wrappers |
| `faq.store.ts`                | Server field errors handed to the form (Zustand)                                             |
| `faq.context.ts`              | `FaqListContext` — full list + the one shared move mutation, for the cells                   |
| `faq.utils.ts`                | `distinctTopics`, `toFaqPayload`, `isViewNarrowed`                                           |
| `faq.columns.tsx`             | `FAQ_COLUMNS`                                                                                |
| `components/faq-form/`        | The modal form                                                                               |
| `components/faq-order-cell/`  | ↑/↓ for one row                                                                              |
| `components/faq-row-actions/` | The row menu                                                                                 |

## Acts

| Act                 | Request                        | Notes                                                                 |
| ------------------- | ------------------------------ | --------------------------------------------------------------------- |
| Add                 | `POST /content/admin/faq/`     | `position` omitted — server appends. Removed at 200 (header says why) |
| Edit                | `PATCH <id>/` (4 fields)       | Form values only; `position` never sent                               |
| Publish / Unpublish | `PATCH <id>/ { is_published }` | Toast says the storefront can take a minute                           |
| Move ↑/↓            | `PATCH <id>/ { position }` × 2 | `useMovePosition` swaps with the neighbour; renumbers on ties         |
| Delete              | `DELETE <id>/`                 | Row menu (confirm) and the shell's bulk bar                           |

## Known risks

1. **`page_size` is clamped at 100.** `listFaq` follows `meta.count` across pages;
   never "simplify" it to one request.
2. **↑/↓ are only honest on the full list.** `FaqOrderCell` disables them while a
   search, a sort or any filter (the Published / Drafts tabs are filters) is
   active — `isViewNarrowed`. No column is sortable, for the same reason.
3. **The Add button is removed at the cap, not disabled** — `ModalTableShell` has
   no disabled state for it. The header carries the reason. The server's cap check
   is unlocked; `total > 200` is never an error.
4. **Server field errors reach the form through `faq.store.ts`.** The shell owns
   the request and shows one notification; the submit wrappers in `faq.hooks.ts`
   park `details.question|answer|topic` in the store and `FaqFormFields` copies
   them onto the form once. Cleared on submit and on unmount.
5. **Topics group case-sensitively on the storefront.** `distinctTopics` keeps
   case, so “Delivery” and “delivery” are both suggested — deliberately.
6. **The row has no `_bs` twin.** "Updated" is formatted in Nepal time through
   `formatGregorianDateTime`, not the viewer's zone.

## Output contract

Loading, empty, no-results, bulk-delete confirmation: the shell. Request-failed:
the alert (message + Retry) and the shell's error state. Pending-mutation: Save
`loading`, ↑/↓ waiting, menu mutations. Permission-denied, read-only,
conflicting-edits: N/A (admin and superadmin may do everything; last write wins).
Unsaved-changes warning: N/A — a short modal form, as in every other
`ModalTableShell` module here.
