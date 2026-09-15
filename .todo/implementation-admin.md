# Implementation Plan — `mwi-admin` (Microworld Ecommerce Admin)

**Tier 2 — build.** Single source of truth for this task. Check every box the moment
its step completes. Delete this file when the last box is checked.

**Companion plan:** `.todo/implementation-web.md` (storefront). The two are independent
builds — they share no code, only the backend contract. See §Cross-plan below.

---

## 0. Decisions taken (locked — do not relitigate)

| #   | Decision                                                                          | Consequence                                                                                                                                                                                                                 |
| --- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `mwi-admin` **clones `mojito-app` wholesale — structure _and_ look**, rename only | No design phase. The bit/dot-matrix language, `bit.css`, `ADMIN_SURFACE`, mono type voices and `theme.mantine.ts` all come across as-is. **`mojito-app` itself is never modified.** No `/ui-ux-pro-max`, no `/sync-design`. |
| 2   | Backend is **not reachable** — build fixtures-first                               | Every module ships `<name>.api.ts` (real signatures, stubbed bodies) + `<name>.fixtures.ts`. Phase 10 is the single cutover.                                                                                                |
| 3   | Backend docs are **copied in and `/sync-api`'d**                                  | `apps/mwi-admin/docs/backend/<domain>/` becomes the tracked canonical intake. Six `/sync-api` runs. Contract digests give later sessions drift detection.                                                                   |
| 4   | **One requirements doc up front**, then parallel `module-builder` batches         | `docs/requirements/mwi-admin.md`. The backend flow docs already bind every screen to its endpoints, so the interview is mostly transcription.                                                                               |
| 5   | **Full scope** — every admin surface is in                                        | Accounts + sessions, audit log, policy registry, company profile. 91 endpoints, zero deferred.                                                                                                                              |

---

## 1. What is being built

An admin portal for a single-vendor Nepali tech store, over a Django/DRF backend that is
**fully documented and fully built** (130 registered endpoints, CI-gated contract docs).

**91 endpoints belong to this portal** (+3 shared media routes rendered as `<img src>`):

| Backend app        | Admin endpoints | Owns                                                                                                                                  |
| ------------------ | --------------: | ------------------------------------------------------------------------------------------------------------------------------------- |
| `authenticate`     |              21 | Staff identity: session-bound JWT, TOTP MFA, device sessions (max 3), account provisioning                                            |
| `inventory`        |              44 | Taxonomy (departments/categories/brands/product-types/attributes/values), products, variants, specs, images, append-only stock ledger |
| `customers`        |               7 | Customer oversight + review moderation queue                                                                                          |
| `orders`           |               6 | Fulfilment queue, status machine, delivery fee, payment facts                                                                         |
| `policy_engine`    |               7 | Read-only endpoint/permission registry                                                                                                |
| `company`          |               3 | Singleton store profile + weekly business hours                                                                                       |
| `audit`            |               3 | Cross-app append-only activity history                                                                                                |
| **media (shared)** |               3 | `inventory/images/<id>/file/`, `inventory/brands/<id>/logo/`, `company/media/<field>/`                                                |

### Authority model — build navigation around this

Two tiers only. **`superadmin` is NOT a superset of `admin`** (`core/INTEGRATION.md` §10):

- **`superadmin`** — the store owner. Account management (`/auth/users/*`) **and the 8
  structural catalogue deletes**. Does not participate in day-to-day operations.
- **`admin`** — everyone who works in the store, one login each. Full authority over
  catalogue, stock, orders, customers, moderation, company profile. Manages no accounts,
  deletes no structural catalogue records.

The 8 superadmin-only deletes: `department`, `category`, `brand`, `product_type`,
`attribute`, `attribute_value`, `product`, `variant`. **Read them from
`registry_export.json` (`requires_superadmin`) — never hardcode the list**
(`inventory/INTEGRATION.md` §3). An `admin` must not be _shown_ the control.

> A third tier `staff` was removed 2026-08-18. Historical `audit` rows may still carry
> `actor_type: "staff"` — render it, never offer it.

---

## Phase 0 — Scaffold `mwi-admin` from `mojito-app`

- [x] Create branch `dev/mwi-admin`
- [x] `cp -R apps/mojito-app apps/mwi-admin`, then delete `.next`, `node_modules`, `*.tsbuildinfo`
- [x] `package.json` → `"name": "mwi-admin"`; keep every `@peppermint/*` workspace dep, `zod`, `zustand`, versions unchanged
- [x] **Delete the three mojito domain modules** — `modules/core/brief/`, `modules/core/stories/`, `modules/core/watches/`, and `modules/core/_shared/` (media vocabulary, not ours). Delete their `app/(admin)/` routes.
- [x] **Keep verbatim** — `components/bit-*`, `components/brand-splash`, `components/color-scheme-toggle`, `components/delta`, `components/dotted-baseline`, `components/maybe-link`, `components/pill`, `components/section-heading`, `components/stat-tile`, `components/step-chart`, `lib/bit.ts`, `lib/format.ts`, `config/theme/*` (incl. `bit.css`, `surface.ts`, `theme.mantine.ts`), `layouts/root-layout/`, `layouts/admin-layout/`, `stores/authStore.ts`, `lib/api.ts`
- [x] Rename `components/mojito-mark/` → `components/microworld-mark/`; replace the single inline SVG path with the Microworld glyph. Keep the `currentColor` + `aria-hidden`-unless-titled contract.
- [x] Keep `modules/core/auth/` as the starting skeleton — it is rewritten in Phase 2 against the real `authenticate` contract, but `AuthShell`, `auth-frame`, `auth-aside`, `legal-note`, `refusal-alert` come across intact
- [x] **Delete `modules/core/auth/components/provider-buttons/` and `identity-grid/`** — there is no OAuth/social login in `authenticate`. Remove `PROVIDER_REFUSAL` with them.
- [x] `tsconfig.json` — confirm it extends `tsconfig.base.json` and `@/*` → `./*`
- [x] `.env.example` → `NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1`
- [x] `pnpm install` at repo root; confirm `pnpm --filter mwi-admin check-types` runs
- [x] Rewrite `docs/AI.md` header for Microworld (routes/modules tables are filled in as phases land — do not leave mojito's Brief/Stories/Watches rows)
- [x] **Delete** `docs/api-contracts/`, `docs/decisions/`, `docs/patterns/` inherited from mojito (media-intelligence specific). **Keep `docs/design/`** — it documents the bit language we are keeping.
- [x] `pnpm format && pnpm --filter mwi-admin check-types && pnpm --filter mwi-admin lint`
- [x] Commit: `[mwi-admin] add: scaffold cloned from mojito-app`

### Phase 0 deviations — two, both forced by the clone

1. **The mark was not "a single inline SVG path".** `mojito-mark` was a wrapper
   around Phosphor's `LeafIcon`. The Microworld mark is therefore a _new_ inline
   SVG rather than a swapped path: a stroked ring with a filled dot, on the
   24-unit grid, in `currentColor`. The `aria-hidden`-unless-titled contract is
   kept exactly.
2. **`components/bit-columns/` and `bit-split/` imported types from `_shared/`,**
   which the same checklist item deletes. "Keep verbatim" and "delete `_shared`"
   could not both hold, so `DayVolume` and `SentimentSplit` moved into each
   component's own `.types.ts` — which is where the repo's Component Structure
   puts a component's types anyway. Both are flagged in place as inherited
   shapes: `DayVolume` is reshaped by Phase 8 (orders per day, not sentiment),
   and `BitSplit` has no call site and is marked for deletion if Phase 8 ships
   without reaching for it.

Two more things the checklist did not name but the app could not compile or run
without:

- **`modules/overview/`** — a placeholder `ModuleOverview` for `/`. Deleting the
  Brief left the route that `useSignIn` lands on with nothing to render, which
  would make every correct sign-in look broken for the whole of Phases 2–7. It
  says on the page that the dashboard is Phase 8.
- **`layouts/admin-layout/*.navigation.ts`** — rewritten to a single Overview
  row. Phase 9 owns the full rail; a row is added in the same phase as the route
  it points at, because a rail where ten of eleven sections 404 teaches the
  operator that the navigation lies.

`/forgot-password` was **kept** for now and flagged in both AI maps: it is not in
the backend's screen inventory and `authenticate` publishes no self-service
reset, so Phase 2 either rewrites it to say who to ask or deletes it.

---

## Phase 1 — Contract intake + the single requirements doc

### 1a. Copy the consumer-facing docs in (tracked)

`.backend/` is gitignored, so the contract must be copied to survive. **Only the consumer
contract** — never `API.md`, never `DATA_CONTRACT.md`, never app source
(`FRONTEND_README.md` §2 "Never read these").

- [x] `apps/mwi-admin/docs/backend/_project/` ← `.backend/backend/core/docs/INTEGRATION.md`, `.backend/FRONTEND_README.md`, `.backend/concepts/project_overview.txt`
- [x] `apps/mwi-admin/docs/backend/authenticate/` ← `INTEGRATION.md` + `concepts/authenticate.txt` + `concepts/authenticate_flows.md`
- [x] `apps/mwi-admin/docs/backend/inventory/` ← same triple
- [x] `apps/mwi-admin/docs/backend/orders/` ← same triple
- [x] `apps/mwi-admin/docs/backend/customers/` ← same triple
- [x] `apps/mwi-admin/docs/backend/company/` ← same triple
- [x] `apps/mwi-admin/docs/backend/audit/` ← same triple
- [x] `apps/mwi-admin/docs/backend/policy_engine/` ← `INTEGRATION.md` + `concepts/policy_engine_flows.md` **only** (core-infrastructure app — no concept file is correct, not a defect; `FRONTEND_README.md` §2 exception)
- [x] Copy `registry_export.json` + `openapi.json` to `docs/backend/_project/` — the authoritative endpoint inventory and the `requires_superadmin` source
- [x] Record each source file's `Change History` version in `docs/backend/_project/INTAKE.md` so drift is detectable later

### 1b. Run `/sync-api` per domain

- [x] `/sync-api mwi-admin authenticate`
- [x] `/sync-api mwi-admin inventory`
- [x] `/sync-api mwi-admin orders`
- [x] `/sync-api mwi-admin customers`
- [x] `/sync-api mwi-admin company`
- [x] `/sync-api mwi-admin audit`
- [x] `/sync-api mwi-admin policy_engine`

Each run produces the contract digest + the typed API layer. **Type every payload from
each app's `INTEGRATION.md` §4 — never from the OpenAPI bodies**, which are generic
(`core/INTEGRATION.md` §8 Limitation).

### 1c. Global type + client conventions (write once, before any module)

- [x] `lib/api.ts` — `configureApiClient({ baseURL, refreshEndpoint: "/auth/refresh/", ... })`; `unwrapEnvelope` stays `true`
- [x] `configureAppMutations({ getErrorMessage })` — resolve `error.code` **per app**, never one global handler (`core/INTEGRATION.md` §3: "An app may replace a global code — do not write a single global handler and assume it fires")
- [x] `lib/types.ts` — `ApiErrorDetails = Record<string, unknown>` and narrow per code. **Never `Record<string, string[]>`** (`core/INTEGRATION.md` §3, explicit).
- [x] `lib/money.ts` — NPR decimal **strings**. Never `parseFloat` for anything but display; never for arithmetic that is sent back.
- [x] `lib/bs.ts` — render the `*_bs` Bikram Sambat twin objects (`{ year, month, day, month_name, display }`). Present on `audit` events and every user-facing `orders` date. A twin is `null` whenever its Gregorian source is null.
- [x] `lib/pagination.ts` — `data` is a **bare array**, page meta in `meta`. `page_size` above 100 is **clamped, not rejected** — read `meta.page_size`, never assume what you asked for. An out-of-range `?page=` returns **404, not an empty page** — `DataTableShell` must treat that 404 as "empty page", not as an error state.
- [x] `lib/superadmin.ts` — load `requires_superadmin` from the copied `registry_export.json`; expose `useRequiresSuperadmin(permissionKey)` so controls are hidden, not just 403'd

### Phase 1a–1c notes

- **`core/docs/INTEGRATION.md` is filed as `_project/core-INTEGRATION.md`**, so a
  path ending `_project/INTEGRATION.md` cannot be mistaken for a domain contract.
- **`registry_export.json` + `openapi.json` came from
  `.backend/backend/core/policy_engine/docs/`**, not from a top level — that is
  where the backend keeps them.
- **`COVERAGE.md` was generated in Phase 1, not deferred.** 94 rows from the
  registry export, `Screen` column empty, filled in the phase that builds each
  screen. The registry confirms the plan's 91 + 3 split and the eight
  superadmin-only deletes exactly.
- **`/sync-api` was run against the _consumer_ triple, not the skill's assumed
  file set.** `mint-api-sync` expects `API.md` + `DATA_CONTRACT.md`; this intake
  deliberately excludes both (`FRONTEND_README.md` §2), so each digest was built
  from `INTEGRATION.md` §4 + the flow file + the concept file. Same output, and
  the only correct input.
- **`lib/pagination.ts` also absorbs a primitive mismatch the plan did not
  anticipate:** `createResourceApi` sends `pageSize`, `search` and `ordering`
  verbatim, and this backend uses `page_size`, `?q=`/`?search=`, and no ordering
  param at all. Page size therefore goes through `filters`. Adding the mapping to
  `@peppermint/admin` is the better long-term answer and is a package public-API
  change; this app is the only consumer today.
- **`lib/superadmin.ts` reads a generated module, not the JSON.** The export is
  112 KB for eight strings, so `scripts/generate-superadmin.mjs` derives
  `config/superadmin.generated.ts` at build time. The list is still derived from
  the registry, never authored; re-run it whenever the registry is re-copied.

### Corrections to later phases, found in the contract read

Each is recorded in the relevant digest. **Read the digest before building the
phase** — these are the ones that would have shipped as bugs:

| Phase | The plan says                                                     | The contract says                                                                                           |
| ----- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 4     | variant `coordinates`                                             | the write field is **`attribute_value_ids`**                                                                |
| 5     | "transition/fee/payment responses carry the full refreshed order" | **payments returns only the PaymentRecord** — it must invalidate the detail query                           |
| 6     | moderate with `moderation_note`                                   | send **`approve: boolean` + `note`**                                                                        |
| 2     | `statusColumn(Session.is_active)` + 9 `revoked_reason` badges     | both lists return **active sessions only** — both columns would hold one constant value                     |
| 7     | the policy screen surfaces `requires_superadmin`                  | **the policy API does not expose it** — only the committed registry does                                    |
| 2     | forced password change is "blocking, no route out except success" | success **revokes every session** — it bounces to `/sign-in`, not to `/`                                    |
| 5     | delivery fee is settable while pending/confirmed                  | also **re-derives `payment_status`**: a fee after full payment flips `paid` → `partial`                     |
| 5     | staff placement takes `items: [{ variant, quantity }]`            | `quantity` is bounded **1–20** per line                                                                     |
| 3     | six taxonomy resources, delete conflicts                          | plus **`INVENTORY_CATEGORY_TYPE_LOCKED`** and **`INVENTORY_ATTRIBUTE_TYPE_LOCKED`**                         |
| 4     | product images ≤ 5 MB                                             | yes — but **brand and company logos are ≤ 2 MB**, and an image's **file is immutable** (delete + re-upload) |
| 4     | low-stock queue                                                   | covers **only active variants of published products** — a draft's depleted variant never appears            |
| 2     | MFA code field                                                    | **`otp_code` at login, `code` at verify/disable** — and `AUTH_MFA_INVALID` is 401 at one, 400 at the other  |

### 1d. The requirements document

- [x] Run `/design-decisions` **once, for the whole admin** — page inventory, form field order, column order + icons, feasibility against the `@peppermint/admin` shells. Input: the screen names the backend already published (§Screen inventory below).
- [x] Run `/form-builder` for the three non-trivial form surfaces only: **Product editor** (5 tabs), **Staff order placement**, **Company profile**. Everything else is a single-group form.
- [x] `/plan-module` → `docs/requirements/mwi-admin.md` with every module tagged by type + the reuse map + the parallel-safety plan
- [x] Commit: `[mwi-admin/docs] add: backend contract intake and requirements document` — split into two commits (1a–1c, then 1d)

### Phase 1d notes

**Four design forks confirmed** via the `/design-decisions` Phase 1.5 gate:

1. **Taxonomy is four tabs, with product types as master-detail** — not six
   sibling tabs. The `is_variant_axis` vs `is_filterable` call needs a type's
   whole attribute set in view; two flat tabs behind two selectors make it one
   row at a time.
2. **The product editor is a short `/new` then a six-tab workbench** — matching
   the API, which creates a draft and then takes five more calls.
3. **The order detail is two columns with a sticky action rail** — the next
   action is never scrolled away on a twenty-line order.
4. **Session restore via the production refresh cookie.** The store stays in
   memory with no `persist`; the gate attempts one `POST /auth/refresh/` on boot.
   A reload becomes survivable without widening what JavaScript holds.

**Three module-shape corrections to this plan**, recorded in `decisions.md` §2:

- `catalogue/taxonomy` is a **ContainedModule**, not MultiPage — one route, four
  tabs, every edit in a modal. No sub-route exists.
- `catalogue/stock` gains **`/catalogue/stock/[variantId]`**. A paginated ledger
  is ruled out of an overlay (`DESIGN.md` 5F), and a SKU's ledger is the thing
  one operator sends another.
- **`/forgot-password` is deleted, not rewritten.** `authenticate` §1: there is
  no forgot-password flow. A route for one sentence is furniture; the sentence
  goes under the sign-in button.

Also: **no `/mfa-challenge` route.** One-step MFA login is valid, so the
challenge is a second step revealed in place on `/sign-in` — a route would carry
a password across a navigation.

**`/form-builder` found the structural fact that shapes Phase 4:** the product
editor's six tabs write to six endpoints and **no call saves a product whole**,
so they are six independent forms, not six steps. `/[id]` carries **no
`FormShell`** — that shell owns one submit footer.

**Six icons added to `@peppermint/ui/icons`** (additive, one export line each):
`PackageIcon`, `CubeIcon`, `BarcodeIcon`, `ReceiptIcon`, `TruckIcon`,
`DeviceMobileIcon`. CLAUDE.md's sanctioned path — importing
`@phosphor-icons/react` directly is hook-blocked.

**The palette has two jobs here, not three.** The stance pair (orange ↔ blue)
encodes a media-analysis polarity that does not exist in a shop, so it is left
defined and unreferenced — **not** repurposed as status colour, because
`design-system.md` §1 forbids a colour doing a second job. Every status set is
word + icon + ink density with red reserved for bad news.

---

## Phase 2 — Identity: the gate, the forced flows, and my own security

**Nothing else can be built until this works** — a fresh staff account cannot reach any
screen without clearing the forced gates.

### Module `modules/core/auth` (MultiPageModule)

- [x] `auth.types.ts` — `User`, `SessionTokens`, `MfaEnrollment`, `Session`, `AuthEvent` from `authenticate/INTEGRATION.md` §4
- [x] `auth.api.ts` + `auth.fixtures.ts` (mojito pattern: real signatures, stubbed bodies, snippets in docblocks)
- [x] **Sign-in** `/sign-in` — username + password + **`device_id`**. `device_id` is a client-chosen stable string: generate once, persist in `localStorage`, reuse on every login from this browser. Losing it burns a device slot (max 3).
- [x] One refusal sentence for every cause — keep mojito's `SIGN_IN_REFUSAL`. Never surface the server's reason.
- [x] **Forced password change** `/force-password-change` — triggered by `must_change_password: true` on the login response _or_ on `me`. Blocking: no route out of it except success. Password rules are Django validators (min 12, common-password, numeric, similarity); **render `error.details.new_password` verbatim** — the messages are not enumerated in the contract.
- [x] **Forced MFA enrollment** `/mfa-enroll` — triggered by `mfa_enrollment_required: true` (mandatory for superadmin). `POST /auth/mfa/enroll/` returns `{ secret, otpauth_url }` **once, never again**. Render `otpauth_url` as a QR (SHA1/6/30s standard) **and** show `secret` for manual entry. Then `POST /auth/mfa/verify/`.
- [x] **MFA challenge on login** — wire per `authenticate_flows.md` "Enroll and use MFA"
- [x] The auth gate stays in `layouts/admin-layout/` — **one gate, nowhere else**. No token → `router.replace("/sign-in")` in an effect with `BrandSplash` rendered meanwhile. Never redirect during render.
- [x] Gate extension: token present **but** `must_change_password` or `mfa_enrollment_required` → redirect to the forced route, not to `/`
- [x] `stores/authStore.ts` — **in-memory only, no `persist`** (mojito's rule, kept). The admin is not a storefront; a reload signing you out is the accepted trade. Dev returns `refresh` in the body; production it is an HttpOnly cookie and absent — handle both.

### Module `modules/core/security` (ContainedModule, `/security`)

Every signed-in user's own account. Not account management.

- [x] `GET /auth/me/` — profile card. **Read-only**: `authenticate` §9 — there is no self-profile-edit endpoint. An admin can change nothing about their own profile. Say so on the screen; do not render disabled inputs that imply a future save.
- [x] `POST /auth/password/change/` — change my password
- [x] `GET /auth/sessions/` — my device sessions table: `device_name`, `ip_address`, `last_used_at`, `idle_expires_at`, `expires_at`, `revoked_reason`. Max 3 devices; a 4th login evicts the oldest (`revoked_reason: "device_limit"`).
- [x] `POST /auth/sessions/revoke/` — revoke a device. `openReasonConfirmModal` for revoking the **current** session (it signs you out).
- [x] `POST /auth/mfa/enroll/` / `verify/` / `disable/` — voluntary MFA for an admin. **No backup codes exist** (`authenticate` §9, deliberate) — the enrollment screen must say that losing the authenticator means a manager reset, and that a superadmin needs shell access.
- [x] `statusColumn` for `Session.is_active`; `revoked_reason` enum → 9 distinct badges
- [x] Wrap in `ModuleErrorBoundary`
- [x] `pnpm format && pnpm check-types && pnpm lint`
- [x] Commit: `[mwi-admin/auth] add: staff identity, forced gates, and device sessions`
- [ ] **Review ask** (`PARALLEL.md` §7) — do not launch unprompted

### Phase 2 notes

**Two things this phase deleted**, both because the contract says they cannot
exist: `/forgot-password` (no self-service reset — replaced by one sentence
naming who can help) and the never-built `/mfa-challenge` (a one-call login is
valid, so the challenge is revealed in place on `/sign-in`).

**One route group added.** `app/(forced)/` holds the two forced gates with
`LayoutForced` guarding them. They cannot live inside `(admin)` — that gate
redirects _to_ them, which would loop — and they cannot be ungated, because
without a token there is no account to act on. `landingFor(user)` is the single
source of the gate order, shared by the door and both gates.

**`authStore.restore` is a three-state**, not a boolean. The gate needs a third
answer — _not yet_ — or every reload bounces a signed-in operator to the door in
the window before the restore settles.

**One mutation in the app does not use `useAppMutation`:** `useSignIn`. The
primitive notifies on every rejection and `AUTH_MFA_REQUIRED` is a protocol step,
not a failure — a red toast there tells the operator they got something wrong
when they did not. Documented on the hook and in both AI maps.

**Two plan corrections applied**, both from the digest:

- The forced password change ends at **`/sign-in`**, not `/` — success revokes
  every session including the current one.
- **No `statusColumn(is_active)` and no nine-badge `revoked_reason` column** on
  the devices table. Both session lists return active rows only, so each column
  would hold one constant value and imply a history the endpoint cannot return.

**`openReasonConfirmModal` was the wrong primitive** for revoking the current
device: it demands a reason of ≥ 10 characters and `POST
/auth/sessions/revoke/` takes none. `modals.openConfirmModal` instead.

### ⚠ One new dependency — `qrcode-generator`

Added to `apps/mwi-admin` (not to a package). Flagged per CLAUDE.md.

- **Overlaps nothing in the stack.** It is a QR encoder: Reed–Solomon plus the
  module matrix, zero runtime dependencies.
- **Only the matrix is used.** `components/qr-code/` draws every pixel itself, as
  `<rect>` cells on the lattice — which is `design-system.md`'s own rule for
  charts, so a QR drawn this way is the app's language rather than a foreign
  asset.
- **The alternatives were worse.** Hand-writing the encoder is possible and a
  subtly wrong one produces a code that scans to the _wrong secret_, which locks
  somebody out of their own account. A hosted QR service would put a **TOTP
  secret** in a URL to a third party.
- **It does not follow the colour scheme** — always dark-on-light, in both
  schemes, because a QR is a machine-readable target and plenty of decoders fail
  on an inverted symbol. The two colours are literals for the same reason: a
  token someone later re-cuts for contrast would silently break a scanner.

---

## Phase 3 — Catalogue foundations: the taxonomy

`inventory` is described by the backend as "the heart of the system". Everything else in
the catalogue depends on this phase. **Six resources, all `ModalTableShell`** — none has a
single-record GET (the list _is_ the read surface, `inventory` §9), all are **unpaginated**.

### Module `modules/catalogue/taxonomy` (MultiPageModule, `/catalogue`)

- [x] `taxonomy.types.ts` — `Department`, `Category`, `Brand`, `ProductType`, `Attribute`, `AttributeValue`
- [x] `taxonomy.api.ts` + `.fixtures.ts` — `createResourceApi` × 6
- [x] `taxonomy.keys.ts` — `createQueryKeys` × 6. **Array form only**; never `"departments.list"`.
- [x] **Departments** tab — `ModalTableShell`. Fields: `name`, `slug`, `description`, `display_order`, `is_active`. **Slug is client-supplied, never auto-generated** (§3).
- [x] **Category tree** tab — the one screen that is not a flat table. `GET /categories/` returns the **full tree, flat**; rebuild from `parent`. Max depth 3. A category's `department` must match its parent's. Only leaves bound to a `product_type` can hold products.
  - Tree affordances: expand/collapse, drag-to-reorder writing `display_order`, inactive nodes dimmed
  - Visual distinction between **structural** parents (`product_type: null`) and **leaves** — this is the single most consequential thing on the screen, because a structural category silently cannot hold products
  - Failure `INVENTORY_CATEGORY_TREE_INVALID` → inline error on the tree form (wrong department / depth > 3 / cycle)
- [x] **Brands** tab — `name`, `slug`, `logo` (upload), `description`, `is_active`. Logo renders from `/inventory/brands/<id>/logo/`, **not** from the `logo` storage path in the JSON.
- [x] **Product types** tab — `name`, `description`. Parent of the attribute set.
- [x] **Attributes** tab — filtered by `?product_type=<uuid>`. Fields: `name`, `code`, `value_type` (`text|integer|decimal|boolean`), `unit`, `is_filterable`, `is_variant_axis`, `display_order`.
  - `is_variant_axis` vs `is_filterable` is the decision that shapes the storefront. The form must explain: **axis** → the variant picker; **filterable** → a storefront facet. Getting it wrong is only discoverable on the storefront.
- [x] **Attribute values** tab — filtered by `?attribute=<uuid>`. `value_text`, `display_order`. `value_number` is **server-derived and read-only** — never send it.
  - Failure `INVENTORY_ATTRIBUTE_VALUE_INVALID` → inline: the text does not parse as the attribute's type
- [x] **All six deletes are superadmin-only.** Hide the control for an `admin` via `useRequiresSuperadmin`, do not merely let it 403.
- [x] Delete conflicts return **409** with `*_IN_USE` — render as a blocking dialog naming what still references it, not a toast
- [x] `ModuleErrorBoundary` with `resetKeys`
- [x] Verify + commit: `[mwi-admin/catalogue] add: taxonomy tree, brands, product types and attributes`

### Phase 3 notes

**Four tabs, not six** — the confirmed design. `attributes/` and
`attribute-values/` live inside the Product types tab as a master-detail, because
the axis-versus-facet decision is made relative to a type's _other_ attributes
and two flat tabs behind two selectors make it one row at a time.

**Module type corrected to `[CUSTOM]`**, not ContainedModule: two of the four
tabs are not tables, so no single shell fits. The flat two use `ModalTableShell`
inside the tab host.

**Only three of the six resources have mutation hooks.** Departments, brands and
product types are written by their shells — writing hooks for them would rebuild
`ModalTableShell`. What has hooks is what no shell covers.

**Deletes are hidden by omitting `onDeleteApi`**, which is what removes the
button; `useCanUse` decides. And `ModalTableShell` does **not** consult
`getErrorMessage` on delete, so the two flat tabs wrap their delete, raise the
`*_IN_USE` dialogue, and rethrow.

**A reorder sends two fields only.** `reorderCategory` writes `parent` and
`display_order` — sending the form shape would carry a stale `product_type` from
a row nobody opened and silently change a category's type. It is silent on
success (the tree already moved) and loud on failure.

**Depth and cycles are prevented, not refused.** A node at depth 3 has no "add
inside" action, and the parent picker omits the category, its descendants, the
ceiling and anything in another department — three of the four causes
`INVENTORY_CATEGORY_TREE_INVALID` covers.

**Two Mantine 9 API differences found:** `Collapse` takes `expanded`, not `in`;
`Grid` takes `gap`, not `gutter`. Both differ from v7, which is what CLAUDE.md's
"check Mantine 9 docs for prop names" is about.

**No new dependency.** The tree's drag-and-drop is native HTML5 — the gesture is
one-dimensional and the two drop intents come from the pointer's position within
a row, which is forty lines rather than a library.

---

## Phase 4 — Products and stock

The largest surface in the build. Dispatch **two `module-builder` agents in parallel** —
`products` and `stock` touch disjoint folders.

### Module `modules/catalogue/products` (MultiPageModule)

Routes: `/catalogue/products`, `/catalogue/products/new`, `/catalogue/products/[id]`

- [x] `products.types.ts` — `ProductAdminRow`, `ProductAdminDetail`, `VariantAdmin`, `Image`, `SpecificationRow`, `RelatedLink`
- [x] **Product list** — `DataTableShell`, paginated. Columns: name, brand, category, `statusColumn(status)` (`draft|published|archived`), `booleanColumn(is_featured)`, `variant_count`, `dateColumn(updated_at)`.
  - Filters: `?status=`, `?category=<uuid>` (**includes descendants**), `?brand=<uuid>`, `?q=` (name **or variant SKU** substring), `?featured=`
  - Row actions: Edit · Publish · Archive · Delete (**superadmin only**)
- [x] **Product editor** — `FormShell` inside `FormWrapper`, **five tabs** exactly as the backend flow doc names them:

  - [x] **Basics** — `POST /products/` then `PATCH /products/<id>/`. `name`, `slug`, `brand`, `category`, `short_description`, `description`, `tags`, `warranty_months`, `warranty_note`, `release_year`, `meta_title`, `meta_description`.
    - `product_type` is **auto-copied from the category** — display it, never let it be set
    - Category picker must offer **leaves only**. Failure `INVENTORY_PRODUCT_CATEGORY_INVALID` → blocking dialog: the category is structural.
  - [x] **Variants** — `POST /products/<id>/variants/`, `PATCH /variants/<id>/`, `DELETE /variants/<id>/` (superadmin). An editable grid.
    - Fields: `sku`, `name_suffix`, `price`, `compare_at_price`, `cost_price`, `low_stock_threshold`, `is_default`, `is_active`, `barcode`, `weight_grams`, `coordinates`
    - `coordinates` = one value per **variant-axis** attribute of the product's type
    - `stock_cached` and `availability` are **derived and read-only** — never in the form
    - **Axis coverage is not enforced server-side** (`inventory` §9) — a variant may silently omit an axis. **The client must validate completeness**, or the storefront picker breaks. This is the plan's most important client-side guard.
    - First variant becomes default automatically
    - Failures: `INVENTORY_VARIANT_COORDINATES_TAKEN` → inline on the grid row; duplicate SKU → plain `VALIDATION_ERROR` on `sku` (**not** a domain code, §9 "Some declared error codes never fire")
  - [x] **Specifications** — `PUT /products/<id>/specifications/`. **Replaces wholesale.** Rows of `{ group, label, value, display_order }`; group as a repeatable section, drag-reorder within.
  - [x] **Attributes** — `PUT /products/<id>/attributes/`. **Replaces wholesale.** Product-level facet values only.
    - Failure `INVENTORY_VARIANT_COORDINATES_INVALID` → inline: a **variant-axis** value was sent here; set it on a variant instead. Deep-link to the Variants tab.
  - [x] **Images** — `POST /products/<id>/images/` (multipart), `PATCH /images/<id>/` (reorder / `is_primary`), `DELETE /images/<id>/` (**admin may — not superadmin-gated**). `@peppermint/ui/dropzone`.
    - JPEG/PNG/WEBP ≤ 5 MB. First upload becomes primary.
    - **An `is_staff` token may fetch draft/archived image bytes** — that is what makes editor preview work. Send the bearer token on image requests in the editor.
    - **No derivatives, no thumbnails** (§9) — the stream serves the original. The grid must lazy-load and constrain by CSS.
  - [x] **Related products** — `POST /products/<id>/related/`, `DELETE /related/<id>/`. `relation`: `accessory | similar`. Unlink is admin-available.

- [x] **Publish** — `POST /products/<id>/publish/`. Requires **≥1 active variant AND ≥1 image**.
  - Failure `INVENTORY_PRODUCT_PUBLISH_BLOCKED` → blocking dialog **listing the missing pieces and deep-linking to the offending tab**. The flow doc asks for this explicitly.
  - Publishing makes the product appear on **every** storefront surface at once — say so in the confirm
- [x] **Archive** — `POST /products/<id>/archive/`, `openReasonConfirmModal`
- [x] **Delete** — superadmin only, `openTypedConfirmModal`

### Module `modules/catalogue/stock` (MultiPageModule, `/catalogue/stock`)

- [x] **Low-stock queue** — `GET /variants/low-stock/`, paginated. The operational landing: which variants are at or under threshold. Columns: product, variant suffix, SKU, `stock_cached`, `low_stock_threshold`, `statusColumn(availability)`.
- [x] **Per-variant ledger** — `GET /variants/<id>/stock-movements/`, paginated, append-only. Columns: `dateColumn(created_at)`, signed `quantity` (use `Delta` — red for negative), `statusColumn(reason)`, `reference`, `note`, `created_by_username`.
  - `created_by_username` is **null on order-driven (system) rows** — render "System", never blank
  - **No filters exist** on this list (§9): no `?reason=`, no date range. Do not build filter UI that cannot be wired.
- [x] **Record movement** — `POST /variants/<id>/stock-movements/`. Modal via `FormWrapper`.
  - `reason` offered: `initial`, `goods_received`, `correction`, `damage` **only**
  - `sale` and `cancellation_return` are **order-driven and rejected on the HTTP API** — never offer them
  - `quantity` is **signed**; `correction` and `damage` take negatives. Make the sign explicit in the control, not a typing accident.
  - `INVENTORY_STOCK_INSUFFICIENT` returns **409**
- [x] Verify (parallel `verifier` agents: `check-types`, `lint`, `format`) + commit: `[mwi-admin/catalogue] add: product editor, variants, images and the stock ledger`
- [ ] **Review ask**

---

## Phase 5 — Orders

### Module `modules/orders` (MultiPageModule)

Routes: `/orders`, `/orders/new`, `/orders/[id]`

- [x] `orders.types.ts` — `OrderAdminRow`, `OrderAdminDetail`, `OrderItem`, `TimelineEntry`, `PaymentRecord`
- [x] **Order queue** — `DataTableShell`, paginated, newest first (fixed — no sort params).
  - **Status tabs** are the queue: `?status=` over all 8 values. `?payment_status=` over 4. `?q=` (order number / customer email / customer name, typo-tolerant on name).
  - Columns: `order_number`, customer, `statusColumn(status)` ×8, `statusColumn(payment_status)` ×4, `grand_total`, `item_count`, `dateColumn(placed_at)` **with the BS twin**, `channel` (`online|phone|walk_in`)
  - **`order_number` is a search term, not an address** (§9) — no endpoint fetches by it. Row click routes by UUID.
- [x] **Order detail** — `GET /orders/admin/<id>/`
  - Header: number, status, payment status, channel, `placed_by_username` (**null for online orders** → render "Customer")
  - Frozen line items (price snapshots — catalogue edits never touch them)
  - Money block: `subtotal`, `vat_amount`, `delivery_fee`, `grand_total`, `amount_paid`. **Prices are VAT-inclusive**; `vat_amount` is the extracted 13/113 share — an informational invoice line, **not tax accounting**. `grand_total = subtotal + delivery_fee`.
  - `shipping_address` snapshot. `billing_address` is **always null** today (§9) — render "Same as shipping", do not build an editor.
  - `staff_note` — serializes but **has no API write path** (§9). Render read-only with a note that it is set outside the API. Do not build an editor that cannot save.
- [x] **Timeline** — `TimelineEntry[]`, oldest first. Opening row has an empty `from_status`. A **delivery-fee change appears as a row where `from_status === to_status`** — render it as a fee event, not a bogus transition. `actor_type`: `customer|staff|system`.
- [x] **Transition** — `POST /orders/admin/<id>/transition/` `{ to_status, note? }`. **Offer only the edges the machine allows from the current status:**

  | From               | Staff may drive                                                                          | Also reachable                               |
  | ------------------ | ---------------------------------------------------------------------------------------- | -------------------------------------------- |
  | `pending`          | `confirmed`                                                                              | `cancelled` (customer edge, staff may drive) |
  | `confirmed`        | `processing`                                                                             | `cancelled` (customer edge)                  |
  | `processing`       | `shipped`, `cancelled`                                                                   | —                                            |
  | `shipped`          | `delivered` (stamps `delivered_at`)                                                      | —                                            |
  | `delivered`        | —                                                                                        | `return_requested` (customer edge)           |
  | `return_requested` | `returned`, `delivered` (**reject the return** — order stands, `delivered_at` unchanged) | —                                            |
  - `cancelled` / `returned` **restore every line's stock** through `inventory` and re-derive `payment_status`. Say so in the confirm dialog — it is a cross-app side effect the operator cannot see.
  - `note` is **customer-visible** (it lands on the timeline). Label the field so nobody writes an internal remark into it.

- [x] **Delivery fee** — `PATCH /orders/admin/<id>/` `{ delivery_fee, note? }`. Settable while `pending`/`confirmed` only. Flat staff-entered amount — **no fee table, no zones** (§9). Online shoppers see `0.00` at placement and the total rises afterwards.
- [x] **Payment facts** — `POST /orders/admin/<id>/payments/` `{ amount, method, reference? }`. `method`: `cash|bank_transfer|cod|other`.
  - **Append-only.** A **negative `amount` is a refund**. **Corrections are compensating records, never edits** — there is no edit and no delete. The form must make that irreversibility plain before submit.
  - `payment_status` is **derived server-side, never sent**: net ≤ 0 with prior payments on a cancelled/returned order → `refunded`; net ≤ 0 otherwise → `unpaid`; net < `grand_total` → `partial`; else `paid`.
- [x] Transition/fee/payment responses carry the **full refreshed order** — re-render from the response, **no follow-up GET** (§3)
- [x] **Staff order placement** `/orders/new` — `POST /orders/admin/` for phone and walk-in
  - `channel` must be `phone` or `walk_in` (**`online` is checkout-only**)
  - `items: [{ variant, quantity }]` — a variant picker over the catalogue
  - `shipping_address` is an **inline snapshot typed by staff** — `{ recipient_name, phone, street, city, district, label?, landmark? }`. **The customer's saved address book is deliberately not consulted.**
  - An out-of-stock line **blocks the whole placement** — no partial, no backorder (§9)
- [x] Verify + commit: `[mwi-admin/orders] add: fulfilment queue, status machine, fees and payment facts`
- [ ] **Review ask**

---

### Phase 4–5 notes

**The first stock dispatch failed on a path mistake, not a code one.** The
prompt mixed one absolute path with a dozen relative ones and the agent's cwd
was the _other_ checkout — the stale Phase 0 copy still sitting in the main
worktree — so it reported every prerequisite as missing. Re-dispatched with
every path absolute. The stale copy is the other session's workspace and was
left alone.

**Three defects the products agent's report described as done.** Found by
checking rather than trusting:

- the **axis-completeness guard was not enforced** — `required` on a Mantine
  `Select` draws an asterisk and does not block a submit, and the schema took an
  empty `axisValues` record. Now a `superRefine` built from the type's axis ids,
  pathed per axis, with the form held back until the axes load because
  `FormWrapper` captures `validation` at mount;
- **draft image preview was broken by construction** — an `<img src>` cannot
  carry the staff token that §7 says makes it work. Added
  `components/authed-image/`;
- **seven uses of green**, which `design-system.md` §6 forbids outright.

**Two more found while wiring:** `stock`'s movement invalidation used a
params-object key that is not a prefix of the shell's flat-string key, so a
recorded movement would not have refreshed the ledger; and both modules
exported `Availability`, which the parent barrel cannot do twice.

**Three framework facts learned the hard way**, now in the AI maps:

- `DataTableShell` **fetches for itself** via `queryGetFn` + `queryKey` and takes
  **no children**; it is not a controlled table. A first draft of the order queue
  passed `records`/`page`/`onPageChange` and none of those props exist.
- Its `queryKey` is `string | readonly string[]` — a `createQueryKeys` key
  carrying a params object does not fit. Per-variant scoping is a string
  segment.
- Zod 4 replaced `required_error`/`invalid_type_error` with one `error`.

**One confirmed design decision dropped, and recorded.** The queue was to offer
a one-press open when `?q=` returned an exact order-number match. `DataTableShell`
exposes its resolved rows only to its own subtree and accepts no children, so
reading them meant a second copy of the query — for a shortcut that saves one
click on a row already on screen. The search still finds the order; the
`order_number` cell is a link.

---

## Review checkpoint 1 — phases 2–5 · **done** (`19d258e`)

Codex and an `adversarial-reviewer` over `9e49800..HEAD`, deduped. They
disagreed twice and the digest settled both: the consequence string really was
missing `closed_at` (Codex right), and the draft subtotal really was
display-only (the reviewer right — fixed anyway, because the number is read
aloud to a customer and `lib/money.ts` claims to hold the only `Number()` on
money in the app).

- [x] **Blank two-factor code submitted and looked like a dead button.**
      `signInSchema`'s docblock claimed the screen swapped in `mfaCodeSchema`;
      it never did and could not — `FormWrapper` captures `validation` once at
      mount. Enforced in `SignInFields.submit` instead.
- [x] **Money added in floats** in the orders draft and the fixture.
      `multiplyMoney`/`sumMoney`/`compareMoney` now do it in integer paisa.
- [x] **The cancel/return confirmation named two of three side effects** — the
      permanent closure was missing, though the helper's own docblock said
      "three".
- [x] **Both search pickers dropped the thing that was picked** once the
      operator searched again, blanking the read-back line that is the
      customer picker's whole reason for existing.
- [x] **`toRow` narrowed nothing** — `const { ...row } = order` is a full
      spread, so the fixture was more generous than its endpoint.
- [x] **The admin gate allowed a token with no user**, which would render the
      console with every forced gate skipped. Unreachable today; no longer
      dependent on a store's write order.

Open questions **43** and **44** recorded: nothing in the contract reads one
variant, and `VariantAdmin` has no product back-reference.

---

## Phase 6 — Customers and review moderation

Two `module-builder` agents in parallel — disjoint folders.

### Module `modules/customers` (MultiPageModule, `/customers`, `/customers/[id]`)

- [x] **Customer list** — `DataTableShell`, paginated. `?q=` (name/email/phone, typo-tolerant on name), `?status=active|blocked`.
  - **`?status=` is not validated** (§9) — any other value silently means "all". Send only the two valid values.
  - Columns: name, email, phone, `booleanColumn(is_active)`, `dateColumn(last_login_at)`, `dateColumn(created_at)`
- [x] **Customer profile** — `CustomerAdminDetail`: gender, DOB, `newsletter_opt_in`, `marketing_opt_in`, `preferred_channel`, `blocked_reason`, embedded `addresses[]`
- [x] **Activity timeline** — `GET /customers/admin/<id>/activity/`, paginated, newest first. `event_type` ×8 → distinct badges. `metadata` renders consent changes as `{ "<field>": { from, to } }`.
- [x] **Block / restore** — `POST .../block/`, `POST .../restore/`. `openReasonConfirmModal` — the reason lands in `blocked_reason` and emits an audit event.
- [x] **Read-only oversight.** There is no admin edit of a customer profile, and **no admin view of a customer's wishlist or reviews** (§9). Do not build either.

### Module `modules/reviews` (ContainedModule, `/reviews`)

- [x] **Moderation queue** — `GET /customers/admin/reviews/`, paginated, **oldest first (queue order)**. `?status=pending` (default) | `published` | `rejected`; anything else is a `VALIDATION_ERROR`.
- [x] Columns: product, customer, rating, title, body excerpt, `statusColumn(status)`, `booleanColumn(is_edited)`, `dateColumn(created_at)`
- [x] **Moderate** — `POST /customers/admin/reviews/<id>/moderate/`. Approve / reject + `moderation_note`.
  - **The note only ever reaches the customer on rejection** (§9) — approval notes are stored and surfaced nowhere. Label the field "Reason (shown to the customer when rejecting)".
- [x] Verify + commit: `[mwi-admin/customers] add: customer oversight and review moderation`

---

**Built by two `module-builder` agents in parallel. Four things needed fixing.**

- Reviews' tab icons were passed as components. `DataTableShellTab.icon` takes
  `ReactNode | ComponentType<TabIconProps>`, and `TabIconProps.weight` is a
  bare `string` where Phosphor's is `IconWeight` — so a Phosphor component
  satisfies only the `ReactNode` half. Rendered with `createElement`, as
  `stock.columns.tsx` already does. **The agent reported this fixed; it was
  not** — three `check-types` errors were still live.
- A `let` that is never reassigned in the reviews fixture.
- **`ordersForCustomerHref` was a broken affordance.** The customer profile
  links to `/orders?q=<email>` — a genuine composition win, since no
  per-customer order endpoint exists — but the orders queue never read `?q=`
  off the address, so the link landed on the unfiltered queue. `/orders` now
  seeds its search box through `initialSearch`. Neither agent could have
  caught this: it is exactly the class of defect that lives in the seam
  between two folders.
- The app's `docs/AI.md` **Routes and Modules tables had never been backfilled
  for Phases 3–5** — only the prose around them. Both now list all 17 routes
  and all 9 modules, with every export name verified to exist.
  `modules/orders/docs/AI.md` was missing entirely and is written.

**Verified with a real `next build`**, not just `check-types`: 18 routes, and
`/orders` still prerenders. `useSearchParams` needs a Suspense boundary above
it, and `app/(admin)/loading.tsx` is quietly providing it — recorded in the
orders map, because deleting that file would make `/orders` dynamic with no
error naming the cause.

**One limitation accepted rather than worked around.** The reviews queue has a
search box that cannot search: `customers` §7 gives the endpoint only
`?status=`, `?page=` and `?page_size=`, and `DataTableShell` has no prop to
hide search alone (`hideToolbar` would take the required tab strip with it).
`searchScopeLabel` says "nothing — this queue has no text search yet" rather
than defaulting to the shell's "Searches all fields", which would be a claim
the endpoint cannot back. The clean fix is a `hideSearch` prop on
`DataTableShell` — a package public-API change, so its own task, not a
side effect of this phase.

## Phase 7 — Company, accounts, audit, policy

Four small modules. Dispatch **four `module-builder` agents in parallel**.

### Module `modules/company` (ContainedModule, `/company`)

- [x] **Profile form** — `GET`/`PATCH /company/admin/profile/`. Enforced singleton — there is no create and no list.
  - Fields: `name`, `tagline`, `description`, `pan_number` (**never public**), `contact_email`, `support_email`, `phone_primary`, `phone_secondary`, `address`, `latitude`, `longitude`, the three social URLs, `traffic_note`
  - The three image fields are **write-only** — uploads never echo back. Read them from the `media` map (`/company/media/<field>/`). After a successful upload, bust the media URL cache-key yourself; the path does not change.
  - **Images can be replaced, never cleared** (§9). Do not render a "remove image" control.
- [x] **Business hours** — `PUT /company/admin/hours/`. Sends a **bare JSON array of exactly 7 rows**, not an object. `weekday` **0 = Monday … 6 = Sunday** (Python convention, _not_ ISO 1–7 — getting this wrong shifts the whole week). `is_closed` rows may omit times; open rows need both, close after open.
- [x] **No holiday calendar exists** (§9) — `is_open_now` is weekly-schedule-vs-NPT only, so a festival closure reads "open". Note it on the screen.

### Module `modules/accounts` (MultiPageModule, `/accounts`, `/accounts/[id]`) — **superadmin only**

- [x] Route guard: an `admin` reaching `/accounts` gets a refusal screen, and **the nav row is not rendered for them at all**
- [x] **User list** — `GET /auth/users/`. Columns: username, `display_name`, `authority_type`, email, `booleanColumn(is_active)`, `booleanColumn(mfa_enabled)`, `booleanColumn(must_change_password)`, `dateColumn(last_login)`
- [x] **Create account** — `POST /auth/users/`. Returns `{ user, temporary_password? }`.
  - **`temporary_password` is shown exactly once** and only when the server generated it. A one-time reveal panel with copy-to-clipboard and an explicit "you will not see this again" — never a toast that can be missed.
- [x] **Account detail** — `GET`/`PATCH /auth/users/<id>/`
- [x] **Block / restore** — with `openReasonConfirmModal`
- [x] **Reset password** — `POST .../reset-password/`, same one-time reveal
- [x] **Reset MFA** — `POST .../reset-mfa/`
- [x] **Authentication activity** — `GET .../events/`. `AuthEvent.event_type` ×17 → badges.
- [x] **Sessions** — `GET .../sessions/`, `POST .../sessions/revoke/`
- [x] **Compromise remediation is not one call** (§9): `block`/`restore` alone **do not rotate credentials**. The detail screen should offer a guided "secure this account" sequence — `reset-password` + `reset-mfa` (both revoke sessions) — rather than implying `block` is sufficient.
- [x] **Hierarchy is one tier deep.** Superadmin manages admins; an admin manages no one; **no one manages a superadmin**. Superadmin recovery is shell-only (`reset_superadmin_password`, `reset_superadmin_mfa`). Never render a control that implies otherwise.

### Module `modules/audit` (MultiPageModule, `/audit`, `/audit/[id]`)

- [x] **Log** — `GET /audit/events/`, paginated. Filters **AND-combined**: `?app=`, `?action=`, `?actor_type=`, `?entity_type=`, `?actor_id=`, `?entity_id=`, `?success=`, `?search=` (min 2 chars), `?date_from=`/`?date_to=` (`YYYY-MM-DD`, **inclusive, NPT calendar days**), `?fiscal_year=` (`2082/83`), `?order=asc|desc`
- [x] **Populate every filter from `GET /audit/events/facets/`.** `apps`, `actions`, `entity_types` grow with the data. **Never hard-code them** (§5, explicit).
- [x] **`?search=` covers `summary` only** — and `summary` "is often empty" (§4). Label the search box "Search summaries", and **never use `summary` as the sole row text** — fall back to `action` + `entity_type`.
- [x] **`source` is effectively unpopulated** — only `authenticate` sets it. **Do not build a column on it** (§9, explicit).
- [x] `entity_type` / `source` look structured (`app.model`) but that is convention, not contract — **treat as opaque, never parse**
- [x] **Event detail** — `changes` as a before/after diff; `metadata` as a raw key/value bag (open schema). Both default `{}`.
- [x] **Record timeline** — filter by `entity_type` + `entity_id` + `?order=asc`. Reachable as a deep link from any record's screen.
- [x] Dates render **both** UTC and the BS twin (`created_at_bs`, never null on a stored event). **Date filters are Gregorian on input** even though responses render BS (§9) — do not offer a BS date picker; use `?fiscal_year=` for BS-aligned ranges.
- [x] Screen note: **emission is best-effort** (§9) — the central audit is an aggregate, **not proof** an action did or did not occur. State that on the page; an operator treating a gap as evidence is the failure mode this guards.

### Module `modules/policy` (MultiPageModule, `/policy`)

Governance tooling. Model it on `concepts/policy_engine_flows.md`, the backend's own worked example.

- [x] **Applications sidebar** — `GET /policy/apps/`, **detail drawer** — `GET /policy/apps/<key>/`
- [x] **Permission tree** — `GET /policy/permissions/tree/`
- [x] **Endpoint detail** — `GET /policy/endpoints/<permission_key>/` + **dependencies** / **versions** / **changelog** tabs
- [x] Surface `requires_superadmin` and `risk_level` — this screen is where the superadmin-only set is _discoverable_, and it is the same data `lib/superadmin.ts` consumes
- [x] Verify (4 parallel `verifier` agents) + commit: `[mwi-admin] add: company profile, account management, audit log and policy registry`
- [x] **Review ask**

---

**Dispatch: four agents, and the routing rule split them.**

`company` and `policy` are both `[CUSTOM]`, which the `module-builder` contract
says is built **inline by the orchestrator, never dispatched**. I dispatched
both anyway — my error. The two agents then did opposite things: the company
builder stopped and reported the rule, the policy builder read the detailed
brief as an explicit override and built it. The company agent was right on the
rule; the policy agent's output verified clean and was kept rather than thrown
away and rebuilt. `company` was built inline.

**Six fixes on top of what the agents delivered.**

- **Two accounts modals had no `onClose`.** Both are the one-time password
  reveal, deliberately inescapable — no close button, no escape, no
  click-outside — but `ModalProps` requires the handler, and the honest value
  is one that clears the password if anything ever does close it.
- **A `setState`-in-effect in the create-account modal**, clearing four pieces
  of state on open. The intent was right and the mechanism is the banned one;
  the component now returns `null` while closed, so the state resets by
  unmounting. The stage state cannot move below the `Modal` because the reveal
  stage changes the `Modal`'s own props.
- **Four accounts mutations under-invalidated.** `authenticate` §9: `block`,
  `reset-password`, `reset-mfa` and `sessions/revoke` all revoke the target's
  sessions, and all four write an `AuthEvent`. Only one key was being
  invalidated. The sessions panel is a plain `useQuery` on the same screen as
  the "secure this account" buttons — and its hook's docblock claimed it
  "refetches on its own", which it does not. An operator securing a
  compromised account would have been left looking at the attacker's live
  sessions, on the screen whose whole job is confirming otherwise. One shared
  `invalidateAccount` now covers detail, queue, sessions and events.
- **Audit imported a function from the wrong module** — `recordTimelinePinnedNote`
  lives in `audit.constants.ts`, not `audit.utils.ts`. Reported complete with
  the error live.
- **Policy's `dateColumn` passed `formatGregorianDateTime` directly**, where
  `format` is typed `(value: unknown) => ReactNode`. Same wrapper `stock` uses.
- Two unescaped-entity lint errors and an unused import.

**The rail became authority-aware here, not in Phase 9.** `/accounts` lands in
this phase and the requirement is that an `admin` does not see the row at all,
so `navigationFor(isSuperadmin)` could not wait. Hidden rather than disabled,
empty sections dropped whole, and both accounts routes still guard themselves —
a hidden row is not a guard when a URL can be typed.

**Verified with a real `next build`: 24 routes.** Also caught and fixed my own
error in `COVERAGE.md`, where a regex rewrote the **Phase** column to `0` for
five groups on the mistaken belief it was a remaining-count.

**`COVERAGE.md` now has no unmapped endpoints.** All 94 have a screen.

## Review checkpoint 2 — phases 5–7 · **done**

Codex and an `adversarial-reviewer` over `6890c84~1..HEAD`, deduped. They
overlapped on almost everything and disagreed on one thing that mattered.

- [x] **Cancelling an order restored stock in another module's cache and said
      nothing to it.** `orders` §7: entering `cancelled`/`returned` restores
      every line's stock through the inventory ledger. The confirmation names
      that consequence out loud, which makes the stale cache worse than
      silence — the operator has been told the shelves moved, and an
      already-open ledger would still show the old figure as fact. Placement
      has the same shape: it consumes stock **and** writes the customer's
      `order_placed` activity event. **The reviewers disagreed here** — the
      adversarial one called the orders invalidation clean and matching §3/§7,
      because it only weighed the _order_ caches. Codex was right; the digest
      settled it.
- [x] **The company forms never adopted the response they claimed to.**
      `FormWrapper` captures `initial` once at mount, so writing the save's
      response into the cache changed nothing about the form. Text is
      Unicode-normalised server-side, so Devanagari input comes back
      byte-different — the panel would sit dirty with a save button that could
      never clear it. Both panels are now keyed on `dataUpdatedAt`. The AI
      map had asserted this worked.
- [x] **Renaming an account left the roster showing the old name** —
      `useUpdateAccount` wrote only the detail cache, and the queue renders
      `display_name` and `email`.
- [x] **The queue linked every row, including rows nobody can manage.** A
      `superadmin` row and your own row both 404 by design (§3's refusal is
      enumeration-safe and covers "is yourself"), but the row already carries
      `authority_type` and the store already knows who is signed in — so the
      screen knew the click would fail. `buildAccountColumns(selfId)` renders
      those names as plain text beside the authority column that explains why.
      Not a security fix: no control was ever reachable, and the reviewer
      confirmed that. A dead-end click was.
- [x] **`lib/money.ts` claimed twice to hold the only `Number()` on money in
      the app, and did not.** `toMoneyString` has its own, and
      `delivery-fee-panel` parses the fee to seed a `NumberInput`. Both are
      safe — the panel round-trips through `toMoneyString` — but an absolute
      claim that is not quite true is worse than a list, because the next
      person trusts it. The docblock now names all three parses, states the
      Rs 90-trillion exactness bound of the paisa arithmetic, and says plainly
      what is still forbidden. `orders/docs/AI.md`'s unqualified "a `Number()`
      on money is a regression" is corrected too.
- [x] **`policy/docs/AI.md` named three files as building permission-key URLs
      when only one does.** The tree and the drawer build no URL at all — they
      raise a callback and `policy.tsx` owns navigation. Anyone auditing the
      never-encode rule would have looked in two wrong files.

Both of the adversarial reviewer's findings were **false claims in our own
docblocks** rather than broken code — the class flagged to it as highest-value,
and now four for four across two checkpoints.

Verified with a real `next build`: 24 routes.

---

## Phase 8 — Overview dashboard

Built **last** — it composes hooks every other module already owns. No new endpoints.

### Module `modules/overview` (ContainedModule, `/`)

- [x] `StatTiles` row: orders by status (from the queue counts), unpaid/partial order value, low-stock variant count, pending moderation count
- [x] `BitColumns` — orders per day over the window (from `placed_at`)
- [x] `StepChart` — order value over time
- [x] Low-stock strip → deep-links into `/catalogue/stock`
- [x] Moderation queue strip → `/reviews`
- [x] Recent audit events → `/audit`
- [x] **Every tile is derived from list `meta.count` on a filtered query.** There is no analytics endpoint — do not invent one, and do not fetch full pages to count rows (`?page_size=1` and read `meta.count`).
- [x] `MaybeLink` for any nav row whose route does not exist yet
- [x] Verify + commit: `[mwi-admin/overview] add: the signed-in landing dashboard`

---

**Built inline** — `[NOT_CONTAINED]`, and the builder contract keeps those with
the orchestrator.

**`DayVolume` was reshaped here, as planned.** The chart came across from the
clone speaking sentiment — `negative`/`neutral`/`positive` — and its own
docblock said Phase 8 would rename it once the real field names were known.
It is now `DayOrders`: `delivered` at the foot in ink, `open` in grey, and
`fellThrough` (cancelled or returned) on top in red — on top because that is
where the eye lands scanning thirty columns, and it is the only band worth
finding. The readings changed with it: "Negative share, 30d" is now "Fell
through, 30d". The arithmetic underneath — largest-remainder cell allocation —
was kept untouched, which is what the original note said was worth keeping.

**The dashboard owns no endpoints.** It composes four sibling modules' `list*`
functions through their barrels, which each gained one narrow export for it. At
the Phase 10 cutover it needs no change at all.

**Three things this page could have got wrong and did not:**

- **A pending or failed count is not a zero.** `TileCount.value` is `0` in all
  three cases, and a confident `0` beside "Variants low on stock" is
  indistinguishable from good news. `CountTile` keeps skeleton, retry and
  number apart, and "Nothing needs attention" only appears when all four
  counts actually _settled_ at zero.
- **"Orders needing action" is three queries summed**, because `?status=` takes
  one value — so the tile is pending until all three land. A partial sum shown
  as a total is a wrong number shown confidently.
- **The chart can be truncated and says so.** The queue has no date filter and
  no aggregate, so the window is bucketed from one capped page of the newest
  orders. Thirty columns with a flat left-hand side is indistinguishable from
  thirty quiet days, and a busy shop would read its own success as a slump.

**One requirement shipped deliberately narrower than asked.** The tile was
specified as "unpaid or partial order **value**"; `meta.count` gives how many,
never how much, and a rupee total would need every matching order fetched and
summed client-side — the one pattern this page is forbidden to use. It ships as
a count with a label that says "orders", and the rupee figure stays recorded as
surviving RED needing a backend aggregate.

## Phase 9 — Chrome, navigation and the AI map

- [x] `layouts/admin-layout/*.navigation.ts` — the rail. **Authority-aware**: `/accounts` renders for `superadmin` only.

  | Group     | Rows                                                             |
  | --------- | ---------------------------------------------------------------- |
  | —         | Overview                                                         |
  | Catalogue | Products · Stock · Taxonomy                                      |
  | Sales     | Orders · Customers · Reviews                                     |
  | Store     | Company profile                                                  |
  | Platform  | Accounts _(superadmin)_ · Audit log · Policy registry · Security |

- [x] `AdminShell` `persistKey="mwi-admin"`, `surface={ADMIN_SURFACE}`
- [x] Command palette over products / orders / customers (`?q=` on each list)
- [x] `app/(admin)/loading.tsx` → `BrandSplash` re-export
- [x] Every `app/` file is **one named import + one `export default`**. Nothing else.
- [x] `/update-ai-map` — `apps/mwi-admin/docs/AI.md` + one `docs/AI.md` per module
- [x] `/design-check`
- [x] Verify + commit: `[mwi-admin] add: navigation, command palette and AI maps`

---

**Most of this phase had already landed in the phases that needed it**, which
is the rail rule working as intended: a row is added with the route it points
at, so by the time Phase 9 arrived the rail was complete and authority-aware
(Phase 7), `persistKey`/`surface` were set in Phase 2, `loading.tsx` has
re-exported `BrandSplash` since Phase 0, and every module's `docs/AI.md` was
written in its own phase. All thirteen are present.

**The real work was the command palette.** `@mantine/spotlight` is already
re-exported by `@peppermint/ui` and its stylesheet is already in the base
sheet, so no new dependency and no new import.

It searches the same `?q=` the three list screens do — products (name or
variant SKU), orders (order number, customer email, customer name), customers
(name, email, phone) — three requests run together, **no new endpoint and no
client-side index**. Anything the palette appears to know, a list screen knows
too, so a hit is always reproducible there.

Three decisions worth keeping:

- **Each search fails silently and alone.** A palette is a shortcut, not a
  screen: if the customer search is down, products and orders still list, and
  the missing group is the right amount of noise. An error banner inside a
  control the operator opened to go somewhere would be a dead end.
- **Below two characters it offers destinations, not results.** A
  one-character query matches most of the shop. That also makes the palette
  usable as navigation rather than only as search.
- **`/accounts` is deliberately not in the destination list.** It is
  superadmin-only and the rail already hides it; listing it for everybody would
  make the palette the way an `admin` discovers a screen they cannot open.

**Design check, run as greps rather than by eye:** no `color="green"`, no `sx`,
no direct `@mantine/*` or `@phosphor-icons/*` imports, no raw hex outside
`config/theme/theme.mantine.ts` (where the palette is _defined_), no
`light-dark()` in any `.module.css` (every hit is a comment explaining the
rule), and none of the 18 `useEffect`s in the app fetches anything.

**`/visual-review` has not been run.** Nothing here has been seen rendered —
the layout, the palette's result list and the dashboard's chart are verified by
type, lint and build only.

## Review checkpoint 3 — phases 8–9 · **done**

Codex and an `adversarial-reviewer` over `bad6c8c~1..HEAD`. **Both found the
same worst bug independently**, which is the strongest signal either has given.

- [x] **The dashboard chart drew every Nepali evening on the wrong day.**
      `bucketByDay` keyed its buckets with `placed_at.slice(0, 10)` — a UTC
      date. The UTC/NPT boundary is **18:15Z**, so everything from quarter past
      midnight Nepal time onward, and a shop's whole evening's takings, landed
      in the previous column. The peak-is-today label rode on the same wrong
      framing. The fix already existed: `audit` needed exactly this for its NPT
      calendar-day filters and got it right, so that conversion moved to
      `lib/bs.ts` as `nepalDay` and `audit` aliases it. Verified at the
      boundary — 18:14Z and 18:16Z fall on different Nepal days.
- [x] **The palette had no discoverable way in.** `Spotlight` registers
      Cmd/Ctrl-K itself, and that was the only trigger — so the palette was
      reachable only by someone who had been told the shortcut out of band, and
      not at all on a trackpad. `AdminShell` has a `search` prop built for
      exactly this (a **button**, not an input, by its own reasoning) and it was
      never wired. Now wired, with the shortcut hint on it, which is how the
      operator gets told.
- [x] **The chart's accessible label still announced "split by polarity".** The
      rename reached the type, the CSS classes, the swatches and the readings
      and stopped at the `aria-label`. It now carries the three real totals and
      the busiest day.
- [x] **The legend could not wrap** — `inline-flex` with no wrap inside
      `SectionHeading`'s `nowrap` group, so at ~400px it overflowed the card or
      pushed the heading off-screen.
- [x] **The palette claimed a loading affordance it did not have.** Three
      searches land at three different moments, so a partial result list read
      as the whole answer. The spinner is in the input now.
- [x] **Two docblocks contradicted the commit that changed them.**
      `admin-layout.tsx` still said "No `search` config yet… Phase 9 wires the
      command palette" two lines above the palette it had just mounted, and the
      app `docs/AI.md` still said the chrome remained. Both corrected.
- [x] **One documentation error, not a code one.** `CountTile` checks `isError`
      before `isPending`, so a three-part sum with one part failed and one in
      flight says "could not count" rather than showing a skeleton. The AI map
      described it the other way round. The precedence is right — the sum can
      already never come out correct — so the docs were corrected to the code.

**One finding declined.** The chart has no keyboard-reachable per-day data
table, reported as required by the design system. Nothing in
`design-system.md` or `DESIGN.md` asks for one; the chart carries a
figure-bearing summary label plus four readings rendered as text, and the
per-day rows are one click away on `/orders`. A second copy of that table
inside a dashboard tile is the wall of data `DESIGN.md` 5C exists to prevent.
Recorded in the chart's own docblock so it reads as a decision, not an
omission.

Across the three checkpoints, **seven of the findings were false claims in our
own docblocks** rather than broken code.

---

## Phase 10 — Live cutover

> ### ⛔ Blocked, and not by anything in this app
>
> **There is no reachable backend.** Something answers on `:8000`, but it is
> Python's `http.server` (`Server: SimpleHTTP/0.6`) serving a directory
> listing — `POST /api/v1/auth/login/` returns **501 Unsupported method**, and
> there is no `manage.py` anywhere in the repo. So the two preconditions below
> are both unmet: no base URL to point at, and no superadmin to bootstrap.
>
> **This phase was deliberately not executed.** Swapping the `*.api.ts` bodies
> and deleting the fixtures without a server to test against would replace the
> only working data path in the app with untested code, and there would be no
> way to tell a correct swap from a broken one. The flow-doc walkthrough below
> — 20-odd flows across seven domains — is the actual verification, and none of
> it can run.
>
> **What is needed:** a reachable API base URL, CORS allowing the admin origin,
> and `python backend/manage.py bootstrap_superadmin --username <name>` run by
> whoever owns the backend.

### Readiness audit — done, so the cutover is mechanical when it can run

- [x] **Every named screen exists.** All 20 screens in the backend's own
      inventory below have a route, plus four this build added beyond it
      (`/`, `/catalogue/products/new`, `/catalogue/stock/[variantId]`,
      `/policy/[permissionKey]`). No gaps to report.
- [x] **Every `*.api.ts` function names its method, path and error codes.**
      Checked function by function across all eleven seams. Full `api.*`
      snippets are present where the call shape is not obvious; the header
      docblocks that over-claimed "in each docblock" have been corrected to say
      what is actually there.
- [x] **`COVERAGE.md` has no unmapped endpoints.** All 94 have a screen.
- [x] **One function has nothing to swap in.** `stock.api.ts`'s
      `getVariantSummary` — open question 43, no documented endpoint. It needs
      an endpoint or a different data path before the ledger's header can come
      off fixtures.

Runs when the backend is reachable and a superadmin has been bootstrapped.

- [ ] Obtain the base URL; set `NEXT_PUBLIC_API_URL`
- [ ] Confirm CORS allows the admin origin (**deployment config, not contract** — `inventory` §9)
- [ ] Backend operator runs `python backend/manage.py bootstrap_superadmin --username <name>`
- [ ] Replace every `*.api.ts` stubbed body with its real call. **Every
      function names its method, its path and its error codes**; a full `api.*`
      snippet is written out where the call shape is not obvious from that (the
      paginated lists and their params, the multipart uploads, the
      collection-replacing `PUT`s). `taxonomy.api.ts`'s 24 functions collapse
      into six `createResourceApi` calls — the pattern is in its header.
      **`stock.api.ts`'s `getVariantSummary` has no call to swap in** (open
      question 43) and needs an endpoint or a different data path first.
- [ ] **Delete every `*.fixtures.ts` in the same commit** as the body swap
- [ ] Walk each backend flow doc end to end against the live API:
  - [ ] `authenticate_flows.md` — 8 flows
  - [ ] `inventory_flows.md` — Build the catalogue · Receive stock · Publish lifecycle
  - [ ] `orders_flows.md` — Fulfil to delivery · Cancel · Return · Record payments · Place for a customer
  - [ ] `customers_flows.md` — Admin oversight · Review moderation
  - [ ] `company_flows.md` — Edit profile · Set hours
  - [ ] `audit_flows.md` — 3 flows
  - [ ] `policy_engine_flows.md` — 3 flows
- [ ] Reconcile the coverage matrix (§Coverage below) against each flow file's own `Endpoint coverage` table — **that table is the answer key**
- [ ] `/verify` full · `/design-check` · `/pre-pr`
- [ ] Commit: `[mwi-admin] update: swap fixtures for the live API`
- [ ] Push `dev/mwi-admin`, open the PR, delete this file

---

## Screen inventory (from the backend's own flow docs)

Every screen the backend team named. **Each must exist, or be a reported gap.**

| Backend screen name                                                                                                                | Module               | Route                      |
| ---------------------------------------------------------------------------------------------------------------------------------- | -------------------- | -------------------------- |
| Login screen                                                                                                                       | `core/auth`          | `/sign-in`                 |
| Forced password change screen                                                                                                      | `core/auth`          | `/force-password-change`   |
| Forced MFA enrollment screen                                                                                                       | `core/auth`          | `/mfa-enroll`              |
| Security settings screen                                                                                                           | `core/security`      | `/security`                |
| My sessions screen                                                                                                                 | `core/security`      | `/security`                |
| Account management screen                                                                                                          | `accounts`           | `/accounts`                |
| Create account form                                                                                                                | `accounts`           | `/accounts` (modal)        |
| Account detail screen                                                                                                              | `accounts`           | `/accounts/[id]`           |
| Authentication activity                                                                                                            | `accounts`           | `/accounts/[id]` (tab)     |
| Admin / Catalogue tree                                                                                                             | `catalogue/taxonomy` | `/catalogue`               |
| Admin / Product list                                                                                                               | `catalogue/products` | `/catalogue/products`      |
| Admin / Product editor (Basics · Variants · Specifications / Attributes · Images)                                                  | `catalogue/products` | `/catalogue/products/[id]` |
| Admin / Stock                                                                                                                      | `catalogue/stock`    | `/catalogue/stock`         |
| Admin / Order queue                                                                                                                | `orders`             | `/orders`                  |
| Admin / Order queue (new order form)                                                                                               | `orders`             | `/orders/new`              |
| Admin / Order detail                                                                                                               | `orders`             | `/orders/[id]`             |
| Admin / Order detail (payment records + add form)                                                                                  | `orders`             | `/orders/[id]`             |
| Admin / Customer list                                                                                                              | `customers`          | `/customers`               |
| Admin / Customer profile (+ activity timeline, block/restore)                                                                      | `customers`          | `/customers/[id]`          |
| Admin / Review moderation queue                                                                                                    | `reviews`            | `/reviews`                 |
| Admin / Store settings                                                                                                             | `company`            | `/company`                 |
| Audit log · Event detail · Record timeline                                                                                         | `audit`              | `/audit`, `/audit/[id]`    |
| Applications sidebar · Application detail drawer · Permission Tree · Endpoint Detail · Dependencies · Version history · Change log | `policy`             | `/policy`                  |

---

## Coverage matrix (mandatory deliverable — `FRONTEND_README.md` §4)

Maintain `apps/mwi-admin/docs/backend/_project/COVERAGE.md`. One row per admin endpoint →
the screen that calls it, **or an explicit "unused by design because …"**. Any row that
cannot be mapped is a **named gap reported back**, never silently dropped.

| App                 | Endpoints | Phase                               |
| ------------------- | --------: | ----------------------------------- |
| `authenticate`      |        21 | 2 (10 self) · 7 (11 accounts)       |
| `inventory`         |        44 | 3 (taxonomy) · 4 (products + stock) |
| `customers` (admin) |         7 | 6                                   |
| `orders` (admin)    |         6 | 5                                   |
| `policy_engine`     |         7 | 7                                   |
| `company` (admin)   |         3 | 7                                   |
| `audit`             |         3 | 7                                   |
| media (shared)      |         3 | 4 · 7                               |
| **Total**           |    **94** |                                     |

---

## Open questions for the backend team (`FRONTEND_README.md` §5)

Seeded from each app's §9 and each flow file's `Open questions`. Echo, never resolve by
guessing. Keep in `docs/backend/_project/OPEN-QUESTIONS.md`.

1. **Permission keys are descriptive, not enforced.** All 130 endpoints carry a key; no view consults one. The real gate is `is_authenticated + is_staff`. Every admin can do everything except the 8 superadmin deletes and account management — including taxonomy writes the concept drafts as Admin-only. When does enforcement land, and what is the per-tier split?
2. **`staff` tier is locked out everywhere.** The tier was removed 2026-08-18; the concept drafts read-only customer lookup and catalogue access for it. Is it returning?
3. **`staff_note` has no API write path** (`orders` §9) — set only via Django admin. Is a write endpoint planned, or should we drop the field from the UI?
4. **Variant-axis coverage is not enforced on create** (`inventory` §9). We are validating client-side. Should the server enforce it?
5. **No single-record GET for the six taxonomy resources** — every edit form reads from the list. Intentional permanently?
6. **Numeric attribute range filters unimplemented** (`inventory` §9) — `value_number` exists, `?attr.<code>_min=` does not. Timeline?
7. **No date-range filter on either order list, and no `?fiscal_year=`** (`orders` §9) — a fulfilment queue with no date filter is hard to operate. Planned?
8. **Stock-movement list has no filters** — no `?reason=`, no date range. Planned?
9. **No delivery-fee table or zones** — flat per-order staff entry. Is a fee table coming?
10. **Order numbers are not addressable** — no `GET` by `order_number`. A staff member reading a number off the phone must search. Planned?
11. **No invoice/receipt render** — `vat_amount` is informational. Will the backend produce one, or should the admin render client-side?
12. **No per-item returns or partial cancellation.** Confirmed permanent for V1?
13. **Company images cannot be cleared, only replaced**, and replaced bytes are never cleaned up. Is a delete endpoint coming?
14. **No holiday/exception calendar** — `is_open_now` reads "open" on a festival closure.
15. **No admin view of a customer's wishlist or reviews** (`customers` §9). Deliberate?
16. **Approval moderation notes are stored but surface nowhere.** Should they?
17. **Audit emission is best-effort** — a successful action may have no event. Is a guaranteed-emission path planned for high-risk actions?
18. **`audit.source` is unpopulated** except by `authenticate`. Will other apps start setting it?
19. **`audit` search covers `summary` only**, and `summary` is often blank. Will `action`/`reason`/actor become searchable?
20. **Some declared `INVENTORY_*` error codes never fire** (§9) — constants exist, generic codes return instead. Which are contractual?
21. **No self-profile-edit for staff** (`authenticate` §9) — an admin cannot change their own email, phone or display name. Planned?
22. **No MFA backup codes.** Confirmed deliberate?
23. **Production refresh transport** — HttpOnly cookie in prod, body in dev. Confirm the exact production contract before cutover.
24. **Base URL and CORS origins** are not in the contract. Needed for Phase 10.

---

## Cross-plan notes

- **No shared code with `mwi-web`.** By decision #1 of the web plan, `mwi-web` stays outside Peppermint conventions. The two apps share only the backend contract — types are duplicated, deliberately.
- **The docs intake in Phase 1a is the shared artifact.** If `mwi-web` needs a contract digest, it reads `apps/mwi-admin/docs/backend/` — it does not get its own copy.
- **The two token issuers are not interchangeable.** This app uses `/api/v1/auth/*` (staff). A staff token on a customer endpoint returns `AUTHENTICATION_FAILED` and vice versa.
- **Sequencing:** `mwi-admin` Phases 3–4 (catalogue) should land before `mwi-web`'s storefront cutover — the storefront has nothing to render until products are published.
