# Backend contract — what governs what

The storefront's one-page map into the backend contract. **The contract itself is not
here**: it lives, tracked, at `apps/mwi-admin/docs/backend/`. There is exactly one copy in
the repo and this app reads it — see `_project/INTAKE.md` there for source versions and
drift detection. `.backend/` is a gitignored reference clone; never cite it as the source.

`mwi-web` deliberately shares no _code_ with `mwi-admin` (see `CONVENTIONS.md`). Sharing
the _documentation intake_ is not a code dependency — nothing in this app imports from
`apps/mwi-admin/`.

## Which docs govern which module

| This app's surface                                                                                                       | Backend app                           | Read                                                                    |
| ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------- | ----------------------------------------------------------------------- |
| `layouts/site/navigation`, `modules/home`, `modules/explore`, `modules/featured`, `modules/product`                      | `inventory` (**public routes only**)  | `backend/inventory/{INTEGRATION.md,inventory_flows.md,inventory.txt}`   |
| `modules/account/auth`, `modules/account`, product reviews, activity tracking                                            | `customers`                           | `backend/customers/{INTEGRATION.md,customers_flows.md,customers.txt}`   |
| `modules/cart`, `modules/checkout`, `modules/orders`                                                                     | `orders`                              | `backend/orders/{INTEGRATION.md,orders_flows.md,orders.txt}`            |
| `modules/company`, the site footer                                                                                       | `company` (**public route only**)     | `backend/company/{INTEGRATION.md,company_flows.md,company.txt}`         |
| `lib/api.ts`, `lib/envelope.ts`, `lib/errors.ts`, `lib/money.ts`                                                         | `core`                                | `backend/_project/core-INTEGRATION.md`                                  |
| `modules/content`, `modules/home` (hero, Browse tabs, featured cards), `modules/featured`, `modules/faq`, `modules/blog` | `content` (**public routes only**)    | `backend/content/{INTEGRATION.md,content_flows.md,content.txt}` (1.4.0) |
| deals on cards and the product page (`Deal`), via the catalogue                                                          | `promotions` (**public routes only**) | not in the intake yet — see the note below                              |

> **The intake is stale (2026-09-14).** `apps/mwi-admin/docs/backend/` predates backend
> 0.2–0.4: it lacks `content`, `promotions` and `notifications`, and the `inventory`,
> `company` and `orders` digests miss their 0.4 changes (deals, swatches, facets, image
> widths, bestsellers). The live integration (`dev/mwi-web-live-integration`) was built from
> the backend's own docs at `5a2e002`. Re-run the intake (`/sync-api`) before relying on the
> digests here.

Admin-only domains — `authenticate`, `audit`, `policy_engine` — and every non-`public/`
route of `inventory` are **out of scope for this app entirely**. So is every `/admin/…`
route of `customers` and `orders`.

## The five conventions every call in this app obeys

From `core-INTEGRATION.md` §3. `lib/envelope.ts` and `lib/api.ts` implement them once so
no module has to.

1. **The resource is always under `data`**, never at the top level. `meta` is always
   present, `{}` when empty.
2. **A paginated `data` is a bare array** — _not_ nested under `results`. Page metadata
   (`count`, `page`, `page_size`, `next`, `previous`) lives in `meta`, never beside the rows.
3. **`page_size` above 100 is clamped, not rejected.** Never guard it client-side and never
   infer the page size you asked for from a 200 — read `meta.page_size`.
4. **Branch on `error.code` only.** `error.message` is informative, never contractual.
   `error.details` is always present and is an **open map of `unknown`** — never
   `Record<string, string[]>` (§3 is explicit that the field→messages shape is the common
   case, not a guarantee).
5. **Money is a decimal string.** Never parse as a float for anything sent back.

## Identity — the customer issuer, not the staff one

This app authenticates against `/api/v1/customers/*`. `mwi-admin` uses `/api/v1/auth/*`.
The two issuers' tokens are **not interchangeable** — each surface rejects the other's with
`AUTHENTICATION_FAILED`. Customer access tokens carry `token_kind: "customer"`.

Built against customers contract **3.x** (`modules/account/auth`, `stores/auth.ts`,
`lib/api.ts`).

- Access token: 15-minute JWT (24 hours in development), **session-bound** — the server
  re-validates the session on every request, so logout, a block, or a password change
  revokes access immediately. Held in memory only.
- Refresh credential: an **opaque string, not a JWT**. Single-use, rotated on every
  refresh. **Staging and production** keep it in an HttpOnly cookie
  (`microworld_customer_refresh`, `Path=/api/v1/customers/`); login, login/verify, refresh
  and logout go out `withCredentials`, refresh with an empty body, and this app stores
  only a non-secret `mwi.session` hint so a reload knows to try a refresh.
  **Development** returns `refresh` in the body and expects it back; that is the only
  case it touches `localStorage`.
- **Sign-in may take two steps.** `login/` on a browser that is not trusted answers 401
  `CUSTOMERS_OTP_REQUIRED` with a code challenge; `login/verify/` with the emailed code
  finishes it (`trust_device` skips the code for 90 days — a cookie in staging/production,
  a body `trust_token` in development). `useSignIn` returns that as a `code-required`
  outcome, not an error.
- **Reuse is fatal.** Presenting an already-rotated refresh token revokes _every session in
  the family_. On `CUSTOMERS_REFRESH_REUSED`, clear everything and send the shopper to
  sign-in — never retry. A `CUSTOMERS_SESSION_CONFLICT` (409) on refresh is retried once.
- **`AUTHENTICATION_FAILED` carries `details.reason`.** Only `token_not_valid` is refreshed;
  every other reason (`session_revoked`, `session_expired`, `account_blocked`, …) ends the
  session at once.
- **Deploy:** the storefront and the API must share a registrable domain (the cookies are
  `SameSite=Lax`, host-only), and the storefront's exact origin must be in the backend's
  allowed origins, or session calls fail with `CUSTOMERS_ORIGIN_NOT_ALLOWED`.

## Throttles that apply to this app

Scoped throttles **replace** the project defaults (100/hour anonymous, 1000/hour
authenticated) on their endpoints — they do not stack (`core` §5).

| Scope               | Limit                | Covers                                                                           |
| ------------------- | -------------------- | -------------------------------------------------------------------------------- |
| `storefront_read`   | 120/min/IP           | Every `inventory/public/*` route, the media streams, and the public reviews list |
| `storefront_search` | 60/min/IP            | `inventory/public/search/autocomplete/`                                          |
| `customer_register` | 10/hour/**IP**       | `customers/register/`                                                            |
| `customer_login_ip` | 20/min/IP            | `customers/login/`                                                               |
| `customer_refresh`  | 60/min/IP            | `customers/refresh/`                                                             |
| `customer_activity` | 120/min per customer | `customers/me/activity/`                                                         |

A throttle trip is `RATE_LIMIT_EXCEEDED` (429) **with `Retry-After` in seconds**. The one
429 in the whole project that carries no `Retry-After` is `CUSTOMERS_ACCOUNT_LOCKED` — the
login lockout. Do not read the header for it.

**Budget per page load.** The megamenu, the brand strip and the facets are three
`storefront_read` calls before the product grid. 120/min/IP is shared across every visitor
behind one NAT.

**Server rendering reads from one IP.** Every page renders on the Next server first, so
those reads come from the server's address, not the shopper's. `lib/api.ts` sends them
through Next's `fetch` with a 60 s Data Cache (matching the API's own
`Cache-Control: public, max-age=60`; only 200s are cached), so the server costs one call
per distinct URL per minute regardless of traffic. A server read that fails, is throttled
or takes over 2.5 s is skipped and the browser fetches it, as before. A large catalogue
crawled fast (many distinct product URLs a minute) can still exhaust the server's bucket;
if that happens, ask the backend to raise or exempt the storefront server's IP.

## Media

Every image URL in every JSON response is a **relative, origin-less path**; prefix the API
origin (`lib/media.ts`). Three routes serve bytes, not the envelope:

| Route                                 | Source field                              |
| ------------------------------------- | ----------------------------------------- |
| `/api/v1/inventory/images/<id>/file/` | `primary_image.url`, `images[].url`       |
| `/api/v1/inventory/brands/<id>/logo/` | `brand.logo_url`                          |
| `/api/v1/company/media/<field>/`      | `media.{logo_light,logo_dark,hero_image}` |

They return raw bytes with `Cache-Control: public, max-age=86400`. **There are no
derivatives and no resize params** (`inventory` §9) — the stream serves the uploaded
original, up to 5 MB. Lazy-load, constrain by CSS, cache hard. Open question #12.

## This app's own gap list

Finished UI whose data does not exist, and constraints that shape screens rather than
code. Full disposition table: `.todo/implementation-web.md` § Gaps. Questions back to the
backend team: `docs/OPEN-QUESTIONS.md`. Endpoint → screen traceability:
`docs/COVERAGE.md`.

The three that change the shape of the store, not just a component:

1. **No guest checkout and no anonymous cart** (`orders` §9). Cart and checkout require a
   signed-in customer, and there is nothing to merge at login. Add-to-cart from a
   signed-out state must route to sign-in and **return to the product with the action
   replayed** — or offer the WhatsApp fallback, the only path open to a visitor who will
   not register.
2. **No payment gateway** (`orders`, by design). Checkout places the order; staff record
   payment afterwards. The shopper sees `payment_status` and a net `amount_paid` — never
   individual payment records. Render no gateway placeholder.
3. **Emailed links land on the storefront** (`customers` 2.0+): `/verify-email`,
   `/reset-password` and `/revert-email`, each with `#token=…`. The backend now has email
   verification, password reset and email change; this app has no pages for them yet
   (account UI is out of scope), so those links 404 until it does.
