# Campaigns Module AI Map

## Purpose

`/campaigns` · `/campaigns/[id]` — time-boxed deals: a deal price per variant,
shown on the storefront with a countdown and an offer code. Contract:
`docs/api-contracts/promotions.md` (campaigns + items only; coupons are out).
Requirements: `docs/requirements/mwi-admin-rebuild.md` → Module 6.

## Module type

`[MULTI_PAGE]` with **no `/new` route**: the list (`DataTableShell`, `sustained`)
opens a create **modal** (`FormWrapper`) that navigates to the detail on success.
The detail has no `FormShell` (three writes to three endpoints).

## Routes

| Route             | `app/` file                           | Renders              |
| ----------------- | ------------------------------------- | -------------------- |
| `/campaigns`      | `app/(admin)/campaigns/page.tsx`      | `ModuleCampaigns`    |
| `/campaigns/[id]` | `app/(admin)/campaigns/[id]/page.tsx` | `ModuleCampaignView` |

## Files

| File                                | Holds                                                                                                                         |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `campaigns.tsx`                     | The list: server mode, tabs → `?state=`, search → `?q=`, create modal, row delete                                             |
| `pages/view/campaign-view.tsx`      | The detail: header, Deals, Details; publish/unpublish confirms; overlap handling                                              |
| `campaigns.types.ts`                | `CampaignAdmin`, `CampaignItem`, payloads, `CampaignFormValues`, `CampaignItemFormValues`, server-error shapes                |
| `campaigns.constants.ts`            | State tones, every explainer sentence, limits, `CampaignsErrorCode`, `campaignsRefusalFor`                                    |
| `campaigns.api.ts`                  | The 9 endpoints, plus the banner's multipart PATCH / `image: null`; cleans `?state=`/`?q=`; out-of-range page → empty         |
| `campaigns.hooks.ts`                | `useCampaign` (refetch schedule), `useCampaignItems`, `useInvalidateCampaign`, click mutations                                |
| `campaigns.keys.ts`                 | `campaignKeys`, `campaignItemKeys` (two factories)                                                                            |
| `campaigns.schema.ts`               | `campaignFormSchema` (window rules), `campaignItemFormSchema`                                                                 |
| `campaigns.utils.ts`                | Display state, polling schedule, dead deal, form↔payload, server-error mapping, overlap parsing                               |
| `campaigns.columns.tsx`             | `buildCampaignColumns` — no sort, derived State cell                                                                          |
| `components/CampaignFormFields/`    | name → code (upper-cased as typed) → headline → description (≤ 2000, plain text) → `WindowFields`; shared by create + Details |
| `components/CampaignCreateModal/`   | `POST` modal; unmounted while closed (the reset)                                                                              |
| `components/CampaignDetailsForm/`   | `PATCH` with only what changed; code/dates locks                                                                              |
| `components/CampaignItems/`         | Deals table, pagination past 100, flags, remove confirm                                                                       |
| `components/CampaignItemModal/`     | Add deal (`VariantPicker`) and change price — one modal                                                                       |
| `components/CampaignBanner/`        | The banner `MediaSlot` on the detail: own PATCH per file, saved on choose; staff-token preview                                |
| `components/CampaignHeader/`        | Name, code, state, Publish / Unpublish / Delete                                                                               |
| `components/OverlapDialog/`         | `openOverlapDialog` — lists the server's sentences                                                                            |
| `components/DeleteCampaignConfirm/` | `openDeleteCampaignConfirm` — shared by row menu and header                                                                   |
| `components/CampaignStates/`        | Loading / NotFound / Failure for the detail                                                                                   |

## Public surface (`index.ts`)

`ModuleCampaigns`, `ModuleCampaignView`, `listCampaigns({ page, pageSize, filters: { state?, q? } }) → { rows, total }`,
`getCampaign`, `useCampaign`, `campaignKeys`, `campaignDisplayState`, `CAMPAIGN_STATE_TONES`, and the types.
The overview counts with `listCampaigns({ pageSize: 1, filters: { state: "live" } })`.

## Known risks — read before editing

**1. Paused is not a state the API has.** `draft` + `first_published_at` is shown
as Paused (`campaignDisplayState`). The **Draft & paused** tab sends `?state=draft`
and so lists both. Never derive `scheduled`/`live`/`ended` client-side.

**2. Owner guardrails.** Publish only from the detail, always confirmed; the
create modal has **no** publish switch. Code read-only once `first_published_at`
and **omitted from the PATCH** (`toUpdatePayload`). Dates read-only once
`state === "ended"`. Delete exists only while never published (hidden, not
greyed, in the row menu and the header).

**3. Freshness.** `useCampaign` refetches on window focus and on a
`refetchInterval` from `msUntilNextBoundary` (server `state` → next start/end,
clamped 2 s–1 h). It is a schedule, not a state. The list relies on focus
refetch only.

**4. Overlap is a dialog, not a notification.** `useSetPublished` deliberately
skips its failure toast for `PROMOTIONS_CAMPAIGN_OVERLAP`; the page catches the
rejected `mutateAsync`, opens `openOverlapDialog`, and stores the leading SKUs in
`highlightSkus` so matching deal rows are marked. The same path serves an add-deal
or a window move that overlaps. The sentences are prose — print them whole.

**5. `FormWrapper`-submitted writes call `campaigns.api.ts` directly** (create,
Details, add deal, change price). `finalSubmitFn` owns the failure notification;
wrapping `useAppMutation` would double it. Only click-triggered writes
(publish, delete campaign, remove deal) use hooks.

**6. The banner is not a form field.** Like the blog cover, it is uploaded the
moment a file is chosen (`useUploadCampaignImage`, multipart PATCH) and cleared
with `image: null`; it is absent from the create modal because it needs a saved
campaign. Its stream answers the public only while `live`, so the preview goes
through `AuthedImage` (inside `MediaSlot`). Never build the image path — use
`image_url` as returned.

**7. The deal price is validated live, not in the schema.** `validation` is
captured at mount and the regular price is only known after the picker answers,
so `CampaignItemModal` compares with `compareMoney` as the operator types and
disables Save; `PROMOTIONS_ITEM_PRICE_INVALID` is the mapped backstop.

**8. Dead deals** (`deal_price >= regular_price`, paisa-exact via `compareMoney`)
are marked red with a word and a sentence. `percentOff` is display-only.

**9. Dates are Nepal wall time.** Form values are `YYYY-MM-DD HH:mm:ss`; they
reach the wire only through `fromNepalWallTime` (`+05:45`). End is exclusive.

**10. Details dirty state is judged against the server's record.**
`CampaignDetailsForm` keys its `FormWrapper` on the form values plus a save
counter, so it remounts on the normalized version after each save — and **not**
on Publish or a banner upload, which also move `updated_at` and used to wipe
unsaved typing.

## What not to touch

- The absence of a publish switch on create, and of a `/new` route.
- The omission of `code` from the PATCH once published.
- `useSetPublished`' use of plain `useMutation` instead of `useAppMutation`.
- `light-dark()` — never, in this app's CSS pipeline.
