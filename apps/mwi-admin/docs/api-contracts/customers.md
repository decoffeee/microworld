# API Contract — Customers (admin oversight)

> Synced from: `docs/backend/customers/` · backend version **1.0.1**
> (2026-08-18) · synced 2026-09-14
> Global conventions: [`_conventions.md`](./_conventions.md) — read that first.
> Re-sync with `/sync-api mwi-admin customers` when the Change History moves past
> 1.0.1.

**Base path:** `/api/v1/customers/` · **28 endpoints, of which 7 are this app's**
(`customer_oversight`; the other 21 are the shopper's own account, shopping and
public surfaces, and belong to `apps/mwi-web`). Phase 6.

**This app owns the customer identity** — it is a second, disjoint token issuer.
A staff token is rejected on the customer surface and vice versa, both with
`AUTHENTICATION_FAILED` (401).

## Deviations from the global conventions

- **Creates return 201**; actions and updates 200; deletes 200 with a message,
  never 204.
- **Ownership scoping on the `/me/…` surface returns 404, never 403** — another
  customer's record is indistinguishable from a missing one. _Not this app's
  concern, but it explains why a 404 here is never proof of non-existence._
- Of 28 endpoints, four paginate; **the two that matter here are the admin
  customer list (newest? — unspecified, treat as server order) and the admin
  activity timeline (newest first), plus the moderation queue (oldest first).**

### The two `?status=` filters behave differently — do not generalise

| Filter                           | Behaviour                                                                                                |
| -------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `GET /admin/` `?status=`         | `active` \| `blocked`. **Not validated** — any other value, and an omitted one, silently mean _"all"_.   |
| `GET /admin/reviews/` `?status=` | `pending` (default) \| `published` \| `rejected`. **Validated** — anything else is a `VALIDATION_ERROR`. |

So the customer list's filter must send only the two valid values (an invalid one
fails open into "all", which looks like a broken filter), and the moderation
queue's must never send a free-text value.

## Models

```ts
export interface CustomerAdminList {
  id: string;
  email: string;
  name: string;
  phone: string;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
}

export interface CustomerAdminDetail extends CustomerAdminList {
  gender: Gender;
  /** Plain YYYY-MM-DD, not a timestamp. */
  date_of_birth: string | null;
  newsletter_opt_in: boolean;
  marketing_opt_in: boolean;
  preferred_channel: PreferredChannel;
  /** Empty string when not blocked. There is no `blocked_at`. */
  blocked_reason: string;
  /** Embedded — no separate admin address endpoint. */
  addresses: Address[];
}

export interface Address {
  id: string;
  label: string;
  recipient_name: string;
  phone: string;
  street: string;
  city: string;
  district: string;
  landmark: string;
  is_default_shipping: boolean;
  is_default_billing: boolean;
  created_at: string;
  updated_at: string;
}

export interface ActivityEventAdmin {
  id: string;
  event_type: ActivityEventType;
  product: string | null;
  product_name: string | null;
  search_query: string;
  /**
   * Event-specific detail, open shape. A consent change renders as
   * { "<field>": { "from": …, "to": … } }.
   */
  metadata: Record<string, unknown>;
  created_at: string;
}

/** The moderation queue's row — note: no `updated_at`, unlike the owner's view. */
export interface ReviewModeration {
  id: string;
  customer_email: string;
  customer_name: string;
  product: string;
  product_name: string;
  rating: number;
  title: string;
  body: string;
  status: ReviewStatus;
  is_edited: boolean;
  /** The note as stored. The WRITE field is `note` — see below. */
  moderation_note: string;
  created_at: string;
}
```

## Enums

```ts
export type Gender = "male" | "female" | "other" | "unspecified";
export type PreferredChannel = "email" | "sms" | "phone";
export type ReviewStatus = "pending" | "published" | "rejected";

/** 8 values, each a distinct badge on the activity timeline. */
export type ActivityEventType =
  | "product_viewed"
  | "product_searched"
  | "wishlist_added"
  | "wishlist_removed"
  | "review_submitted"
  | "consent_changed"
  | "login"
  | "order_placed";
```

Only `product_viewed` and `product_searched` may be _sent_ by a client — the rest
are recorded server-side. `order_placed` was reserved when this app shipped and
**is now actually emitted** by `orders`.

## Endpoints — all seven

| Endpoint                                  | Method | Permission key                      | Risk     | Returns                                          |
| ----------------------------------------- | ------ | ----------------------------------- | -------- | ------------------------------------------------ |
| `/customers/admin/`                       | GET    | `customers.customer.list`           | medium   | paginated `CustomerAdminList[]`                  |
| `/customers/admin/<id>/`                  | GET    | `customers.customer.read`           | medium   | `CustomerAdminDetail`                            |
| `/customers/admin/<id>/block/`            | POST   | `customers.customer.block`          | **high** | `CustomerAdminDetail`                            |
| `/customers/admin/<id>/restore/`          | POST   | `customers.customer.restore`        | **high** | `CustomerAdminDetail`                            |
| `/customers/admin/<id>/activity/`         | GET    | `customers.activity_event.list`     | medium   | paginated `ActivityEventAdmin[]`, newest first   |
| `/customers/admin/reviews/`               | GET    | `customers.review.moderation_queue` | low      | paginated `ReviewModeration[]`, **oldest first** |
| `/customers/admin/reviews/<id>/moderate/` | POST   | `customers.review.moderate`         | medium   | `ReviewModeration` with the new `status`         |

### The customer list

**Filters:** `?q=` (substring over **name, email and phone — typo-tolerant on
name**), `?status=active|blocked` (see the warning above), `?page=`,
`?page_size=`.

### Block and restore

**Send (block):** `reason` — **required**, ≤ 255.
**Send (restore):** `reason` — **optional**.

So the two are not symmetrical: a block confirm must require the reason, a
restore confirm may offer it. `openReasonConfirmModal` for block; restore can be
a plainer confirm.

**Both return the full `CustomerAdminDetail`** — re-render from the response, no
follow-up GET.

**Side effects worth stating on screen:**

- **Block revokes every live session** — the shopper is signed out everywhere
  within seconds — and stores the reason.
- **Restore clears the block reason _and_ any login-lockout state, but does not
  resurrect sessions.** The lockout clearing is the part an operator would not
  guess, and it is often the actual fix they are reaching for.

Errors: `CUSTOMERS_CUSTOMER_ALREADY_BLOCKED` (400),
`CUSTOMERS_CUSTOMER_NOT_BLOCKED` (400), `NOT_FOUND` (404).

### The activity timeline

Paginated, newest first, no filters. `metadata` is an open bag; the one shape the
contract names is a consent change, `{ "<field>": { from, to } }`.

### Review moderation

> ### The write field is `approve` + `note`, not `moderation_note`
>
> **Send:** `approve` (**boolean, required**), `note?` (≤ 255).
>
> `moderation_note` is the _read_ field on the row. Posting `moderation_note`
> would be a missing-`approve` validation error. This corrects
> `.todo/implementation-admin.md` Phase 6, which names the read field.

**A review must be `pending` to be moderated** —
`CUSTOMERS_REVIEW_STATUS_INVALID` (400) otherwise. An **edited** review
re-enters `pending`; a published or rejected one **cannot be re-moderated until
the customer edits it**. So there is no "change my mind" action, and the queue's
`published` / `rejected` tabs are read-only history.

**Approve** makes the review visible publicly and in the product's rating
aggregate immediately. **Reject** hides it while **keeping the customer's
one-review-per-product slot occupied** — so a rejected customer cannot simply
post a fresh review; they must edit the rejected one.

> **The note only ever reaches the customer on rejection.** §9: _"Moderation
> `note` on approval is stored but only surfaces to the customer on rejection;
> nothing exposes approval notes."_ Label the field **"Reason (shown to the
> customer when rejecting)"**.

Errors: `CUSTOMERS_REVIEW_STATUS_INVALID` (400), `VALIDATION_ERROR` (400 — bad
`?status=` on the queue, or missing `approve`), `NOT_FOUND` (404).

## Error codes — the admin surface

| Code                                 | HTTP | Means                                                                  |
| ------------------------------------ | ---: | ---------------------------------------------------------------------- |
| `CUSTOMERS_CUSTOMER_ALREADY_BLOCKED` |  400 | Block an already-blocked customer                                      |
| `CUSTOMERS_CUSTOMER_NOT_BLOCKED`     |  400 | Restore an active customer                                             |
| `CUSTOMERS_REVIEW_STATUS_INVALID`    |  400 | The review is not `pending`                                            |
| `VALIDATION_ERROR`                   |  400 | Bad `?status=` on the queue, missing `approve`, missing block `reason` |
| `PERMISSION_DENIED`                  |  403 | Authenticated but not an administrator                                 |
| `NOT_FOUND`                          |  404 | Unknown customer or review id                                          |

## Gaps & assumptions

Echoed into `docs/backend/_project/OPEN-QUESTIONS.md`.

1. **No admin view of a customer's wishlist or review list.** Oversight covers
   profile, addresses, activity and the moderation queue only. **Do not build
   either** — there is no endpoint.
2. **There is no admin edit of a customer profile.** Read-only oversight, plus
   block/restore. And `email` cannot be changed by anyone — it is read-only even
   for the customer, pending an email-verification channel.
3. **Approval moderation notes are stored but surface nowhere.**
4. **`?status=` on the customer list is not validated** — a bad value fails open
   into "all".
5. **No account deletion or data erasure endpoint.** Customers are never
   hard-deleted because orders and reviews reference them.
6. **The `staff` tier is locked out of oversight** — the gate is `is_staff`.
   Permission keys are descriptive, not enforced per key.
7. **Published reviews of an archived product stay in the public list.**
   Harmless, but the rows remain reachable by product id.
8. **Recently-viewed cards may include unpublished products** — a storefront
   concern, but the same defensive rule applies anywhere a product card is
   rendered from a stored reference.
9. **No email verification and no password reset for customers**, and no staff
   path either. A locked-out shopper currently has no recovery at all.

## The typed layer

Generated in **Phase 6** (`modules/customers`, `modules/reviews` — two agents,
disjoint folders). Fixtures-first; Phase 10 is the cutover.

One mapping the API layer owns: **`approve: boolean` in, `status` out.** The
moderate call takes a boolean and returns an enum; a component should see an
`approve(id, note)` / `reject(id, note)` pair, not a boolean flag.
