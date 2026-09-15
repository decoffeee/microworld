# API Contract — Orders

> Synced from: `docs/backend/orders/` · backend version **1.1.0** (2026-08-18) ·
> synced 2026-09-14
> Global conventions: [`_conventions.md`](./_conventions.md) — read that first.
> Re-sync with `/sync-api mwi-admin orders` when the Change History moves past
> 1.1.0.

**Base path:** `/api/v1/orders/` · **15 endpoints, of which 6 are this app's**
(`order_fulfilment`; the other 9 are the customer cart/checkout/tracking surface
and belong to `apps/mwi-web`). Phase 5.

**It is a system of record, not a payment system.** No gateway, no online
capture, no webhooks. Money is tracked as **facts a human types in**.

## Deviations from the global conventions

- **`ORDERS_CHECKOUT_STOCK_INSUFFICIENT` and `ORDERS_CHECKOUT_PRICE_CHANGED` are
  409** — _the request was fine; the world changed_. Every other `ORDERS_*` code
  is 400. A missing record is `NOT_FOUND` (404).
- **Creates return 201** (staff placement, payment fact); actions return 200; the
  cart-item delete returns 200 with a message, never 204.
- **`AUTHENTICATION_FAILED` (401) covers the wrong token _kind_** — a staff token
  on the customer surface, or a customer token here. Not a 403.
- **Only two endpoints paginate**: "my orders" (mwi-web) and **the staff queue**.
  Both are **newest first, fixed** — no ordering param exists.
- Project default throttles only.

### Dates carry a Bikram Sambat twin

`placed_at_bs`, `delivered_at_bs`, and `created_at_bs` on each timeline entry:

```ts
export interface BsDate {
  year: number;
  month: number;
  day: number;
  /** English month names — "Bhadra", not Devanagari. */
  month_name: string;
  /** Pre-rendered, e.g. "2083 Bhadra 2". */
  display: string;
}
```

**A `_bs` twin is `null` whenever its Gregorian source is null.** `lib/bs.ts`
owns the rendering; `display` is already formatted, so nothing recomputes it.

### Money

Decimal strings with **2 places** (`"250000.00"`), **NPR throughout — there is no
currency field**.

- **Displayed prices are VAT-inclusive.**
- **`vat_amount` is the extracted 13/113 share of `subtotal`** — an informational
  invoice line, **not tax accounting**. Label it so nobody files it.
- **`grand_total = subtotal + delivery_fee`.** `vat_amount` is _not_ added.

## Models — the staff surface

```ts
/** Frozen snapshot at placement. Catalogue edits never touch it. */
export interface OrderItem {
  id: string;
  /** Still links to the live inventory variant. */
  variant: string;
  product_name: string;
  variant_suffix: string;
  sku: string;
  unit_price: string;
  quantity: number;
  line_total: string;
}

/** The customer-visible tracking timeline. OLDEST FIRST. */
export interface TimelineEntry {
  /** Empty string on the opening (placement) row. */
  from_status: OrderStatus | "";
  to_status: OrderStatus;
  actor_type: TimelineActorType;
  /** The username for a staff actor; the email for a customer. */
  actor_label: string;
  /** Carries transition reasons — CUSTOMER-VISIBLE. */
  note: string;
  created_at: string;
  created_at_bs: BsDate | null;
}

export interface OrderRow {
  id: string;
  /** MW-<year>-<six digits>, e.g. "MW-2026-000042". Display/search only. */
  order_number: string;
  status: OrderStatus;
  payment_status: PaymentStatus;
  grand_total: string;
  item_count: number;
  placed_at: string;
  placed_at_bs: BsDate;
}

export interface OrderAdminRow extends OrderRow {
  customer: string;
  customer_email: string;
  customer_name: string;
  channel: OrderChannel;
}

export interface OrderAdminDetail extends OrderAdminRow {
  /** Placement-time snapshot. */
  shipping_address: OrderAddress;
  /** ALWAYS null today — "same as shipping". See the gaps. */
  billing_address: OrderAddress | null;
  subtotal: string;
  /** The extracted 13/113 share of subtotal. Informational. */
  vat_amount: string;
  delivery_fee: string;
  customer_note: string;
  delivered_at: string | null;
  delivered_at_bs: BsDate | null;
  /** Stamped on entering `cancelled` or `returned`. See the note below. */
  closed_at: string | null;
  closed_at_bs: BsDate | null;
  items: OrderItem[];
  timeline: TimelineEntry[];
  /** Net sum of payment facts, as a decimal string. */
  amount_paid: string;
  /** Serializes here but has NO API write path. Read-only. */
  staff_note: string;
  /** null for online (customer-placed) orders → render "Customer". */
  placed_by_username: string | null;
  /** OLDEST FIRST. */
  payments: PaymentRecord[];
}

export interface OrderAddress {
  label: string;
  recipient_name: string;
  phone: string;
  street: string;
  city: string;
  district: string;
  landmark: string;
}

/** Append-only. A NEGATIVE amount is a refund. */
export interface PaymentRecord {
  id: string;
  amount: string;
  method: PaymentMethod;
  reference: string;
  recorded_by_username: string | null;
  created_at: string;
}

/** Input only — staff placement. */
export interface PlaceRequest {
  customer: string;
  /** `online` is rejected here — checkout-only. */
  channel: "phone" | "walk_in";
  items: { variant: string; quantity: number }[];
  /** An inline snapshot staff type. The address book is NOT consulted. */
  shipping_address: AddressPayload;
  customer_note?: string;
}

export interface AddressPayload {
  recipient_name: string;
  phone: string;
  street: string;
  city: string;
  district: string;
  label?: string;
  landmark?: string;
}
```

> **`closed_at` / `closed_at_bs` are in the response but absent from §4's model
> list.** Version 1.0.1's Change History says they were "added to the detail
> shapes (was written but unreadable)", and §7's transition side effects confirm
> `closed_at` is stamped on `cancelled` / `returned` — but the §4 `OrderDetail`
> field list never names them. Treat them as present, and report the §4 omission
> (open question 27).

## Enums

Every value is a distinct visual state.

```ts
/** 8 values — these are the queue's tabs. */
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "return_requested"
  | "returned";

/** 4 values. DERIVED server-side — never sent by a client. */
export type PaymentStatus = "unpaid" | "partial" | "paid" | "refunded";

/** `online` only via checkout; `phone`/`walk_in` only via staff placement. */
export type OrderChannel = "online" | "phone" | "walk_in";

export type PaymentMethod = "cash" | "bank_transfer" | "cod" | "other";

/** `system` is RESERVED — no producer exists yet (v1.0.1). */
export type TimelineActorType = "customer" | "staff" | "system";
```

### `payment_status` is derived, in this order

1. net payments **≤ 0 with prior payments** on a **cancelled/returned** order →
   `refunded`
2. net **≤ 0** otherwise → `unpaid`
3. net **< `grand_total`** → `partial`
4. else → `paid`

**Never send it.** And note what falls out of rule 3: **adding a delivery fee
after full payment flips `paid` back to `partial`.** The fee form has to say so,
or it looks like a bug.

### The status machine — only these edges

The transition endpoint accepts nothing else. "customer" edges **may also be
driven by staff**; "staff" edges are staff-only.

| From               | To                 | Driven by                                                                        |
| ------------------ | ------------------ | -------------------------------------------------------------------------------- |
| `pending`          | `confirmed`        | staff                                                                            |
| `pending`          | `cancelled`        | customer _(staff may drive)_                                                     |
| `confirmed`        | `processing`       | staff                                                                            |
| `confirmed`        | `cancelled`        | customer _(staff may drive)_                                                     |
| `processing`       | `shipped`          | staff                                                                            |
| `processing`       | `cancelled`        | **staff**                                                                        |
| `shipped`          | `delivered`        | staff — **stamps `delivered_at`**                                                |
| `delivered`        | `return_requested` | customer _(staff may drive — a phoned-in request)_                               |
| `return_requested` | `returned`         | staff                                                                            |
| `return_requested` | `delivered`        | staff — **rejects the return**; the order stands and `delivered_at` is unchanged |

**Render only the buttons the machine allows from the current status.** A stale
screen posting an outdated transition gets a 400 — **never a double apply**,
because the order row is locked server-side.

> **Entering `cancelled` or `returned` restores every line's stock** through the
> inventory ledger (reference = the order number), stamps `closed_at`, and
> re-derives `payment_status`. **That is a cross-app side effect the operator
> cannot see**, so the confirm dialog has to name it.

## Endpoints — all six

| Endpoint                         | Method | Permission key                 | Risk     | Returns                                   |
| -------------------------------- | ------ | ------------------------------ | -------- | ----------------------------------------- |
| `/orders/admin/`                 | GET    | `orders.order.list`            | medium   | paginated `OrderAdminRow[]`, newest first |
| `/orders/admin/`                 | POST   | `orders.order.place`           | **high** | **201** `OrderAdminDetail` at `pending`   |
| `/orders/admin/<id>/`            | GET    | `orders.order.read`            | medium   | `OrderAdminDetail`                        |
| `/orders/admin/<id>/`            | PATCH  | `orders.order.set_fee`         | medium   | `OrderAdminDetail`                        |
| `/orders/admin/<id>/transition/` | POST   | `orders.order.transition`      | **high** | `OrderAdminDetail`                        |
| `/orders/admin/<id>/payments/`   | POST   | `orders.payment_record.create` | **high** | **201** `PaymentRecord`                   |

### The queue

**Filters:** `?status=` (any of the 8), `?payment_status=` (any of the 4), `?q=`
(case-insensitive substring over **order number, customer email, and customer
name — typo-tolerant on name**), `?page=`, `?page_size=`.

**`?status=` and `?payment_status=` are validated** — an invalid value is a
`VALIDATION_ERROR`. Build the tabs from the enums, not free text. _(Contrast
`customers`, whose `?status=` is silently ignored when invalid.)_

> **`order_number` is a search term, not an address.** §9, explicit: no endpoint
> fetches an order by number. A staff member reading a number off the phone must
> **search** for it. Row click routes by UUID.

### Delivery fee — `PATCH /orders/admin/<id>/`

**Send:** `delivery_fee` (≥ 0), `note?` (≤ 255, **customer-visible in the
timeline**).

- **Editable only while `pending` or `confirmed`** — it locks once processing
  starts. `ORDERS_ORDER_FEE_LOCKED` (400).
- **Re-settable any number of times while unlocked, and each set writes its own
  timeline row.** So a single order can carry several fee rows.
- Recomputes `grand_total` **and re-derives `payment_status`**.
- **No zones, no fee table** — a flat staff-entered judgement per order. Online
  shoppers see `delivery_fee: "0.00"` at placement and the total rises
  afterwards; the storefront is told to message that delivery is confirmed by
  staff.

### Transition — `POST /orders/admin/<id>/transition/`

**Send:** `to_status` (reachable from the current one), `note?` (≤ 255).

> **`note` is customer-visible** — it lands on the tracking timeline the shopper
> reads. **Label the field so nobody writes an internal remark into it.** There
> is no internal-note field on this endpoint; `staff_note` exists but has no
> write path.

`ORDERS_ORDER_TRANSITION_INVALID` (400) — the edge is not allowed _or_ the status
moved underneath the screen. Both mean "refresh the detail".

### Payment facts — `POST /orders/admin/<id>/payments/`

**Send:** `amount` (**≠ 0; negative = refund**), `method`, `reference?` (≤ 100 —
a deposit slip number and the like).

- **Append-only and permanent. There is no edit and no delete.** Corrections are
  **compensating records**. The form must make that irreversibility plain
  _before_ submit.
- **Any status accepts a payment fact** — COD is recorded after delivery, refunds
  after cancellation or return.
- `payments` on the detail is **oldest first**, which is the right order for a
  ledger.

> ### ⚠ The payment response does **not** carry the refreshed order
>
> §3 says _"Cancel, return, fee, and transition responses carry the full
> refreshed order detail"_ — **payments is not in that list**, and §7 says
> explicitly: _"Returns: 201 PaymentRecord. **Re-fetch the order** (or read its
> refreshed detail) for the re-derived `payment_status` and `amount_paid`."_
>
> So: transition and fee re-render from the response with **no follow-up GET**;
> **a payment fact must invalidate the order detail query.** This corrects
> `.todo/implementation-admin.md` Phase 5, which groups all three together.

### Staff placement — `POST /orders/admin/`

**Send:** `customer` (UUID), `channel` (`phone` | `walk_in`), `items` (non-empty
`{ variant, quantity }[]`), `shipping_address` (inline `AddressPayload`),
`customer_note?`.

- **`channel` must be `phone` or `walk_in`.** `online` is checkout-only.
- **`quantity` is 1–20 per line** — the same limit the cart enforces.
  `ORDERS_CART_QUANTITY_INVALID` (400). _The plan does not mention this bound;
  the variant picker's stepper has to clamp to it._
- **The `shipping_address` is snapshotted as typed and does not touch the
  customer's saved address book.** The address book is deliberately not
  consulted — staff type what the caller dictates.
- Runs the same one-transaction core as checkout: order number, snapshots,
  per-line stock consumption, an opening timeline row with a staff actor, the
  customer's `order_placed` activity event, the staff placer, and one audit
  event. **No cart, and no price-drift guard.**
- **An out-of-stock line blocks the whole placement** — no partial order, no
  backorder. `ORDERS_CHECKOUT_STOCK_INSUFFICIENT` (409) with `details.sku`, and
  **nothing was placed.**

## Error codes — the staff surface

| Code                                 |    HTTP | Endpoint          | `details`         | Means                                                                                            |
| ------------------------------------ | ------: | ----------------- | ----------------- | ------------------------------------------------------------------------------------------------ |
| `ORDERS_PLACE_ITEMS_INVALID`         |     400 | place             | `details.variant` | Empty items, or an unknown variant id                                                            |
| `ORDERS_CART_QUANTITY_INVALID`       |     400 | place             |                   | A line's quantity is outside 1–20                                                                |
| `ORDERS_CART_ITEM_UNAVAILABLE`       |     400 | place             | `details.sku`     | A variant is inactive or its product unpublished                                                 |
| `ORDERS_CHECKOUT_STOCK_INSUFFICIENT` | **409** | place             | `details.sku`     | A line exceeds stock — **nothing was placed**                                                    |
| `ORDERS_ORDER_FEE_LOCKED`            |     400 | fee               |                   | The order left `pending`/`confirmed`                                                             |
| `ORDERS_ORDER_TRANSITION_INVALID`    |     400 | transition        |                   | Edge not allowed, or the status moved — refresh                                                  |
| `ORDERS_PAYMENT_AMOUNT_INVALID`      |     400 | payments          |                   | Amount is zero                                                                                   |
| `VALIDATION_ERROR`                   |     400 | queue, all writes | per-field         | Bad `?status=`/`?payment_status=`, malformed body, missing `to_status`, negative fee, bad method |
| `PERMISSION_DENIED`                  |     403 | `admin/*`         |                   | Authenticated but not an administrator                                                           |
| `AUTHENTICATION_FAILED`              |     401 | any               |                   | Bad/expired token, revoked session, **wrong token kind**, blocked account                        |
| `NOT_FOUND`                          |     404 | any `<id>`        |                   | Unknown order, or unknown customer id on place                                                   |

## Flows the UI must implement

**Fulfil to delivered** — queue `?status=pending` → detail → set the fee while
unlocked → `confirmed` → `processing` → `shipped` (courier in `note`) →
`delivered`. `ORDERS_ORDER_TRANSITION_INVALID` means a colleague already moved
it; refresh.

**Cancel and refund** — the shopper cancels while `pending`/`confirmed` (or staff
drive it); stock is restored. If money had been received, staff append a
**negative** payment fact → `payment_status: "refunded"`.

**Return** — `delivered` → `return_requested` (customer, or staff for a phoned-in
request) → `returned` (staff completes it) **or** `delivered` (staff rejects it).

**Place for a customer** — pick the customer, pick variants, type the address,
place. An out-of-stock line blocks the whole thing.

## Gaps & assumptions

Echoed into `docs/backend/_project/OPEN-QUESTIONS.md`.

1. **`staff_note` has no API write path.** It serializes on the staff surface and
   is set only outside the API, in Django admin. **Render it read-only with a
   note saying where it comes from. Do not build an editor that cannot save.**
2. **`billing_address` is never captured** — always null, "same as shipping". The
   field exists for a future need. Render the sentence; build no editor.
3. **No delivery-fee zones or fee table.** Flat staff judgement per order.
4. **No date-range filter on either order list, and no `?fiscal_year=`.** A
   fulfilment queue with no date filter is hard to operate — this is the gap most
   likely to hurt in daily use.
5. **Order numbers are not addressable.** No `GET` by `order_number`.
6. **No invoice or receipt render.** `vat_amount` is informational; nothing
   produces a printable invoice.
7. **No per-item returns and no partial cancellation.** Whole order only. No
   split shipments, no backorders.
8. **No auto-cancel of stale unpaid orders.** A `pending` unpaid order stays
   pending until a human acts.
9. **No payment gateway.** Nothing here moves money.
10. **Permission keys are not enforced per-key**, so the concept's
    Staff-vs-Admin override distinction — _who may cancel a shipped order_ —
    cannot be expressed. **Every administrator can drive every edge the machine
    allows.**
11. **`actor_type: "system"` is reserved with no producer**, so the timeline shows
    only `customer` and `staff` today. Render the third defensively.
12. **`closed_at` / `closed_at_bs` are missing from the §4 model list** though
    1.0.1 added them and §7 stamps them.
13. **No guest checkout** — storefront concern, not this app's.

## The typed layer

Generated in **Phase 5** (`modules/orders`). Fixtures-first; Phase 10 is the
cutover.

Three things the API layer absorbs:

- **`payment_status` and `amount_paid` are stale the moment a payment posts.**
  The payment mutation invalidates the detail query; transition and fee do not.
- **The allowed transitions are a client-side table** derived from the machine
  above, because nothing in the response says what is reachable next. It belongs
  in `orders.constants.ts`, next to the labels — one source, so a button and its
  confirm text cannot disagree.
- **`_bs` twins are pre-rendered.** `display` is used as-is; `lib/bs.ts` only
  decides _whether_ to show it, never how to format it.
