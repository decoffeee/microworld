# API Contract — Promotions (campaigns)

> Synced from: `docs/backend/promotions/` · backend version **1.2.0** (2026-12-12)
> · synced 2026-12-12
> Global conventions: [`_conventions.md`](./_conventions.md) — read that first.
> Re-sync with `/sync-api mwi-admin promotions` when the Change History moves
> past 1.2.0.

**Base path:** `/api/v1/promotions/` · **18 endpoints, of which 10 are this
app's**: campaigns (5), campaign items (4), and the campaign image stream (1, for
the staff preview). A campaign is a named, time-boxed
sale; each item is one inventory variant at a hand-picked **deal price**. While
the campaign is live, every card, product page, cart line and staff-placed order
charges the deal price. This module owns _why_ a price is lower and _for how
long_. **It never writes to a variant**: the regular price stays with inventory.

**Not consumed by this app:** coupons (`admin/coupons/*`, 5 endpoints), coupon
redemptions (`admin/coupons/<id>/redemptions/`), the cart coupon refusal codes
(`PROMOTIONS_COUPON_*`, served on the orders cart), and the 2 public campaign
reads (`public/campaigns/*`, which belong to `apps/mwi-web`).

## Deviations from the global conventions

- **Deletes answer 200 with `data: {}`** (not `null`, corrected in 1.1.1) and a
  non-contractual `message` (`"Deleted."` / `"Removed."`). Creates answer **201**,
  updates **200**.
- **Conflicts are 409**: `*_CODE_TAKEN`, `*_CODE_LOCKED`, `*_OVERLAP`,
  `*_DELETE_BLOCKED`, `*_ITEM_DUPLICATE`. Every other `PROMOTIONS_*` code is 400.
- **`PROMOTIONS_ITEM_VARIANT_INVALID` is 400, not 404.** The variant is a value
  in the body, not the resource in the URL.
- **`error.details.overlaps` is `string[]` of prose**, e.g.
  `"ZEP-G14-16 is in DASHAIN-SALE"`. It is not a field-to-messages map.
- **Offset-less datetimes are read as Nepal time** (UTC+05:45) on write.
  Responses are always UTC (`…Z`). **Always send an explicit offset**
  (`2026-12-14T00:00:00+05:45`) so the browser's zone never matters.
- **The window is `[starts_at, ends_at)`.** To end a sale at Nepali midnight on
  Sunday, send **Monday `00:00`**, not Sunday `23:59`. The date picker should
  read "ends at the start of" or add a day silently. Never send a minute short.
- **Campaign codes are case-insensitive.** Send any case; they are stored
  upper-case, and uniqueness ignores case.
- **A campaign image is sent as `multipart/form-data`** on create or PATCH, with
  the other fields in the same form. Without a file, send JSON as before. Clear
  it with JSON `image: null`. JPEG, PNG or WEBP, checked by decoding, ≤ 5 MB and
  ≤ 40 megapixels; stored re-encoded without metadata. A replaced or cleared
  file is deleted; delete removes it with the campaign.
- **The image stream answers the public only while the campaign is `live`.** A
  draft, scheduled or ended campaign's `image_url` is a 404 to a bare `<img>`;
  the admin preview fetches it **with the staff token** (`AuthedImage`).
- **`name` and `headline` are Unicode-normalized** server-side. Compare against
  what came back, not what was typed (same caveat as `company`).
- **No endpoint is superadmin-only.** Every one is gated by `is_staff`,
  including delete and publish (risk: high).
- **`state` is derived at request time from the clock.** No write moves a
  campaign from `scheduled` to `live` or from `live` to `ended`. See
  [Freshness](#freshness).
- The not-found code is the **generic `NOT_FOUND`**.

## Models

```ts
import type { BsDate } from "@/lib/types";

/** Derived on read. Build filter tabs from this; any other value is a 400. */
export type CampaignState = "draft" | "scheduled" | "live" | "ended";

export interface CampaignAdmin {
  id: string;
  /** ≤ 150. Shown to shoppers as `deal.campaign`. */
  name: string;
  /** Upper-case, `^[A-Z0-9]+(-[A-Z0-9]+)*$`, 3–40. The storefront's "Offer Code". */
  code: string;
  /** ≤ 200. The deals strip's subtitle. `""` when unset, never null. */
  headline: string;
  /**
   * ≤ 2000, plain text with line breaks kept — render as text, never Markdown
   * or HTML. `""` when unset, never null.
   */
  description: string;
  /**
   * Root-relative path to the image stream, `?v=` versioned on every save; or
   * null without an image. Load it as given — never build the path. Needs the
   * staff token unless the campaign is live.
   */
  image_url: string | null;
  /** UTC. Inclusive. */
  starts_at: string;
  /** Never null: `starts_at` is required. */
  starts_at_bs: BsDate;
  /** UTC. Exclusive. At most 90 × 24 h after `starts_at`. */
  ends_at: string;
  ends_at_bs: BsDate;
  is_published: boolean;
  /**
   * Set on the first publish and never cleared. Once set, the code is
   * frozen and the campaign can never be deleted.
   */
  first_published_at: string | null;
  state: CampaignState;
  /** All items, including those whose variant was later deactivated. */
  item_count: number;
  created_at: string;
  updated_at: string;
}

export interface CampaignItem {
  id: string;
  /** Inventory variant UUID. */
  variant: string;
  sku: string;
  /** Inventory's `name_suffix`, renamed here. */
  variant_suffix: string;
  /** Inventory product UUID. */
  product: string;
  product_name: string;
  product_slug: string;
  /** The variant's price NOW, read live. Not a snapshot. Decimal string. */
  regular_price: string;
  /** Decimal string. Applies only while it is below `regular_price`. */
  deal_price: string;
  /** False when the variant was deactivated after being added. */
  is_variant_active: boolean;
  /** Items list in this order. No `updated_at` is serialized. */
  created_at: string;
}
```

### Write payloads

```ts
/** POST /promotions/admin/campaigns/ */
export interface CampaignCreatePayload {
  /** Required, not blank, ≤ 150. */
  name: string;
  /** Required. Any case. Pattern above, 3–40. */
  code: string;
  /** Required. Send ISO with an explicit +05:45 offset. */
  starts_at: string;
  /** Required. After `starts_at`, ≤ 90 days later. */
  ends_at: string;
  /** Optional, ≤ 200. Send `""` to clear. The field is not nullable. */
  headline?: string;
  /** Optional, ≤ 2000, plain text. Send `""` to clear. Not nullable. */
  description?: string;
  /**
   * Optional. A `File` makes the whole request `multipart/form-data`; `null`
   * (PATCH, JSON) clears the image. Omit to leave it unchanged.
   */
  image?: File | null;
  /** Optional, default false. See gap 2 before offering this on create. */
  is_published?: boolean;
}

/**
 * PATCH /promotions/admin/campaigns/<id>/. Any subset.
 * Omit `code` once `first_published_at` is set (see gap 6).
 */
export type CampaignUpdatePayload = Partial<CampaignCreatePayload>;

/** POST /promotions/admin/campaigns/<id>/items/ */
export interface CampaignItemCreatePayload {
  /** UUID of an ACTIVE inventory variant. */
  variant: string;
  /** Decimal string, > 0 and < the variant's current price. Build with `lib/money.ts`. */
  deal_price: string;
}

/** PATCH /promotions/admin/campaigns/<id>/items/<item_id>/. The variant cannot change. */
export interface CampaignItemUpdatePayload {
  deal_price: string;
}
```

Server-owned and never sent: `id`, `image_url`, `first_published_at`, `state`, `item_count`,
the `_bs` twins, timestamps, and every item field except `variant` and
`deal_price`.

## Endpoints

| Endpoint                                              | Method | Permission key                         | Risk   | Returns                                                    |
| ----------------------------------------------------- | ------ | -------------------------------------- | ------ | ---------------------------------------------------------- |
| `/promotions/admin/campaigns/`                        | GET    | `promotions.campaign.list`             | low    | paginated `CampaignAdmin[]`                                |
| `/promotions/admin/campaigns/`                        | POST   | `promotions.campaign.create`           | medium | **201** `CampaignAdmin`                                    |
| `/promotions/admin/campaigns/<id>/`                   | GET    | `promotions.campaign.read`             | low    | `CampaignAdmin`                                            |
| `/promotions/admin/campaigns/<id>/`                   | PATCH  | `promotions.campaign.update`           | high   | `CampaignAdmin`                                            |
| `/promotions/admin/campaigns/<id>/`                   | DELETE | `promotions.campaign.delete`           | medium | `{}`; **never-published only**                             |
| `/promotions/admin/campaigns/<id>/items/`             | GET    | `promotions.campaign_item.list`        | low    | paginated `CampaignItem[]`                                 |
| `/promotions/admin/campaigns/<id>/items/`             | POST   | `promotions.campaign_item.create`      | high   | **201** `CampaignItem`                                     |
| `/promotions/admin/campaigns/<id>/items/<item_id>/`   | PATCH  | `promotions.campaign_item.update`      | high   | `CampaignItem`                                             |
| `/promotions/admin/campaigns/<id>/items/<item_id>/`   | DELETE | `promotions.campaign_item.delete`      | medium | `{}`                                                       |
| `/promotions/campaigns/<id>/image/` (via `image_url`) | GET    | `promotions.storefront.campaign_image` | low    | image bytes, not JSON; staff token for a non-live campaign |

Every write records one audit event (`audit` module).

### Cross-module: the variant picker — `GET /inventory/variants/`

Items are added by **variant UUID**. Staff find the variant with inventory's
catalogue-wide variant list (`inventory.variant.list`, **inventory ≥ 1.3.0**):

```
GET /inventory/variants/?q=<SKU or product-name substring>&active=true
```

- Paginated `VariantAdmin[]`, ordered by product name then SKU. Each row carries
  `product_id` / `product_name`, so no product read is needed.
- **Send `active=true`.** An inactive variant is refused with
  `PROMOTIONS_ITEM_VARIANT_INVALID`. Optionally add `product_status=published`:
  a draft product's variant may be added, but it sells nowhere.
- Show the row's **`price`** (the regular price) beside the deal-price field. The
  deal price must be below it.
- **Show `is_default`.** A **card** carries the deal only when the item is the
  product's default variant (otherwise its first active one). Other variants
  show the deal on the product page and in the cart only.
- Other filters: `?product_status=draft|published|archived`, `?on_offer=true`
  (has a `compare_at_price`). A NUL in `q`, or an unknown value, is a
  `VALIDATION_ERROR`.

> **The `inventory.md` digest is pinned at 1.2.0 and does not document this
> endpoint.** The intake is at 1.16.1. Re-sync inventory before building the
> picker. `VariantAdmin` gained `product_id` / `product_name` in 1.3.0.

## Campaign state machine

| `state`     | Condition                                     | Shoppers see / pay        |
| ----------- | --------------------------------------------- | ------------------------- |
| `draft`     | `is_published: false`, **whatever the dates** | regular price             |
| `scheduled` | published, now < `starts_at`                  | regular price             |
| `live`      | published, `starts_at` ≤ now < `ends_at`      | **deal price**, countdown |
| `ended`     | published, now ≥ `ends_at`                    | regular price             |

**Transitions:**

- **draft → scheduled / live**: `PATCH { is_published: true }`. Lands in `live`
  directly if `starts_at` has passed (allowed; it may be in the past). Runs the
  **overlap check over every item**. Sets `first_published_at` on the first
  publish.
- **scheduled → live → ended**: driven by the clock. No call is made.
- **Any published state → draft**: `PATCH { is_published: false }`. Every
  variant returns to its regular price **at once**.
- **End early**: unpublish, or PATCH an `ends_at` in the past.
- **Move the window** of a published campaign: re-runs the overlap check. Nothing
  forbids moving an `ended` campaign's `ends_at` forward, which re-opens it (gap 5).
- **Create published**: `POST` with `is_published: true` is allowed. There are no
  items yet, so nothing can overlap, but `first_published_at` is set at creation
  (gap 2).

> ### ⚠ `draft` does not mean "never published"
>
> `draft` is simply "unpublished". A campaign that went live and was then
> unpublished reads `state: "draft"`, with `first_published_at` set. An
> unpublished campaign whose dates are long past also reads `draft`, not `ended`.
> **Label from both fields**: `draft` + `first_published_at === null` → "Draft".
> `draft` + `first_published_at !== null` → "Unpublished": code locked, delete
> unavailable.

### What freezes when

| After…                                   | Frozen                                                                                                         | Still editable                                                                                                  |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| First publish (`first_published_at` set) | **`code`** (`PROMOTIONS_CAMPAIGN_CODE_LOCKED`, 409) and **delete** (`PROMOTIONS_CAMPAIGN_DELETE_BLOCKED`, 409) | `name`, `headline`, window, `is_published`, every item. This holds in every state, including `live` and `ended` |
| Never                                    | —                                                                                                              | Items can be added, re-priced or removed in **any** state                                                       |

- **Item writes on a `live` campaign take effect at once** on cards, product
  pages and carts. A checkout holding an old total is refused by orders with
  `ORDERS_CHECKOUT_PRICE_CHANGED`. On an `ended` campaign they have no effect.
  Confirm every item write on a live campaign.
- A `name` change on a live campaign shows at once as `deal.campaign`. Placed
  order lines keep their own snapshot.

### Delete rules

- **Campaign**: only while `first_published_at === null`. **Items are deleted
  with it** (cascade). Say so in the confirm. Otherwise `409
PROMOTIONS_CAMPAIGN_DELETE_BLOCKED`: offer **Unpublish** instead. Hide the
  delete action whenever `first_published_at` is set.
- **Item**: always allowed, in every state. Removing one from a live campaign
  ends that variant's deal immediately.
- **Implicit**: deleting a variant in inventory (allowed only for a variant that
  was never ordered) silently removes its items from every campaign.

### Item rules

- `0 < deal_price < regular price`, checked **at write time** (create and
  PATCH). Otherwise `PROMOTIONS_ITEM_PRICE_INVALID`, and the message gives the
  limit.
- **One row per (campaign, variant).** A second add → `409
PROMOTIONS_ITEM_DUPLICATE`. Offer to edit the existing row's price.
- **Overlap** (published campaigns only): a variant may be in at most one
  published campaign over any overlapping window. Two windows overlap when each
  starts before the other ends. Checked on add-to-published, publish, and window
  moves. A price change runs no check.
- **Dormant deals are not flagged.** If inventory later lowers the regular price
  to or below `deal_price`, the deal silently stops applying. It resumes if the
  price rises. **Render a "not applying" marker when
  `compareMoney(deal_price, regular_price) >= 0`.** The list is the only place
  this is visible.
- Render `is_variant_active: false` rows as inactive. They stay counted in
  `item_count`.

## List params

| List                          | Params                                                                                                                   | Order (fixed)                       |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------- |
| `admin/campaigns/`            | `?state=draft\|scheduled\|live\|ended`, `?q=` (≤ 100, name or code substring, case-insensitive), `?page=`, `?page_size=` | `starts_at` newest first, then name |
| `admin/campaigns/<id>/items/` | `?page=`, `?page_size=` only                                                                                             | order added (`created_at`)          |

- An unknown `state`, or a `q` over 100 characters, is a `VALIDATION_ERROR`.
  Build tabs from `CampaignState` and cap the search input at 100.
- **No `ordering` param.** Column-header sorting must be off.
- Items paginate (default 20). Campaigns are typically small, so the items tab
  can ask for `page_size=100` and page only beyond that.

## Error codes

| Code                                 | HTTP | Where                          | UI state                                                                                                                                             |
| ------------------------------------ | ---: | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VALIDATION_ERROR`                   |  400 | any write; list filters        | inline per field from `error.details` (bad code pattern, blank name, malformed UUID/decimal, `description` > 2000, `image` not JPEG/PNG/WEBP ≤ 5 MB) |
| `PROMOTIONS_CAMPAIGN_WINDOW_INVALID` |  400 | campaign create / PATCH        | inline on the date pair: end not after start, or > 90 days                                                                                           |
| `PROMOTIONS_CAMPAIGN_CODE_TAKEN`     |  409 | campaign create / PATCH        | inline on `code`                                                                                                                                     |
| `PROMOTIONS_CAMPAIGN_CODE_LOCKED`    |  409 | campaign PATCH                 | should never fire: the code input is read-only once `first_published_at` is set                                                                      |
| `PROMOTIONS_CAMPAIGN_OVERLAP`        |  409 | publish, window move, item add | blocking alert listing `error.details.overlaps`. Highlight item rows by the SKU each string starts with                                              |
| `PROMOTIONS_CAMPAIGN_DELETE_BLOCKED` |  409 | campaign DELETE                | notification, then offer Unpublish. Should not fire if the action is hidden                                                                          |
| `PROMOTIONS_ITEM_VARIANT_INVALID`    |  400 | item add                       | inline on the picker: variant gone or inactive, pick another                                                                                         |
| `PROMOTIONS_ITEM_PRICE_INVALID`      |  400 | item add / PATCH               | inline on `deal_price`. Show the regular price beside it                                                                                             |
| `PROMOTIONS_ITEM_DUPLICATE`          |  409 | item add                       | inline. Offer to jump to the existing row                                                                                                            |
| `NOT_FOUND`                          |  404 | any `<id>` / `<item_id>`       | not-found state ("deleted meanwhile"). An item of **another** campaign is also 404                                                                   |
| `PERMISSION_DENIED`                  |  403 | any                            | permission-denied state (a non-`is_staff` account)                                                                                                   |

## Freshness

- `state` and the live deal follow the **server clock**. There
  is no clock endpoint. A list fetched at 23:58 can show `scheduled` for a
  campaign that went live two minutes later. **Recommended:** refetch on window
  focus, and schedule an invalidation at the soonest `starts_at` / `ends_at`
  boundary among the rows on screen. **Never derive `state` client-side.**
- The storefront's public campaign responses are cached for **60 seconds**. A
  publish, unpublish or item change can take up to a minute to appear on the
  store, though the cart and checkout charge the live price at once. Say so next
  to the publish switch.

## Gaps & questions

1. **"Unpublished" vs "Draft" is not a state.** Both read `draft`. The UI
   derives the distinction from `first_published_at` (see above).
   _Assumption:_ two labels. **Product owner:** confirm the wording.
2. **Create can publish immediately** (`is_published: true` on POST). That makes
   the campaign undeletable from its first second, and publishes it with no
   items. **Product owner:** should the create form omit the publish switch
   (publish only from the edit screen, after items are added)?
   _Recommendation:_ yes.
3. **No archive, and published campaigns are never deleted.** The list grows
   without bound. Filter by `?state=`.
4. **Overlap details are prose strings**, not structured pairs. The UI parses
   the leading SKU. It is fragile if the sentence format changes.
5. **Reviving an ended campaign** by moving `ends_at` forward is not forbidden
   anywhere. **Product owner:** should the window be editable once a campaign
   has `ended`, or read-only?
6. **Re-sending an unchanged `code`** on a locked campaign: the docs say "a code
   change" is refused, and the update "saves only changed fields". Whether the
   identical value passes is not stated. _Assumption:_ the edit form **omits
   `code` from the PATCH** once `first_published_at` is set.
7. **Dormant deals carry no flag.** The UI computes it per row from
   `regular_price` vs `deal_price`.
8. **The card carries the deal only for the default variant.** Adding a
   non-default variant is valid but invisible on cards. **Product owner:** warn
   on add, or only badge `is_default` in the picker?
9. **A race can leave one variant in two published campaigns.** Every surface
   then resolves to the lowest deal price, then the earliest end, then the code.
   No error reaches staff.
10. **No campaign performance report.** Order lines carry `campaign_code`, but no
    endpoint sums sales per campaign.
11. **Any staff account can publish** (risk: high). There is no superadmin gate
    and no Staff/Admin split (cf. `company` gap 6, open question 1).
12. **The item's variant cannot be changed.** Delete and re-add.
13. **No bulk item add or import.** Each variant is one `POST`. A 20-variant sale
    is 20 requests and 20 audit events.
14. **The inventory digest is stale** (1.2.0 vs intake 1.16.1). The variant
    picker endpoint must be synced into `inventory.md` first.
15. **One image, no size guidance, no alt text.** The server neither crops nor
    resizes and returns no width or height; the layout decides the banner's
    shape. _Assumption:_ the admin preview uses `fit="contain"`, and the image's
    alt text is the campaign `name`. **Product owner:** the storefront banner's
    aspect ratio.
16. **Coupons are out of scope** for this app by decision (the cart is not used).
    If that changes, `admin/coupons/*` and the redemption ledger need their own
    sync from this same 1.2.0 intake.
