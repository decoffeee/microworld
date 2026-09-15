# Coverage matrix — every admin endpoint to the screen that calls it

**Mandatory deliverable** (`_project/FRONTEND_README.md` §4). One row per admin
endpoint. Each row ends in one of exactly two states:

- a **screen** that calls it, or
- an explicit **"unused by design because …"**.

**A row that cannot be mapped is a named gap, reported back to the backend team
— never silently dropped.** That is the whole point of the matrix: an endpoint
with no screen is a question, and the failure this instrument exists to prevent
is shipping an admin that quietly covers 80% of the API.

Each app's own `<app>_flows.md` → `Endpoint coverage` table is the **answer key**.
Phase 10 reconciles this file against all seven of them.

## Scope

Derived from `_project/registry_export.json`, which CI keeps complete — it is the
authority on which endpoints exist. **91** endpoints fall in an admin category,
plus **3** shared media routes this app renders as `<img src>` rather than
fetches: **94 rows.**

The remaining 36 of the backend's 130 belong to the storefront
(`customer_shopping`, `customer_account`, `storefront`) and are `apps/mwi-web`'s
problem, not this app's.

## How to fill a row

A row is filled **in the phase that builds its screen**, in the same commit. The
`Screen` column takes the route and the module, e.g.
`/catalogue/products/[id] · products/Variants tab`. Leave `—` only while the
phase is unbuilt; a `—` surviving its own phase is the gap to report.

## Legend

`SA` — `requires_superadmin` in the registry. **Read from that file at runtime,
never hardcoded** (`lib/superadmin.ts`), and the control is _hidden_ from an
`admin`, not merely 403'd.

## Phase 2 — `modules/core/auth` + `modules/core/security`

`authenticate` · `authentication` · **8 endpoints**

| Method | Route                           | Permission key                      | SA  | Screen                                                             |
| ------ | ------------------------------- | ----------------------------------- | --- | ------------------------------------------------------------------ |
| `POST` | `/api/v1/auth/login/`           | `authenticate.session.login`        |     | `/sign-in` · auth/SignInFields                                     |
| `POST` | `/api/v1/auth/logout/`          | `authenticate.session.logout`       |     | admin chrome · the user menu's Sign out                            |
| `GET`  | `/api/v1/auth/me/`              | `authenticate.user.me`              |     | `/security` · security/ProfileCard — and `useSessionUser`          |
| `POST` | `/api/v1/auth/mfa/disable/`     | `authenticate.mfa.disable`          |     | `/security` · security/MfaSection — **hidden for a superadmin**    |
| `POST` | `/api/v1/auth/mfa/enroll/`      | `authenticate.mfa.enroll`           |     | `/mfa-enroll` · `/security` · security/MfaSection                  |
| `POST` | `/api/v1/auth/mfa/verify/`      | `authenticate.mfa.verify`           |     | `/mfa-enroll` · `/security` · security/MfaSection                  |
| `POST` | `/api/v1/auth/password/change/` | `authenticate.user.change_password` |     | `/force-password-change` · `/security` · security/PasswordSection  |
| `POST` | `/api/v1/auth/refresh/`         | `authenticate.session.refresh`      |     | boot restore · `useSessionRestore`, and the api-client's 401 retry |

## Phase 2 — `modules/core/security`

`authenticate` · `session_management` · **2 endpoints**

| Method | Route                           | Permission key                | SA  | Screen                                                  |
| ------ | ------------------------------- | ----------------------------- | --- | ------------------------------------------------------- |
| `GET`  | `/api/v1/auth/sessions/`        | `authenticate.session.list`   |     | `/security` · security/DevicesSection                   |
| `POST` | `/api/v1/auth/sessions/revoke/` | `authenticate.session.revoke` |     | `/security` · security/DevicesSection — all three modes |

## Phase 3 — `modules/catalogue/taxonomy` · Phase 4 — `modules/catalogue/products`

`inventory` · `catalogue_management` · **41 endpoints**

| Method   | Route                                             | Permission key                         | SA      | Screen                                                                                          |
| -------- | ------------------------------------------------- | -------------------------------------- | ------- | ----------------------------------------------------------------------------------------------- |
| `GET`    | `/api/v1/inventory/attribute-values/`             | `inventory.attribute_value.list`       |         | `/catalogue` · Product types tab · AttributeValueList                                           |
| `POST`   | `/api/v1/inventory/attribute-values/`             | `inventory.attribute_value.create`     |         | `/catalogue` · Product types tab · AttributeValueList (inline)                                  |
| `DELETE` | `/api/v1/inventory/attribute-values/<pk>/`        | `inventory.attribute_value.delete`     | **yes** | `/catalogue` · Product types tab — **hidden for an admin**                                      |
| `PATCH`  | `/api/v1/inventory/attribute-values/<pk>/`        | `inventory.attribute_value.update`     |         | `/catalogue` · Product types tab · AttributeValueList (inline)                                  |
| `GET`    | `/api/v1/inventory/attributes/`                   | `inventory.attribute.list`             |         | `/catalogue` · Product types tab · AttributePanel                                               |
| `POST`   | `/api/v1/inventory/attributes/`                   | `inventory.attribute.create`           |         | `/catalogue` · Product types tab · AttributeForm                                                |
| `DELETE` | `/api/v1/inventory/attributes/<pk>/`              | `inventory.attribute.delete`           | **yes** | `/catalogue` · Product types tab — **hidden for an admin**                                      |
| `PATCH`  | `/api/v1/inventory/attributes/<pk>/`              | `inventory.attribute.update`           |         | `/catalogue` · Product types tab · AttributeForm                                                |
| `GET`    | `/api/v1/inventory/brands/`                       | `inventory.brand.list`                 |         | `/catalogue` · Brands tab                                                                       |
| `POST`   | `/api/v1/inventory/brands/`                       | `inventory.brand.create`               |         | `/catalogue` · Brands tab (modal, multipart)                                                    |
| `DELETE` | `/api/v1/inventory/brands/<pk>/`                  | `inventory.brand.delete`               | **yes** | `/catalogue` · Brands tab — **hidden for an admin**                                             |
| `PATCH`  | `/api/v1/inventory/brands/<pk>/`                  | `inventory.brand.update`               |         | `/catalogue` · Brands tab (modal, multipart)                                                    |
| `GET`    | `/api/v1/inventory/categories/`                   | `inventory.category.list`              |         | `/catalogue` · Categories tab — the flat tree, rebuilt client-side                              |
| `POST`   | `/api/v1/inventory/categories/`                   | `inventory.category.create`            |         | `/catalogue` · Categories tab (modal)                                                           |
| `DELETE` | `/api/v1/inventory/categories/<pk>/`              | `inventory.category.delete`            | **yes** | `/catalogue` · Categories tab — **hidden for an admin**                                         |
| `PATCH`  | `/api/v1/inventory/categories/<pk>/`              | `inventory.category.update`            |         | `/catalogue` · Categories tab (modal) **and** the drag-to-reorder                               |
| `GET`    | `/api/v1/inventory/departments/`                  | `inventory.department.list`            |         | `/catalogue` · Departments tab                                                                  |
| `POST`   | `/api/v1/inventory/departments/`                  | `inventory.department.create`          |         | `/catalogue` · Departments tab (modal)                                                          |
| `DELETE` | `/api/v1/inventory/departments/<pk>/`             | `inventory.department.delete`          | **yes** | `/catalogue` · Departments tab — **hidden for an admin**                                        |
| `PATCH`  | `/api/v1/inventory/departments/<pk>/`             | `inventory.department.update`          |         | `/catalogue` · Departments tab (modal)                                                          |
| `DELETE` | `/api/v1/inventory/images/<pk>/`                  | `inventory.image.delete`               |         | `/catalogue/products/[id]` · Images tab — **admin-available**                                   |
| `PATCH`  | `/api/v1/inventory/images/<pk>/`                  | `inventory.image.update`               |         | `/catalogue/products/[id]` · Images tab — metadata only                                         |
| `GET`    | `/api/v1/inventory/product-types/`                | `inventory.product_type.list`          |         | `/catalogue` · Product types tab (master)                                                       |
| `POST`   | `/api/v1/inventory/product-types/`                | `inventory.product_type.create`        |         | `/catalogue` · Product types tab (modal)                                                        |
| `DELETE` | `/api/v1/inventory/product-types/<pk>/`           | `inventory.product_type.delete`        | **yes** | `/catalogue` · Product types tab — **hidden for an admin**                                      |
| `PATCH`  | `/api/v1/inventory/product-types/<pk>/`           | `inventory.product_type.update`        |         | `/catalogue` · Product types tab (modal)                                                        |
| `GET`    | `/api/v1/inventory/products/`                     | `inventory.product.list`               |         | `/catalogue/products` · products.tsx                                                            |
| `POST`   | `/api/v1/inventory/products/`                     | `inventory.product.create`             |         | `/catalogue/products/new` · ModuleProductNew                                                    |
| `DELETE` | `/api/v1/inventory/products/<pk>/`                | `inventory.product.delete`             | **yes** | `/catalogue/products` row action — **hidden for an admin**                                      |
| `GET`    | `/api/v1/inventory/products/<pk>/`                | `inventory.product.read`               |         | `/catalogue/products/[id]` · ModuleProductEdit                                                  |
| `PATCH`  | `/api/v1/inventory/products/<pk>/`                | `inventory.product.update`             |         | `/catalogue/products/[id]` · Basics tab                                                         |
| `POST`   | `/api/v1/inventory/products/<pk>/archive/`        | `inventory.product.archive`            |         | `/catalogue/products/[id]` header + list row action                                             |
| `PUT`    | `/api/v1/inventory/products/<pk>/attributes/`     | `inventory.product.set_attributes`     |         | `/catalogue/products/[id]` · Attributes tab (PUT, replaces)                                     |
| `POST`   | `/api/v1/inventory/products/<pk>/images/`         | `inventory.image.create`               |         | `/catalogue/products/[id]` · Images tab (multipart, after the describe step)                    |
| `POST`   | `/api/v1/inventory/products/<pk>/publish/`        | `inventory.product.publish`            |         | `/catalogue/products/[id]` header + list row action                                             |
| `POST`   | `/api/v1/inventory/products/<pk>/related/`        | `inventory.related_product.create`     |         | `/catalogue/products/[id]` · Related tab                                                        |
| `PUT`    | `/api/v1/inventory/products/<pk>/specifications/` | `inventory.product.set_specifications` |         | `/catalogue/products/[id]` · Specifications tab (PUT, replaces)                                 |
| `POST`   | `/api/v1/inventory/products/<pk>/variants/`       | `inventory.variant.create`             |         | `/catalogue/products/[id]` · Variants tab → VariantForm                                         |
| `DELETE` | `/api/v1/inventory/related/<pk>/`                 | `inventory.related_product.delete`     |         | `/catalogue/products/[id]` · Related tab — **admin-available**, takes `link_id`                 |
| `DELETE` | `/api/v1/inventory/variants/<pk>/`                | `inventory.variant.delete`             | **yes** | `/catalogue/products/[id]` · Variants tab — **hidden for an admin**; offers Deactivate on a 409 |
| `PATCH`  | `/api/v1/inventory/variants/<pk>/`                | `inventory.variant.update`             |         | `/catalogue/products/[id]` · Variants tab → VariantForm                                         |

## Phase 4 — `modules/catalogue/stock`

`inventory` · `stock_management` · **3 endpoints**

| Method | Route                                              | Permission key                    | SA  | Screen                                                                   |
| ------ | -------------------------------------------------- | --------------------------------- | --- | ------------------------------------------------------------------------ |
| `GET`  | `/api/v1/inventory/variants/<pk>/stock-movements/` | `inventory.stock_movement.list`   |     | `/catalogue/stock/[variantId]` · the ledger                              |
| `POST` | `/api/v1/inventory/variants/<pk>/stock-movements/` | `inventory.stock_movement.create` |     | `/catalogue/stock/[variantId]` · RecordMovementModal — four reasons only |
| `GET`  | `/api/v1/inventory/variants/low-stock/`            | `inventory.variant.low_stock`     |     | `/catalogue/stock` · the low-stock queue                                 |

## Phase 5 — `modules/orders`

`orders` · `order_fulfilment` · **6 endpoints**

| Method  | Route                                   | Permission key                 | SA  | Screen                                                                                             |
| ------- | --------------------------------------- | ------------------------------ | --- | -------------------------------------------------------------------------------------------------- |
| `GET`   | `/api/v1/orders/admin/`                 | `orders.order.list`            |     | `/orders` · the queue, status tabs over all 8                                                      |
| `POST`  | `/api/v1/orders/admin/`                 | `orders.order.place`           |     | `/orders/new` · ModuleOrderNew                                                                     |
| `GET`   | `/api/v1/orders/admin/<pk>/`            | `orders.order.read`            |     | `/orders/[id]` · ModuleOrderView                                                                   |
| `PATCH` | `/api/v1/orders/admin/<pk>/`            | `orders.order.set_fee`         |     | `/orders/[id]` · DeliveryFeePanel — pending/confirmed only                                         |
| `POST`  | `/api/v1/orders/admin/<pk>/payments/`   | `orders.payment_record.create` |     | `/orders/[id]` · PaymentPanel — append-only; **invalidates the detail**, unlike fee and transition |
| `POST`  | `/api/v1/orders/admin/<pk>/transition/` | `orders.order.transition`      |     | `/orders/[id]` · TransitionPanel — only reachable edges render                                     |

## Phase 6 — `modules/customers` + `modules/reviews`

`customers` · `customer_oversight` · **7 endpoints**

| Method | Route                                            | Permission key                      | SA  | Screen                                                                            |
| ------ | ------------------------------------------------ | ----------------------------------- | --- | --------------------------------------------------------------------------------- |
| `GET`  | `/api/v1/customers/admin/`                       | `customers.customer.list`           |     | `/customers` · the queue, `?q=` + the two-value status filter                     |
| `GET`  | `/api/v1/customers/admin/<pk>/`                  | `customers.customer.read`           |     | `/customers/[id]` · profile, consents, addresses                                  |
| `GET`  | `/api/v1/customers/admin/<pk>/activity/`         | `customers.activity_event.list`     |     | `/customers/[id]` · the activity timeline, all 8 event types                      |
| `POST` | `/api/v1/customers/admin/<pk>/block/`            | `customers.customer.block`          |     | `/customers/[id]` · openReasonConfirmModal — the reason lands in `blocked_reason` |
| `POST` | `/api/v1/customers/admin/<pk>/restore/`          | `customers.customer.restore`        |     | `/customers/[id]` · plain confirm, no reason collected                            |
| `GET`  | `/api/v1/customers/admin/reviews/`               | `customers.review.moderation_queue` |     | `/reviews` · the moderation queue, oldest first, three status tabs                |
| `POST` | `/api/v1/customers/admin/reviews/<pk>/moderate/` | `customers.review.moderate`         |     | `/reviews` · VerdictModal — the note is required only on reject                   |

## Phase 7 — `modules/company`

`company` · `store_profile` · **3 endpoints**

| Method  | Route                            | Permission key              | SA  | Screen                                                         |
| ------- | -------------------------------- | --------------------------- | --- | -------------------------------------------------------------- |
| `PUT`   | `/api/v1/company/admin/hours/`   | `company.business_hour.set` |     | `/company` · Opening hours — the whole week, seven rows        |
| `GET`   | `/api/v1/company/admin/profile/` | `company.profile.read`      |     | `/company` · Profile — and the `media` map behind the previews |
| `PATCH` | `/api/v1/company/admin/profile/` | `company.profile.update`    |     | `/company` · Profile — fields as JSON, images as multipart     |

## Phase 7 — `modules/accounts` (superadmin only)

`authenticate` · `account_management` · **11 endpoints**

| Method  | Route                                           | Permission key                      | SA  | Screen                                                           |
| ------- | ----------------------------------------------- | ----------------------------------- | --- | ---------------------------------------------------------------- |
| `GET`   | `/api/v1/auth/users/`                           | `authenticate.user.list`            |     | `/accounts` · the queue (superadmin only)                        |
| `POST`  | `/api/v1/auth/users/`                           | `authenticate.user.create`          |     | `/accounts` · CreateAccountModal — one-time password reveal      |
| `GET`   | `/api/v1/auth/users/<user_id>/`                 | `authenticate.user.read`            |     | `/accounts/[id]` · the profile                                   |
| `PATCH` | `/api/v1/auth/users/<user_id>/`                 | `authenticate.user.update`          |     | `/accounts/[id]` · AccountProfileForm                            |
| `POST`  | `/api/v1/auth/users/<user_id>/block/`           | `authenticate.user.block`           |     | `/accounts/[id]` · openReasonConfirmModal — revokes sessions too |
| `GET`   | `/api/v1/auth/users/<user_id>/events/`          | `authenticate.user.list_events`     |     | `/accounts/[id]` · authentication activity, all 17 event types   |
| `POST`  | `/api/v1/auth/users/<user_id>/reset-mfa/`       | `authenticate.user.reset_mfa`       |     | `/accounts/[id]` · SecureAccountPanel, step 2                    |
| `POST`  | `/api/v1/auth/users/<user_id>/reset-password/`  | `authenticate.user.reset_password`  |     | `/accounts/[id]` · SecureAccountPanel, step 1 — one-time reveal  |
| `POST`  | `/api/v1/auth/users/<user_id>/restore/`         | `authenticate.user.restore`         |     | `/accounts/[id]` · plain confirm, no body to send                |
| `GET`   | `/api/v1/auth/users/<user_id>/sessions/`        | `authenticate.user.list_sessions`   |     | `/accounts/[id]` · AccountSessionsPanel                          |
| `POST`  | `/api/v1/auth/users/<user_id>/sessions/revoke/` | `authenticate.user.revoke_sessions` |     | `/accounts/[id]` · revoke one, or all of them                    |

## Phase 7 — `modules/audit`

`audit` · `audit_review` · **3 endpoints**

| Method | Route                              | Permission key       | SA  | Screen                                               |
| ------ | ---------------------------------- | -------------------- | --- | ---------------------------------------------------- |
| `GET`  | `/api/v1/audit/events/`            | `audit.event.list`   |     | `/audit` · the log, nine AND-combined filters        |
| `GET`  | `/api/v1/audit/events/<event_id>/` | `audit.event.read`   |     | `/audit/[id]` · changes as a diff, metadata as a bag |
| `GET`  | `/api/v1/audit/events/facets/`     | `audit.event.facets` |     | `/audit` · every filter's options — never hard-coded |

## Phase 7 — `modules/policy`

`policy_engine` · `policy_engine_administration` · **7 endpoints**

| Method | Route                                                     | Permission key                             | SA  | Screen                                          |
| ------ | --------------------------------------------------------- | ------------------------------------------ | --- | ----------------------------------------------- |
| `GET`  | `/api/v1/policy/apps/`                                    | `policy_engine.application.list`           |     | `/policy` · the applications rail               |
| `GET`  | `/api/v1/policy/apps/<app_key>/`                          | `policy_engine.application.read`           |     | `/policy` · the app detail drawer               |
| `GET`  | `/api/v1/policy/endpoints/<permission_key>/`              | `policy_engine.endpoint.read`              |     | `/policy/[permissionKey]` · the endpoint header |
| `GET`  | `/api/v1/policy/endpoints/<permission_key>/changelog/`    | `policy_engine.endpoint.read_changelog`    |     | `/policy/[permissionKey]` · Change log tab      |
| `GET`  | `/api/v1/policy/endpoints/<permission_key>/dependencies/` | `policy_engine.endpoint.read_dependencies` |     | `/policy/[permissionKey]` · Dependencies tab    |
| `GET`  | `/api/v1/policy/endpoints/<permission_key>/versions/`     | `policy_engine.endpoint.read_versions`     |     | `/policy/[permissionKey]` · Version history tab |
| `GET`  | `/api/v1/policy/permissions/tree/`                        | `policy_engine.permission.tree`            |     | `/policy` · the permission tree                 |

## Shared media routes — Phases 4 and 7

Rendered as an `<img src>`, not fetched by a query. Two notes that decide how:

- **No derivatives and no thumbnails** (`inventory` §9) — the stream serves the
  uploaded original. Grids must lazy-load and constrain by CSS.
- An `is_staff` token **may** fetch draft and archived image bytes, which is what
  makes editor preview work — so the bearer token goes on image requests inside
  the product editor.

| Method | Route                                 | Permission key          | Screen                                                                                                                                                     |
| ------ | ------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/v1/company/media/<field>/`      | `company.profile.media` | —                                                                                                                                                          |
| `GET`  | `/api/v1/inventory/brands/<pk>/logo/` | `inventory.brand.logo`  | `/catalogue` · Brands tab — rendered as `<img src>`, never fetched                                                                                         |
| `GET`  | `/api/v1/inventory/images/<pk>/file/` | `inventory.image.file`  | `/catalogue/products/[id]` · Images tab via `AuthedImage` — **blob-fetched**, because an `<img>` cannot send the staff token that makes draft preview work |

## Phase 8 — `modules/overview`

**No endpoints of its own.** The dashboard composes the sibling modules'
`list*` functions with `?page_size=1` and reads `meta.count` — there is no
analytics endpoint, and none is assumed. So there is nothing to map here that
is not already mapped above, and adding rows would double-count the six
endpoints it reads (orders ×2 filters, low-stock, reviews, audit events).

| Read                                      | For                                         |
| ----------------------------------------- | ------------------------------------------- |
| `orders.order.list` `?status=` ×3         | Orders needing action — three counts summed |
| `orders.order.list` `?payment_status=` ×2 | Orders unpaid or part-paid                  |
| `orders.order.list` (one capped page)     | Orders per day — the **only** row fetch     |
| `inventory.variant.low_stock`             | The tile and the "Running out" strip        |
| `customers.review.moderation_queue`       | The tile and the moderation strip           |
| `audit.event.list`                        | The "Latest activity" strip                 |

## Tally

| Group                                            | Endpoints | Phase |
| ------------------------------------------------ | --------: | ----- |
| `authenticate` · `authentication`                |         8 | 2     |
| `authenticate` · `session_management`            |         2 | 2     |
| `inventory` · `catalogue_management`             |        41 | 3 / 4 |
| `inventory` · `stock_management`                 |         3 | 4     |
| `orders` · `order_fulfilment`                    |         6 | 5     |
| `customers` · `customer_oversight`               |         7 | 6     |
| `company` · `store_profile`                      |         3 | 7     |
| `authenticate` · `account_management`            |        11 | 7     |
| `audit` · `audit_review`                         |         3 | 7     |
| `policy_engine` · `policy_engine_administration` |         7 | 7     |
| media (shared)                                   |         3 | 4 · 7 |
| **Total**                                        |    **94** |       |
