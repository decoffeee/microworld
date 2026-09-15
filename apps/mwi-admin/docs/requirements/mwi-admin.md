# Microworld Admin (`mwi-admin`) — Tuned Requirements

> Format: mint-module-builder v1
> Generated: 2026-09-14
> Module types confirmed 2026-09-14. Design confirmed by `/design-decisions`;
> forms by `/form-builder`.

## Project Overview

The staff console for **Microworld**, a single-vendor tech store in Nepal, over a
Django/DRF backend that is fully built and fully documented — **130 registered
endpoints, of which 94 belong to this app** (91 in an admin category plus 3
shared media routes). One login per person who works at the store, two authority
tiers, and every surface the shop is run from: catalogue and taxonomy, stock,
the order queue, customers, review moderation, the company profile, staff
accounts, the audit log and the policy registry.

Cloned wholesale from `apps/mojito-app` — structure **and** look — per locked
decision 1 of `.todo/implementation-admin.md`. There is no design phase; the
bit/dot-matrix language comes across intact and `mojito-app` is never modified.

**Every module is fixtures-first.** Each ships `<name>.api.ts` with real
signatures and stubbed bodies plus `<name>.fixtures.ts`; **Phase 10 is the single
cutover** and deletes every fixture file in the same commit as the body swap.

### The authorities this document defers to

| Owns                                                    | Where                                                        |
| ------------------------------------------------------- | ------------------------------------------------------------ |
| DTO shapes, endpoints, enums, error codes               | `docs/api-contracts/<domain>.md` — **never re-derived here** |
| Global envelope, pagination, auth, money, BS            | `docs/api-contracts/_conventions.md`                         |
| Pages, columns, icons, states, palette                  | `docs/design/decisions.md`                                   |
| Control choice, field order in a section, validation UX | `docs/design/forms.md`                                       |
| Phase order, commits, the review gate                   | `.todo/implementation-admin.md`                              |
| Unanswered backend questions (42)                       | `docs/backend/_project/OPEN-QUESTIONS.md`                    |
| Endpoint → screen traceability (94 rows)                | `docs/backend/_project/COVERAGE.md`                          |

---

## Module Breakdown

> The primary build map. **Depends on** and **Parallel-safe** drive dispatch:
> independent modules get one `module-builder` agent each, concurrently;
> dependent ones build in a later wave (`.claude/PARALLEL.md`).

| #   | Module               | Type              | Route                                                 | Template / Approach                                                               | Depends on      | Parallel-safe?          | Phase |
| --- | -------------------- | ----------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------- | --------------- | ----------------------- | ----- |
| 1   | `core/auth`          | `[CUSTOM]`        | `/sign-in` · `/force-password-change` · `/mfa-enroll` | Bespoke — `AuthShell` + `FormWrapper`, no admin shell                             | —               | no (wave 1, **inline**) | 2     |
| 2   | `core/security`      | `[CUSTOM]`        | `/security`                                           | Bespoke — `FormWrapper` × 3 + a 3-row `Table`                                     | #1              | no (wave 1, inline)     | 2     |
| 3   | `catalogue/taxonomy` | `[CUSTOM]`        | `/catalogue`                                          | `Tabs` host; `ModalTableShell` in 2 of 4 tabs, tree + master-detail in the others | #1              | yes                     | 3     |
| 4   | `catalogue/products` | `[MULTI_PAGE]`    | `/catalogue/products` · `/new` · `/[id]`              | `DataTableShell` + `FormShell` (`/new`) + a 6-tab workbench                       | #3              | yes _(with #5)_         | 4     |
| 5   | `catalogue/stock`    | `[MULTI_PAGE]`    | `/catalogue/stock` · `/[variantId]`                   | `DataTableShell` × 2 + a movement modal                                           | #3              | yes _(with #4)_         | 4     |
| 6   | `orders`             | `[MULTI_PAGE]`    | `/orders` · `/new` · `/[id]`                          | `DataTableShell` + `FormShell` (`/new`) + a 2-column detail                       | #4              | no (wave 3)             | 5     |
| 7   | `customers`          | `[MULTI_PAGE]`    | `/customers` · `/[id]`                                | `DataTableShell` + a detail with an activity timeline                             | —               | yes _(with #8)_         | 6     |
| 8   | `reviews`            | `[CONTAINED]`     | `/reviews`                                            | `DataTableShell` + a **verdict** modal — not CRUD                                 | —               | yes _(with #7)_         | 6     |
| 9   | `company`            | `[CUSTOM]`        | `/company`                                            | Bespoke — `Tabs`, `FormWrapper` × 2, an enforced singleton                        | —               | yes                     | 7     |
| 10  | `accounts`           | `[MULTI_PAGE]`    | `/accounts` · `/[id]`                                 | `DataTableShell` + a detail with 3 tabs — **superadmin only**                     | #1              | yes                     | 7     |
| 11  | `audit`              | `[MULTI_PAGE]`    | `/audit` · `/[id]`                                    | `DataTableShell` + a read-only detail                                             | —               | yes                     | 7     |
| 12  | `policy`             | `[CUSTOM]`        | `/policy` · `/[permissionKey]`                        | Bespoke — read-only master-detail + a permission tree                             | —               | yes                     | 7     |
| 13  | `overview`           | `[NOT_CONTAINED]` | `/`                                                   | Plain page — stat tiles, `BitColumns`, exception strips                           | #4 #5 #6 #8 #11 | no (wave 5)             | 8     |

**Type key**

- `[CONTAINED]` — `ModalTableShell`, single route, modal CRUD
- `[MULTI_PAGE]` — `DataTableShell` + `FormWrapper` + `FormShell`, 2–4 routes
- `[NOT_CONTAINED]` — reporting page, no admin shell
- `[CUSTOM]` — no template fits; bespoke composition

### Why five modules are `[CUSTOM]` — confirmed

Each has **no list with modal CRUD** and **no `DataTableShell` list route**, so
neither shell applies. The tag tells the builder to compose from `FormWrapper`,
`FormSection`, `Table` and `Tabs` rather than reach for a shell that does not
fit.

| Module               | Why no template                                                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `core/auth`          | Pre-auth. `AuthShell`, not `AdminShell`; no entity, no list. Its routes are gates, and two of the three exist only to be _escaped from_.                                             |
| `core/security`      | A Settings page (`DESIGN.md` 5D) of four dissimilar sections — a read-only card, two forms, an MFA flow, and a 3-row device table whose only action is revoke.                       |
| `catalogue/taxonomy` | Four tabs, two of which are not tables: a **depth-3 tree** with drag-to-reorder, and a **master-detail** attribute panel. The other two use `ModalTableShell` _inside_ the tab host. |
| `company`            | An **enforced singleton** — no list, no create, and two independent forms (profile `PATCH`, hours `PUT`) behind tabs.                                                                |
| `policy`             | Read-only, addressed by `permission_key`, and its primary surface is a grouped **permission tree**, not a table.                                                                     |

`reviews` is `[CONTAINED]` as the closest honest fit — one route, a list, a modal
— with the caveat recorded in its module detail: **the modal is a verdict, not
CRUD.**

---

## Reuse Map

From an actual scan of `apps/mwi-admin` at commit `0275638`. Exact paths.

### Must reuse

| Asset                                                                                                       | Path                                      | Used for                                                                         |
| ----------------------------------------------------------------------------------------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------- |
| The app's Axios instance                                                                                    | `@/lib/api` (`api`, `getApiErrorMessage`) | **every** request. Never `@peppermint/api-client`, never inline Axios            |
| `ApiErrorDetails` · `fieldMessages` · `fieldValue` · `BsDate`                                               | `@/lib/types`                             | narrowing `error.details` per code                                               |
| `formatMoney` · `formatAmount` · `formatSignedAmount` · `isRefund` · `toMoneyString`                        | `@/lib/money`                             | every NPR amount. The **only** sanctioned parse of a money string                |
| `formatBs` · `formatBsWithGregorian` · `formatGregorian` · `formatGregorianDateTime` · `NEPAL_TIME_ZONE`    | `@/lib/bs`                                | every BS twin, and every Gregorian date (rendered in NPT, not the viewer's zone) |
| `listParams` · `resolvePageSize` · `pageCount` · `isPageOutOfRange` · `DEFAULT_PAGE_SIZE` · `MAX_PAGE_SIZE` | `@/lib/pagination`                        | **every** paginated list — `page_size` only reaches the wire through this        |
| `requiresSuperadmin` · `useCanUse` · `useIsSuperadmin`                                                      | `@/lib/superadmin`                        | every superadmin-gated control and the `/accounts` route guard                   |
| `SUPERADMIN_PERMISSION_KEYS`                                                                                | `@/config/superadmin.generated`           | read only via `@/lib/superadmin`. **Generated** — never edited                   |
| `cellsFor` and the lattice geometry                                                                         | `@/lib/bit`                               | any chart                                                                        |
| `formatCount` and number formatting                                                                         | `@/lib/format`                            | counts, never money                                                              |
| `ADMIN_SURFACE` · `DOT_GRID_SURFACE` · `DEFAULT_COLOR_SCHEME`                                               | `@/config/theme`                          | grounds                                                                          |
| `useAuthStore` · `authTokens`                                                                               | `@/stores/authStore`                      | the session. **In memory, no `persist`**                                         |
| `useSessionUser` · `useSignIn` · `useSignOut` · `authKeys` · `SessionUser` · `AuthorityType`                | `@/modules/core/auth`                     | the session, from any module                                                     |
| `Figure` · `Mono` · `Eyebrow` · `Heading` · `Caption`                                                       | `@/components` (`bit-type`)               | **all** type voices — they are components, never classes                         |
| `SectionHeading`                                                                                            | `@/components`                            | every region's opening line                                                      |
| `StatTile` / `StatTiles`                                                                                    | `@/components`                            | the overview's figures                                                           |
| `Pill`                                                                                                      | `@/components`                            | a mono uppercase capsule. `<span>` when it says, `<button>` when it does         |
| `Delta`                                                                                                     | `@/components`                            | the **signed `quantity`** on a stock ledger row                                  |
| `MaybeLink`                                                                                                 | `@/components`                            | any nav row whose route is not built yet                                         |
| `BitColumns` · `BitSpark` · `BitSplit` · `StepChart` · `DottedBaseline`                                     | `@/components`                            | charts. **No chart library**                                                     |
| `BrandSplash`                                                                                               | `@/components`                            | the auth gate's waiting frame and `loading.tsx`                                  |
| `ColorSchemeToggle`                                                                                         | `@/components`                            | the auth door's header band only                                                 |
| `MicroworldMark`                                                                                            | `@/components`                            | the door lockup and the navbar brand                                             |
| `ADMIN_NAVIGATION` · `useAdminBreadcrumbs`                                                                  | `@/layouts/admin-layout`                  | the rail and the trail                                                           |

### From the packages — reach for these before hand-rolling

`createResourceApi` · `createQueryKeys` · `useAppMutation` · `StatusBadge` ·
`statusColumn` · `statusOptions` · `dateColumn` _(with `bsAccessor`)_ ·
`booleanColumn` · `RowActionsMenu` · `rowActionsColumn` ·
`openReasonConfirmModal` · `FormWrapper` · `FormShell` · `FormSection` ·
`useFormInstance` · `useFormControls` · `ModuleErrorBoundary` · `AdminShell` ·
`DataTableShell` · `ModalTableShell` · `AuthShell` — all from
`@peppermint/admin`. Controls from `@peppermint/ui`; `Dropzone` from
`@peppermint/ui/dropzone`; icons from `@peppermint/ui/icons`.

### Must not rebuild

- **A resource API, query keys, or a mutation-with-notification.**
  `createResourceApi` / `createQueryKeys` / `useAppMutation` own all three.
- **A status, date or boolean cell.** `dateColumn`'s `bsAccessor` already renders
  BS on top — never a second column for it.
- **A row-action menu or a reason-confirm modal.**
- **A form engine.** No `useForm`, no parallel `useState` state.
- **Money, BS, pagination or superadmin helpers** — `lib/` owns them. A second
  `page_size` code path is how the clamp bug comes back.
- **A second auth gate.** `layouts/admin-layout` owns it.
- **A chart library.** The charts are squares.
- **`components/bit-*`, `lib/bit.ts`, `lib/format.ts`, `config/theme/*`** — all
  inherited and correct. Note `BitColumns`' `DayVolume` is an **inherited shape
  reshaped in Phase 8**, and `BitSplit` has **no call site** and is marked for
  deletion if Phase 8 ships without it.
- **`@/modules/core/_shared`** — deleted in Phase 0. Do not recreate it; a
  component's types live beside the component.

### Build sequence — five waves

| Wave | Modules                                                                    | Dispatch                                                                           |
| ---- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| 1    | `core/auth` → `core/security`                                              | **inline, sequentially.** Nothing else can be reached until the forced gates clear |
| 2    | `catalogue/taxonomy`                                                       | inline — one unit, and everything in the catalogue depends on it                   |
| 3    | `catalogue/products` ‖ `catalogue/stock`                                   | **2 agents**, disjoint folders                                                     |
| 4    | `customers` ‖ `reviews` — then `company` ‖ `accounts` ‖ `audit` ‖ `policy` | **2 agents**, then **4 agents**                                                    |
| 5    | `overview`                                                                 | inline — it composes hooks every other module owns                                 |

`orders` (#6) builds **after** `catalogue/products`: its variant picker reads
`GET /products/?q=` then `GET /products/<id>/`, and its line items reference
inventory variants. It is a wave of its own between 3 and 4.

**One unit is never a spawned agent** (`.claude/PARALLEL.md`). The orchestrator
owns barrels, `app/` routes, `ADMIN_NAVIGATION`, the parent `docs/AI.md`,
`COVERAGE.md`, the `.todo` file, every fix and every git operation.

---

## Cross-cutting requirements — apply to every module

These are not per-module details; getting any of them wrong is wrong everywhere.

### The palette has two jobs, not three

`decisions.md` §1. **The stance pair (orange ↔ blue) has no job in this admin** —
it encodes a media-analysis polarity that does not exist here. Its tokens stay
in `bit.css`, referenced by nothing, and are **not** repurposed as status
colours.

Every `StatusToneMap` in this app draws from **three** tones:

| Tone    | `color` | Means                                     |
| ------- | ------- | ----------------------------------------- |
| urgent  | `red`   | bad news or money is wrong                |
| live    | `ink`   | on the hook — a human owes this something |
| settled | `gray`  | done, or waiting on somebody else         |

Shade-level choice within `ink` is the builder's call **within the tokens**;
adding a fourth hue is not. **No green anywhere** (`design-system.md` §6).

### Pagination

- Every paginated list goes through **`listParams()`** — `page_size` reaches the
  wire only through `filters`, because `createResourceApi` sends `pageSize`
  verbatim and this backend ignores it.
- **Read `meta.page_size`**, never the requested value.
- **An out-of-range `?page=` is a 404** (`inventory` §9, DRF). `isPageOutOfRange`
  discriminates it; the table falls back to page 1. **A 404 on page 1 is still an
  error.**
- **Unpaginated:** all six taxonomy lists, both session lists, the policy tree,
  dependencies, versions, and company hours.

### Error handling

`configureAppMutations` in `lib/api.ts` is the **fallback only**. An app may
replace a global code (`core` §3), so **every domain resolves its own codes**
from its digest's _Error codes_ table. Inline field errors, blocking dialogs and
deep links are passed at the call site — never left to the global handler.

### Authority

- `useCanUse(permissionKey)` gates the **eight** superadmin-only deletes.
- `useIsSuperadmin()` gates `/accounts` and its rail row.
- **Hidden, never disabled, never 403'd.** `inventory` §3 and `authenticate` §7
  both ask for exactly this.
- **No `hasAtLeast(tier)` exists and none is added.** `superadmin` is not a
  superset of `admin` (`core` §10).

### Every module

- Wrapped in **`ModuleErrorBoundary`** with `resetKeys`.
- Its own `docs/AI.md`, written in the same phase (`/update-ai-map`).
- Its `COVERAGE.md` rows filled in the same commit.
- Server Component by default; `"use client"` only for hooks, handlers or
  browser APIs. **Never** in an `app/` file.
- `app/` files are **one named import + one `export default`**.

### Flow synthesis — the YELLOW wins

Six gaps in the backend have a composition that ships now. Each is a flow the
naive reading would have called impossible.

| #   | Gap                                                  | YELLOW composition                                                                                                                                                                           |
| --- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **No `GET` by `order_number`** (Q6)                  | `?q=<number>` on the queue returns exactly one row. The queue **auto-opens a single exact match**, so pasting a number behaves like addressing one.                                          |
| 2   | **No admin view of a customer's orders**             | The order queue's `?q=` covers **customer email**. `/customers/[id]` deep-links to `/orders?q=<email>` — the customer's order history, from two endpoints that do not know about each other. |
| 3   | **No `requires_superadmin` in the policy API** (Q37) | Join the committed `registry_export.json` through `lib/superadmin.ts`. The policy screen becomes the place the superadmin-only set is _discoverable_.                                        |
| 4   | **No per-record history endpoint**                   | `/audit/events/?entity_type=&entity_id=&order=asc` **is** a record timeline. Every record screen carries that deep link.                                                                     |
| 5   | **Publish blockers are only reported on failure**    | `variants` and `images` are already on `ProductAdminDetail`. The readiness strip computes the blockers **client-side, before** the button is pressed.                                        |
| 6   | **Stock is unreachable from the product editor**     | The Variants tab links each row to `/catalogue/stock/<variantId>` — its ledger, already built for Phase 4.                                                                                   |

### Surviving RED — recorded, never blocking

| Gap                                                     | Without it                                                                             | Fallback that ships                                                                                                       |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **No date range on either order list** (Q5)             | A shop cannot ask "what did we ship last week?" The single most-felt gap in daily use. | Status tabs + newest-first + `?q=`. **Leverage: high, cost: low** — one query param. Worth asking for.                    |
| **No filters on the stock ledger** (Q15)                | A long-lived SKU's ledger cannot be read by reason or date.                            | Paginate. The common task is _appending_ a movement, not auditing one. **Do not build filter UI that cannot be wired.**   |
| **`?search=` covers only `summary`, often blank** (Q27) | Free-text audit search misses most events.                                             | The facet filters do the real work; the box is labelled **"Search summaries"** so the limit is visible.                   |
| **No revoked-session view** (Q36)                       | A person cannot see _why_ a device was signed out.                                     | Present both lists as **"your active devices"**. No status column, no reason column — each would hold one constant value. |
| **No invoice render** (Q7)                              | No printable receipt.                                                                  | The money block is print-clean; the browser prints it. A client-side invoice is a Phase-11 ask, not a gap to paper over.  |
| **`staff_note` has no write path** (Q4)                 | No internal note on an order.                                                          | Render read-only, saying it is set outside the API. **No editor that cannot save.**                                       |

---

# Module details

Entity shapes are **not** restated — each module's fields, enums and error codes
live in its contract digest and are cited per module. What is recorded here is
what the _build_ needs and the digest does not say: tabs, column order, form
step boundaries, states, mapping where it diverges, permissions, and landing.

---

## Module: `core/auth` `[CUSTOM]`

**Type**: `[CUSTOM]` · **Routes**: `/sign-in` · `/force-password-change` ·
`/mfa-enroll` · **Contract**: `api-contracts/authenticate.md`
**Description**: The door, and the two forced gates a fresh account must clear
before it can reach any screen.

### Custom Implementation

**Why no template fits** — pre-auth. `AuthShell`, not `AdminShell`; no entity, no
list, no table. Two of the three routes exist only to be escaped from.

**Interaction model** — three surfaces on the inherited 40/60 door
(`AuthFrame` → `AuthShell` `aside`):

| Route                    | Surface                                                                        |
| ------------------------ | ------------------------------------------------------------------------------ |
| `/sign-in`               | username + password + **`device_id`**, with the MFA step revealed **in place** |
| `/force-password-change` | blocking; `current_password` + `new_password`                                  |
| `/mfa-enroll`            | blocking for a superadmin; QR + secret, then a 6-digit code                    |

**Components needed** — kept from the clone: `AuthFrame`, `AuthAside`,
`LegalNote`, `RefusalAlert`, `SignInFields`. **Deleted in this phase**:
`forgot-password-fields`, `reset-acknowledgement`, and the `/forgot-password`
route — `authenticate` §1 states there is **no forgot-password flow**, so the
route promised an email nothing sends. Its replacement is one line under the
submit button: _"Lost your password? The store owner can reset it."_
**New**: `mfa-code-fields`, `password-change-fields`, `mfa-enrol-panel`.

**Key states** — see UI States below.

### `device_id` — the one piece of client-owned state

A client-generated stable string, ≤ 255 chars, **not server-validated**.
Generated once, persisted in `localStorage` beside the remembered username in
`auth.storage.ts`, reused on **every** login from that browser.

> **Losing it burns one of three device slots.** A new `device_id` while three
> sessions are active is `AUTH_DEVICE_LIMIT_REACHED` (409). So every read and
> write is wrapped — `localStorage` **throws** in Safari private mode and
> wherever site data is blocked — and a failure to persist falls back to a fresh
> id rather than crashing the one page nobody can route around.

### The MFA step is not a route

`authenticate` §3: _"you may send `otp_code` on the FIRST `login` and succeed in
one call."_ So on `AUTH_MFA_REQUIRED` the **same screen** reveals a 6-digit
field and keeps the credentials it already holds. A route would mean carrying a
password across a navigation.

**The field name changes per endpoint** — `otp_code` at `login`, **`code`** at
`mfa/verify` and `mfa/disable`. And `AUTH_MFA_INVALID` is **401 at login, 400 at
verify** — branch on the code string, never the status.

### The gate, extended — `layouts/admin-layout`

**One gate, nowhere else.** Boot order:

1. No access token and no restore attempted → **`POST /auth/refresh/`** once.
   `BrandSplash label="Restoring your session"` meanwhile.
2. Restore failed, or no token → `router.replace("/sign-in")` **in an effect**,
   never during render.
3. Token present **and** `must_change_password` → `replace("/force-password-change")`.
4. Token present **and** `mfa_enrollment_required` → `replace("/mfa-enroll")`.
5. Otherwise → the app.

**Order matters**: password change first, then MFA (`authenticate` §7's intended
sequence). The store stays **in memory with no `persist`** — the restore uses the
production HttpOnly cookie and is a no-op in development.

### UI States

| State        | Trigger                                            | UI behavior                                                      |
| ------------ | -------------------------------------------------- | ---------------------------------------------------------------- |
| Restoring    | boot, refresh in flight                            | `BrandSplash label="Restoring your session"`                     |
| Idle         | door rendered                                      | credentials, autofocus on username                               |
| Pending      | submit in flight                                   | the **submit button's** loading state; fields disabled           |
| Refused      | any login failure                                  | one inline sentence under the button, `role="alert"`             |
| MFA required | `AUTH_MFA_REQUIRED`                                | the code field appears **in place**; credentials retained        |
| Device limit | `AUTH_DEVICE_LIMIT_REACHED`                        | a **distinct** message naming the two ways out                   |
| Throttled    | `RATE_LIMIT_EXCEEDED`                              | _"Too many attempts. Try again in N seconds"_ from `Retry-After` |
| Forced gate  | `must_change_password` / `mfa_enrollment_required` | the blocking route; **no navigation out but success**            |

### Error → UI Behavior

| `error.code`                | UI does                                                                                                                                                                                 |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AUTH_CREDENTIALS_INVALID`  | **one sentence, every cause.** Wrong password, unknown user, blocked account and lockout are indistinguishable **by design** — distinguishing them is a free account-enumeration oracle |
| `AUTH_MFA_REQUIRED`         | reveal the code field in place                                                                                                                                                          |
| `AUTH_MFA_INVALID`          | inline on the code field. _"That code did not work. A code can only be used once — wait for the next one."_ — it is replay-protected                                                    |
| `AUTH_DEVICE_LIMIT_REACHED` | a blocking panel: _"Three devices are already signed in. Sign out on one of them, or sign in again from a device you have used before."_ Both resolutions, because neither is guessable |
| `AUTH_PASSWORD_INCORRECT`   | inline on `current_password`                                                                                                                                                            |
| `AUTH_PASSWORD_WEAK`        | **render `error.details.new_password` verbatim.** The messages are Django validators and the contract deliberately does not enumerate them                                              |
| `AUTH_MFA_ALREADY_ENROLLED` | MFA is already on — skip to the app                                                                                                                                                     |
| `RATE_LIMIT_EXCEEDED`       | the wait, from `Retry-After`                                                                                                                                                            |

### Permissions

**Public** — `login` and `refresh` are the only unauthenticated endpoints in the
app. The forced routes require a token.

### Post-success Navigation

| Action                             | Lands                                                                          |
| ---------------------------------- | ------------------------------------------------------------------------------ |
| Sign in, no forced gate            | `/` (`replace`)                                                                |
| Sign in, `must_change_password`    | `/force-password-change`                                                       |
| Sign in, `mfa_enrollment_required` | `/mfa-enroll`                                                                  |
| **Password changed**               | **`/sign-in`** — a 200 **revokes every session, including this one**. Not `/`. |
| MFA verified                       | `/` — `verify` does **not** revoke the current session                         |
| Sign out                           | `/sign-in`, cleared **whether or not the server call succeeded**               |

---

## Module: `core/security` `[CUSTOM]`

**Type**: `[CUSTOM]` · **Route**: `/security` ·
**Contract**: `api-contracts/authenticate.md`
**Description**: Every signed-in person's own account — not account management.

### Custom Implementation

**Why no template fits** — a Settings page (`DESIGN.md` 5D) of four dissimilar
sections. No list with CRUD; the only table is three read-only rows.

**Sections, in order:**

| #   | Section          | Endpoint                                              | Shape                      |
| --- | ---------------- | ----------------------------------------------------- | -------------------------- |
| 1   | **Profile**      | `GET /auth/me/`                                       | **read-only card**         |
| 2   | **Password**     | `POST /auth/password/change/`                         | `FormWrapper`              |
| 3   | **Two-factor**   | `POST /auth/mfa/{enroll,verify,disable}/`             | `FormWrapper` + a QR panel |
| 4   | **Your devices** | `GET /auth/sessions/` · `POST /auth/sessions/revoke/` | `Table`, ≤ 3 rows          |

### The profile is read-only, and says so

`authenticate` §9: there is **no self-profile-edit endpoint**. An admin can
change **nothing** about their own profile — not email, not phone, not display
name.

> The card states it: _"Only the store owner can change these. Ask them."_
> **No disabled inputs** — a greyed field implies a save that will never exist.

### Devices — active only, and that shapes the table

Both session lists return **active sessions only** (`authenticate` §3), so
`is_active` is always `true`, `revoked_reason` always `""`, `revoked_at` always
`null` in every response.

> **No status column and no `revoked_reason` column.** Each would hold one
> constant value and imply a history the endpoint does not return. The section is
> titled **"Your devices"**, not "Sessions".

Columns: `Device` `DeviceMobileIcon` → `IP` → `Last used` `ClockIcon` →
`Idle expires` → `Expires`. The current device is marked **"This device"**.

**Three revoke controls, because the endpoint has three modes** — and the plan
named only one:

| Control                      | Body                    | Note                                             |
| ---------------------------- | ----------------------- | ------------------------------------------------ |
| Sign out this device         | `{ session_id }`        | per row                                          |
| **Sign out everywhere else** | `{ others_only: true }` | what a person reaches for after losing a laptop  |
| Sign out everywhere          | `{}`                    | ends this session too → `openReasonConfirmModal` |

**Stated on the section:** _"Three devices at a time. A fourth sign-in signs out
the one used longest ago."_ `AUTH_DEVICE_LIMIT_REACHED` is otherwise
unguessable.

### MFA — the one-shot secret

`POST /auth/mfa/enroll/` returns `{ secret, otpauth_url }` **once and never
again**. The panel renders the `otpauth_url` as a **QR** _and_ shows `secret`
for manual entry, because there is no second chance.

> **It says out loud that there are no backup codes** (`authenticate` §9,
> deliberate): _"There are no backup codes. If you lose your authenticator, the
> store owner has to reset it for you."_ And for a superadmin: _"…and a
> superadmin can only be recovered from the server."_

`disable` needs `current_password` **and** `code`, and is **refused for a
superadmin** (`AUTH_MFA_MANDATORY`, 403) — for that tier the control is **not
rendered**, with the reason.

### Field → API Mapping

| Form field                     | DTO field          | Type   | Required |
| ------------------------------ | ------------------ | ------ | -------- |
| Current password               | `current_password` | string | yes      |
| New password                   | `new_password`     | string | yes      |
| Authenticator code _(enrol)_   | **`code`**         | string | yes      |
| Authenticator code _(disable)_ | **`code`**         | string | yes      |

### UI States

Loading → skeletons per section, independently. Request-failed → **inline per
section with retry**; a failed device list must not blank the password form.
Read-only → the profile card. Pending → the pressed control only.

### Post-success Navigation

Password changed → **`/sign-in`** (every session revoked). MFA verified → stay,
re-render. Revoke including the current session → `/sign-in`.

---

## Module: `catalogue/taxonomy` `[CUSTOM]`

**Type**: `[CUSTOM]` · **Route**: `/catalogue` ·
**Contract**: `api-contracts/inventory.md`
**Description**: How the catalogue is organised, and where a product can
actually live.

### Custom Implementation

**Why no template fits** — four tabs, two of which are not tables.

| Tab               | Shape                               | Resources                                              |
| ----------------- | ----------------------------------- | ------------------------------------------------------ |
| **Departments**   | `ModalTableShell`                   | `departments/`                                         |
| **Categories**    | **a depth-3 tree**, drag-to-reorder | `categories/`                                          |
| **Brands**        | `ModalTableShell`                   | `brands/`                                              |
| **Product types** | **master-detail**                   | `product-types/` → `attributes/` → `attribute-values/` |

All six lists are **unpaginated**, return **active and inactive** rows, and
**none has a single-record GET** — _the list is the read surface_, so every edit
form is populated from the row already in hand. That is what makes
`ModalTableShell` right for the two flat tabs.

### The category tree

Rebuilt from `parent` out of a flat response. Depth ≤ 3; a child's `department`
**must equal its parent's**.

> **A structural parent and a leaf must be visually distinct, and this is the
> single most consequential thing on the screen.** A category with
> `product_type: null` is structural and **silently cannot hold products** —
> nothing else on the screen would say so. Leaves carry their bound type as a
> `Pill`; structural nodes carry none and read as folders.

- Inactive nodes dimmed. Drag-to-reorder writes `display_order`.
- `INVENTORY_CATEGORY_TREE_INVALID` (400) covers **four** causes with one code —
  department mismatch, depth > 3, a cycle, self-parent. The inline message names
  which, from what the form knows.
- `INVENTORY_CATEGORY_TYPE_LOCKED` (400) once products exist in the category.

### Product types — master-detail

Pick a type → its attributes list inline → expand an attribute to edit its
values. This is what the confirmed design buys: the axis-vs-facet call is made
with the type's **whole** attribute set in view.

> **The attribute form explains the pair in one line each**, because getting it
> wrong is only discoverable on the storefront:
> **axis** → _"picks a variant — RAM, storage, colour."_
> **filterable** → _"a filter on the storefront's listing page."_

- `value_type` is **immutable once any value exists** →
  `INVENTORY_ATTRIBUTE_TYPE_LOCKED`.
- `code` is ASCII snake_case, unique per type.
- `value_number` is **server-derived — never sent**.
- `INVENTORY_ATTRIBUTE_VALUE_INVALID` (400) — the text does not parse as the
  attribute's type, _or is not `true`/`false` for a boolean_.

### Columns per tab

| Tab                      | Columns                                                                                                               |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| Departments              | `Name` `SquaresFourIcon` → `Slug` `HashIcon` → `Order` `HashIcon` → `Active` `CheckCircleIcon`                        |
| Categories _(tree rows)_ | `Name` `TreeStructureIcon` → **`Holds products`** `CubeIcon` _(the bound type, or "structural")_ → `Order` → `Active` |
| Brands                   | `Brand` `SealCheckIcon` → `Logo` `ImageIcon` → `Slug` → `Active`                                                      |
| Product types _(master)_ | `Type` `CubeIcon` → `Attributes` `HashIcon`                                                                           |
| Attributes _(detail)_    | `Attribute` `SlidersHorizontalIcon` → `Code` → `Type` → **`Axis`** → **`Filter`** → `Unit` → `Order`                  |
| Values _(nested)_        | `Value` `ListChecksIcon` → `Order`                                                                                    |

### The eight deletes

**All six taxonomy deletes are superadmin-only** and **hidden** via
`useCanUse("inventory.<resource>.delete")` — not disabled, not left to 403.

A `*_IN_USE` 409 is **a blocking dialog naming what still references the row**,
never a toast: the operator has to go and detach something before retrying.

### Brand logos

`logo` is a **file** — JPEG/PNG/WEBP, **≤ 2 MB** (not 5), content-validated by
decoding, sent multipart. Rendered from **`/inventory/brands/<id>/logo/`**, never
from the `logo` path in the JSON, which is a storage path. **Deactivating a brand
404s its logo endpoint** — an inactive row must not show a broken image.

### Field → API Mapping — where it diverges

| Form field                 | DTO field         | Notes                                                   |
| -------------------------- | ----------------- | ------------------------------------------------------- |
| Holds products _(display)_ | `product_type`    | **`null` = structural.** Never shown as an empty select |
| Axis                       | `is_variant_axis` |                                                         |
| Filter                     | `is_filterable`   |                                                         |
| Value                      | `value_text`      | `value_number` is derived and **never sent**            |

### Permissions

Read + write: any `is_staff` account. **Delete: superadmin only** ×6.

### Post-success Navigation

Stay on the tab; the modal closes and the list invalidates. **Nothing navigates**
— this is a workbench.

---

## Module: `catalogue/products` `[MULTI_PAGE]`

**Type**: `[MULTI_PAGE]` · **Routes**: `/catalogue/products` ·
`/catalogue/products/new` · `/catalogue/products/[id]` ·
**Contract**: `api-contracts/inventory.md` · **Forms**: `design/forms.md` §1–2
**Description**: The largest surface in the build — the catalogue's records,
their SKUs, their media, and the publish gate.

### List Page

**Tabs** — none. A **status filter**, because the list also filters by category,
brand, `?q=` and featured, and a tab strip plus four filters is two control
systems for one question.

| Filter   | Param              | Notes                                                                                                        |
| -------- | ------------------ | ------------------------------------------------------------------------------------------------------------ |
| Status   | `?status=`         | `draft` · `published` · `archived`                                                                           |
| Category | `?category=<uuid>` | **includes descendants**                                                                                     |
| Brand    | `?brand=<uuid>`    |                                                                                                              |
| Search   | `?q=`              | name **or variant SKU** substring                                                                            |
| Featured | `?featured=`       | **`true`/`1` only** — a toggle, never a tri-state; `false` _deactivates_ the filter rather than inverting it |

**Columns**

| Accessor        | Title    | Icon                | Render                                                                  |
| --------------- | -------- | ------------------- | ----------------------------------------------------------------------- |
| `name`          | Product  | `PackageIcon`       | plain                                                                   |
| `brand_name`    | Brand    | `SealCheckIcon`     | plain                                                                   |
| `category_name` | Category | `TreeStructureIcon` | plain                                                                   |
| `status`        | Status   | `PulseIcon`         | `statusColumn` — `draft`→`ink` · `published`→`gray` · `archived`→`gray` |
| `variant_count` | Variants | `HashIcon`          | plain — **0 means it cannot be published**                              |
| `is_featured`   | Featured | `SparkleIcon`       | `booleanColumn` — "Featured" / "—"                                      |
| `updated_at`    | Updated  | `CalendarBlankIcon` | `dateColumn`                                                            |

**Row actions**: Edit · Publish · Archive · **Delete** _(superadmin)_.

**Sorting: none.** No admin list in this backend accepts an ordering param.
`DataTableShell` must not render sort affordances it cannot honour.

### `/new` — four fields

`FormWrapper` + `FormShell`, no steps, `submitLabel="Create draft"`.
`name` → `slug` _(+ **Derive from name**)_ → `brand` → `category` _(leaves
only)_. Full spec: `forms.md` §1.

### `/[id]` — the six-tab workbench

> **No `FormShell`.** Six tabs write to six endpoints and **no call saves a
> product whole**; `FormShell` owns one submit footer. The page is a header +
> readiness strip + `Tabs`, each panel owning its own write.

| Tab            | Kind       | Write                                                          |
| -------------- | ---------- | -------------------------------------------------------------- |
| Basics         | form       | `PATCH /products/<id>/`                                        |
| Variants       | collection | `POST …/variants/` · `PATCH /variants/<id>/` · `DELETE` _(SA)_ |
| Specifications | form       | `PUT …/specifications/` — **"Replace specifications"**         |
| Attributes     | form       | `PUT …/attributes/` — **"Replace attributes"**                 |
| Images         | collection | `POST …/images/` · `PATCH /images/<id>/` · `DELETE`            |
| Related        | collection | `POST …/related/` · `DELETE /related/<link_id>/`               |

**The readiness strip** computes the publish blockers **client-side**, from
`variants` and `images` already on the detail — _"needs: 1 active variant · 1
image"_ — so they are visible before the button is pressed, not only in the
dialog after.

### Field → API Mapping — the two that would fail

| Form field         | DTO field                 | Notes                                                                                                               |
| ------------------ | ------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Variant axes       | **`attribute_value_ids`** | **A flat array of UUIDs.** `coordinates` is the _read_ shape — sending it 400s. On update it **replaces wholesale** |
| Product facets     | **`attribute_value_ids`** | Same key, different endpoint. Flattened from one `MultiSelect` per non-axis attribute                               |
| Specification rows | _(bare JSON array)_       | `display_order` comes from **array position** — never sent                                                          |
| Product type       | `product_type`            | **Displayed, never set** — auto-copied from the category                                                            |
| Stock on hand      | `stock_cached`            | **Derived, read-only.** Not in any form                                                                             |
| Availability       | `availability`            | **Derived, read-only**                                                                                              |

### Error → UI Behavior

| `error.code`                            | HTTP    | UI does                                                                                                                                                                                                    |
| --------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `INVENTORY_PRODUCT_CATEGORY_INVALID`    | 400     | blocking dialog: the category is structural, **or** the move is type-incompatible                                                                                                                          |
| `INVENTORY_PRODUCT_PUBLISH_BLOCKED`     | 400     | blocking dialog **listing every blocker, each deep-linked to its tab.** Also fires on **deleting a published product's last image** — there the copy says _"a published product needs at least one image"_ |
| `INVENTORY_PRODUCT_STATUS_INVALID`      | 400     | refresh — someone already published or archived it                                                                                                                                                         |
| `INVENTORY_PRODUCT_DELETE_BLOCKED`      | 400     | dialog naming the reason: not a draft, has been published, or has stock movements                                                                                                                          |
| `INVENTORY_PRODUCT_SPEC_DUPLICATE`      | 400     | **caught before submit** — flagged on the offending row                                                                                                                                                    |
| `INVENTORY_VARIANT_COORDINATES_INVALID` | 400     | on the Attributes tab: _"that is a variant axis"_ + **deep link to Variants**                                                                                                                              |
| `INVENTORY_VARIANT_COORDINATES_TAKEN`   | 400     | inline on the axis section of the variant modal                                                                                                                                                            |
| `INVENTORY_VARIANT_DELETE_BLOCKED`      | **409** | dialog offering **Deactivate instead** — the real answer                                                                                                                                                   |
| `INVENTORY_IMAGE_VARIANT_MISMATCH`      | 400     | inline on the variant select                                                                                                                                                                               |
| `INVENTORY_CATEGORY_TYPE_LOCKED`        | 400     | inline on the category field                                                                                                                                                                               |
| `VALIDATION_ERROR`                      | 400     | per-field — **a taken slug or SKU arrives here, not as a domain code**                                                                                                                                     |
| `PERMISSION_DENIED`                     | 403     | should be unreachable: the control was hidden                                                                                                                                                              |
| `NOT_FOUND`                             | 404     | on page > 1, **an empty page**; on page 1 or a detail, an error                                                                                                                                            |

### Images — the three rules that shape the tab

1. **The file is immutable.** `PATCH /images/<id>/` is metadata only. Controls
   are **Remove** and **Upload** — there is no Replace.
2. **`alt_text` is required**, so dropping files opens a compact _"describe
   these images"_ step before uploading.
3. **The editor sends the bearer token on image requests.** An `is_staff` token
   may fetch **draft and archived** bytes — that is the whole of how preview
   works. **No derivatives exist**, so the grid lazy-loads and constrains by CSS.

### Permissions

Read + write: any `is_staff`. **`DELETE /products/<id>/` and
`DELETE /variants/<id>/`: superadmin only** — hidden via `useCanUse`.
**Image delete and related unlink are admin-available** — do not gate them.

### Post-success Navigation

Create → **`/catalogue/products/<newId>`**, the workbench. Publish / archive →
stay, re-render from the response. Delete → `/catalogue/products`. Every tab
save → stay.

---

## Module: `catalogue/stock` `[MULTI_PAGE]`

**Type**: `[MULTI_PAGE]` · **Routes**: `/catalogue/stock` ·
`/catalogue/stock/[variantId]` · **Contract**: `api-contracts/inventory.md`
**Description**: What we are about to run out of, and what happened to a SKU.

### `/catalogue/stock` — the low-stock queue

The operational landing. `DataTableShell`, paginated, **lowest stock first**
(server-ordered, no param).

| Accessor              | Title        | Icon             | Render                                                                            |
| --------------------- | ------------ | ---------------- | --------------------------------------------------------------------------------- |
| _(product)_           | Product      | `PackageIcon`    | plain                                                                             |
| `name_suffix`         | Variant      | `BarcodeIcon`    | stacked: suffix over `sku`                                                        |
| `stock_cached`        | On hand      | `StackIcon`      | plain                                                                             |
| `low_stock_threshold` | Threshold    | `HashIcon`       | plain                                                                             |
| `availability`        | Availability | `CircleHalfIcon` | `statusColumn` — `out_of_stock`→**`red`** · `low_stock`→`ink` · `in_stock`→`gray` |

**Row action**: Record movement _(modal)_ · Ledger _(→ the detail route)_.

**No filters, no tabs, no sort.** The endpoint takes none.

> **The screen must state what it covers:** _"Active variants of published
> products only."_ A draft product's depleted variant **never appears here**, and
> an operator trusting this as the whole picture is the failure mode this
> sentence prevents.

### `/catalogue/stock/[variantId]` — the ledger

A route, not a drawer: paginated tables are ruled out of an overlay
(`DESIGN.md` 5F), and a SKU's ledger is the thing one operator sends another.

Header: product · variant suffix · `sku` · **on hand** · threshold ·
availability · **Record movement**.

| Accessor              | Title     | Icon                | Render                                                                                                                             |
| --------------------- | --------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `created_at`          | When      | `CalendarBlankIcon` | `dateColumn`                                                                                                                       |
| `quantity`            | Change    | —                   | **`Delta`** — signed, red when negative                                                                                            |
| `reason`              | Reason    | `PulseIcon`         | `statusColumn` — `damage`→**`red`** · `correction`→`ink` · `initial`/`goods_received`→`gray` · `sale`/`cancellation_return`→`gray` |
| `reference`           | Reference | `HashIcon`          | plain — the order number on a system row                                                                                           |
| `note`                | Note      | `NoteIcon`          | plain                                                                                                                              |
| `created_by_username` | By        | `UserIcon`          | **`null` → "System"**, never blank                                                                                                 |

Paginated, **newest first**. **No filters exist** — no `?reason=`, no date range
(RED, Q15). **Do not build filter UI that cannot be wired.**

### Record movement — the modal

| Field       | Control                               | Notes                                                  |
| ----------- | ------------------------------------- | ------------------------------------------------------ |
| `reason`    | `Radio.Group` — **four options only** | `initial` · `goods_received` · `correction` · `damage` |
| `quantity`  | `NumberInput`                         | **signed, ≠ 0**                                        |
| `reference` | `TextInput`                           | optional                                               |
| `note`      | `TextInput`                           | optional                                               |

> **`sale` and `cancellation_return` are order-driven and rejected on the HTTP
> API — never offered.** They appear on the ledger, read-only.

**The sign is explicit, not a typing accident.** `reason` is chosen first, and it
sets the control: `goods_received` / `initial` → a positive `NumberInput`
(`min={1}`); `correction` / `damage` → a **direction `SegmentedControl`**
(Add / Remove) plus a positive magnitude, negated on submit. A bare signed field
is how a stock-take becomes a write-off.

### Error → UI Behavior

| `error.code`                       | HTTP    | UI does                                                                                |
| ---------------------------------- | ------- | -------------------------------------------------------------------------------------- |
| `INVENTORY_STOCK_INSUFFICIENT`     | **409** | inline: the message states on-hand vs requested — _"12 on hand; you are removing 20."_ |
| `INVENTORY_STOCK_QUANTITY_INVALID` | 400     | inline — the quantity is 0                                                             |
| `VALIDATION_ERROR`                 | 400     | a reserved `reason` reached the API — a bug in the form, not the operator              |

### Permissions

Any `is_staff`. **Nothing here is superadmin-gated** — the ledger is append-only
and has no delete to gate.

### Post-success Navigation

Movement recorded → stay; the ledger and the queue both invalidate, because the
variant may have left the low-stock list.

---

## Module: `orders` `[MULTI_PAGE]`

**Type**: `[MULTI_PAGE]` · **Routes**: `/orders` · `/orders/new` ·
`/orders/[id]` · **Contract**: `api-contracts/orders.md` ·
**Forms**: `design/forms.md` §3
**Description**: The fulfilment queue and the status machine — where a shop
operator spends the day.

### List Page — the queue

**Tabs** — the queue **is** the tab strip. `statusOptions(ORDER_TONES)` over all
eight, plus **All**.

| Label            | Filter                           |
| ---------------- | -------------------------------- |
| All              | none                             |
| Pending          | `{ status: "pending" }`          |
| Confirmed        | `{ status: "confirmed" }`        |
| Processing       | `{ status: "processing" }`       |
| Shipped          | `{ status: "shipped" }`          |
| Delivered        | `{ status: "delivered" }`        |
| Cancelled        | `{ status: "cancelled" }`        |
| Return requested | `{ status: "return_requested" }` |
| Returned         | `{ status: "returned" }`         |

**`?status=` and `?payment_status=` are validated** — build the tabs from the
enums, never free text. _(Contrast `customers`, whose `?status=` fails open.)_

Plus a `payment_status` select (4 values) and `?q=` over **order number,
customer email and customer name — typo-tolerant on the name**.

| Accessor         | Title    | Icon                | Render                                                                                                                                         |
| ---------------- | -------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `order_number`   | Order    | `ReceiptIcon`       | `Mono` — fixed-width, and it lines up                                                                                                          |
| `customer_name`  | Customer | `UsersIcon`         | stacked: name over `customer_email`                                                                                                            |
| `status`         | Status   | `PulseIcon`         | `statusColumn` — `cancelled`/`returned`/`return_requested`→**`red`** · `pending`/`confirmed`/`processing`→`ink` · `shipped`/`delivered`→`gray` |
| `payment_status` | Payment  | `CreditCardIcon`    | `statusColumn` — `refunded`→**`red`** · `partial`→`ink` · `unpaid`→`gray` · `paid`→`gray`                                                      |
| `grand_total`    | Total    | `TagIcon`           | `formatMoney`                                                                                                                                  |
| `item_count`     | Items    | `HashIcon`          | plain                                                                                                                                          |
| `placed_at`      | Placed   | `CalendarBlankIcon` | `dateColumn` **`bsAccessor="placed_at_bs"`**                                                                                                   |
| `channel`        | Channel  | `TrayIcon`          | `statusColumn` — all three `gray`; the word is the whole of it                                                                                 |

**Newest first, fixed. No sort param exists.**

> **`order_number` is a search term, not an address** (`orders` §9). No endpoint
> fetches by it, so the row click routes by **UUID** and the number is only ever
> text.
>
> **YELLOW win:** when `?q=` returns exactly one row **and** the query matches
> that row's `order_number` exactly, the queue **auto-opens it**. Pasting a
> number then behaves like addressing one, out of two things that were already
> there.

**No date filter exists** (RED, Q5). Stated under the search box rather than
shipping a picker that cannot be wired.

### View Page — two columns, sticky action rail

| Left — the record           | Right — the work _(sticky)_ |
| --------------------------- | --------------------------- |
| Money block                 | **Next step**               |
| Line items _(frozen)_       | **Delivery fee**            |
| `shipping_address` snapshot | **Payments**                |
| Timeline                    |                             |

**Header**: `order_number` · `StatusBadge` × 2 · `channel` ·
`placed_by_username` _(**null → "Customer"**)_.

**Money block** — `grand_total` is the page anchor.

```
SUBTOTAL   250,000.00
DELIVERY       500.00
TOTAL      250,500.00        ← anchor
PAID       100,000.00
  (VAT 28,761.06 included)   ← parenthetical
```

> `vat_amount` is the **extracted 13/113 share of `subtotal`** — _"an
> informational invoice line, not tax accounting"_. Parenthetical, and labelled
> **"included"** so nobody files it. **`grand_total = subtotal + delivery_fee`**;
> VAT is **not** added.

**Timeline** — oldest first. The opening row has an **empty `from_status`**. A
row where **`from_status === to_status` is a delivery-fee change**, rendered as a
fee event with `TruckIcon`, not a bogus transition. `actor_type: "system"` is
**reserved with no producer** — rendered defensively, never expected.

### The status machine — only these edges render

| From                     | Staff may drive                                                                                | Also reachable |
| ------------------------ | ---------------------------------------------------------------------------------------------- | -------------- |
| `pending`                | `confirmed`                                                                                    | `cancelled`    |
| `confirmed`              | `processing`                                                                                   | `cancelled`    |
| `processing`             | `shipped`, `cancelled`                                                                         | —              |
| `shipped`                | `delivered` _(stamps `delivered_at`)_                                                          | —              |
| `delivered`              | `return_requested` _(a phoned-in request)_                                                     | —              |
| `return_requested`       | `returned`, **`delivered`** _(rejects the return; the order stands, `delivered_at` unchanged)_ | —              |
| `cancelled` · `returned` | — _(terminal)_                                                                                 | —              |

The table lives in `orders.constants.ts` — **one source**, so a button and its
confirm copy cannot disagree.

> **The cancel and return confirms name the cross-app effect:** entering
> `cancelled` or `returned` **restores every line's stock** through the inventory
> ledger (reference = the order number), stamps `closed_at`, and **re-derives
> `payment_status`**. Nothing on this screen would otherwise show it.

**The `note` is customer-visible.** Labelled _"Note — the customer sees this on
their order."_ There is **no internal note field on this endpoint**.

### Delivery fee

`PATCH /orders/admin/<id>/` `{ delivery_fee, note? }` — **only while `pending` or
`confirmed`**; `ORDERS_ORDER_FEE_LOCKED` after. Re-settable any number of times
while unlocked, **each set writing its own timeline row**.

> **It re-derives `payment_status`: a fee added after full payment flips `paid`
> back to `partial`.** The field says so, or it reads as a bug.

**No zones and no fee table** (RED, Q8) — a flat staff judgement per order.

### Payments

`POST /orders/admin/<id>/payments/` `{ amount, method, reference? }`. Ledger
**oldest first**.

- **Append-only and permanent — no edit, no delete.** Corrections are
  **compensating records**. The form states that **before** submit.
- **A negative `amount` is a refund** — `formatSignedAmount`, red when negative.
- **Any status accepts a payment fact** — COD after delivery, refunds after
  cancellation.

> **A payment does not return the refreshed order.** Transition and fee carry the
> full order; **payments returns only the `PaymentRecord`**, so it **invalidates
> the detail query**. Getting this wrong leaves `payment_status` and
> `amount_paid` stale on screen after the very action that changed them.

### `/orders/new` — staff placement

`FormWrapper` + `FormShell`, **no steps** _(a caller remembers a second item
after the address — a stepper would make going back a navigation)_.
`submitLabel="Place order"`. Full spec: `forms.md` §3.

`channel` is **`phone` | `walk_in`** — `online` is checkout-only and absent.
`quantity` is clamped **1–20**. The address is **typed inline**; the customer's
saved address book is deliberately not consulted, and the section says so.

### Field → API Mapping

| Form field      | DTO field          | Notes                                                           |
| --------------- | ------------------ | --------------------------------------------------------------- |
| Customer        | `customer`         | UUID, from a **server-searched** select                         |
| Items           | `items[]`          | `{ variant, quantity }` — the **variant** UUID, not the product |
| Address         | `shipping_address` | an inline `AddressPayload`, not an address-book id              |
| Payment status  | —                  | **derived server-side, never sent**                             |
| Staff note      | `staff_note`       | **read-only — no write path**                                   |
| Billing address | `billing_address`  | **always null** — rendered "Same as shipping"                   |

### Error → UI Behavior

| `error.code`                         | HTTP    | UI does                                                                                                   |
| ------------------------------------ | ------- | --------------------------------------------------------------------------------------------------------- |
| `ORDERS_ORDER_TRANSITION_INVALID`    | 400     | _"Someone already moved this order."_ + refresh. **Never a double apply** — the row is locked server-side |
| `ORDERS_ORDER_FEE_LOCKED`            | 400     | the field should already be read-only; refresh                                                            |
| `ORDERS_PAYMENT_AMOUNT_INVALID`      | 400     | inline — the amount is zero                                                                               |
| `ORDERS_CHECKOUT_STOCK_INSUFFICIENT` | **409** | flag the `details.sku` row **and say nothing was placed** — otherwise a second order follows              |
| `ORDERS_PLACE_ITEMS_INVALID`         | 400     | `details.variant` — flag the row                                                                          |
| `ORDERS_CART_QUANTITY_INVALID`       | 400     | the stepper should have clamped; flag the row                                                             |
| `ORDERS_CART_ITEM_UNAVAILABLE`       | 400     | `details.sku` — the variant is inactive or unpublished                                                    |
| `VALIDATION_ERROR`                   | 400     | per-field                                                                                                 |
| `NOT_FOUND`                          | 404     | unknown customer id → on the customer field                                                               |

### Permissions

Any `is_staff`. **Nothing is superadmin-gated.** Note the consequence: _"every
administrator can drive every edge the machine allows"_ (`orders` §9) — the
concept's who-may-cancel-a-shipped-order distinction **cannot be expressed**
(Q1/Q3).

### Post-success Navigation

Place → **`/orders/<newId>`**. Transition / fee → stay, re-render **from the
response**. Payment → stay, **invalidate**.

---

## Module: `customers` `[MULTI_PAGE]`

**Type**: `[MULTI_PAGE]` · **Routes**: `/customers` · `/customers/[id]` ·
**Contract**: `api-contracts/customers.md`
**Description**: Read-only oversight of shoppers, plus block and restore.

### List Page

**Tabs** — none. A **select**, and only the two valid values.

> **`?status=` is not validated** (`customers` §9): any other value — and an
> omitted one — **silently means "all"**. So a bad value fails _open_, which
> reads as a broken filter. The control offers exactly `active` and `blocked`.

Plus `?q=` over **name, email and phone — typo-tolerant on the name**.

| Accessor        | Title     | Icon                 | Render                                                   |
| --------------- | --------- | -------------------- | -------------------------------------------------------- |
| `name`          | Customer  | `UsersIcon`          | plain                                                    |
| `email`         | Email     | `EnvelopeSimpleIcon` | plain                                                    |
| `phone`         | Phone     | `PhoneIcon`          | plain                                                    |
| `is_active`     | Access    | `CheckCircleIcon`    | `booleanColumn` — **"Active" / "Blocked"**, never Yes/No |
| `last_login_at` | Last seen | `ClockIcon`          | `dateColumn` `emptyLabel="Never signed in"`              |
| `created_at`    | Joined    | `CalendarBlankIcon`  | `dateColumn`                                             |

### View Page

Header: name · `StatusBadge` _(Active / Blocked)_ · **Block** or **Restore**.

| Section       | Content                                                                                |
| ------------- | -------------------------------------------------------------------------------------- |
| **Identity**  | email · phone · `gender` · `date_of_birth` · `blocked_reason` when blocked             |
| **Consents**  | `newsletter_opt_in` · `marketing_opt_in` · `preferred_channel`                         |
| **Addresses** | embedded `addresses[]` — cards, with the two default flags                             |
| **Activity**  | paginated, **newest first** — `event_type` × 8 badges, `metadata` rendered generically |

**Activity `metadata`** is an open bag; the one documented shape is a consent
change, `{ "<field>": { from, to } }` — rendered as a before/after pair, and
anything else as a key/value list.

> **YELLOW win — the customer's orders.** There is no per-customer order
> endpoint, but the order queue's `?q=` covers **customer email**. The profile
> carries a deep link to **`/orders?q=<email>`**, producing an order history out
> of two endpoints that do not know about each other.

### Block and restore — not symmetrical

| Action  | Body                           | Modal                    |
| ------- | ------------------------------ | ------------------------ |
| Block   | `reason` — **required**, ≤ 255 | `openReasonConfirmModal` |
| Restore | `reason` — **optional**        | a plainer confirm        |

**Both return the full `CustomerAdminDetail`** — re-render from the response.

**The confirms state the effects**, neither of which is visible here:

- **Block revokes every live session** — signed out everywhere within seconds.
- **Restore clears the block reason _and_ any login-lockout state, but does not
  bring sessions back.** The lockout clearing is often the actual fix being
  reached for, and nothing else would say so.

### Read-only oversight — what is deliberately absent

> **There is no admin edit of a customer profile, and no admin view of a
> customer's wishlist or reviews** (`customers` §9). **Do not build either** —
> there is no endpoint. `email` cannot be changed by anyone, pending an
> email-verification channel that does not exist.

### Error → UI Behavior

| `error.code`                         | UI does                                                    |
| ------------------------------------ | ---------------------------------------------------------- |
| `CUSTOMERS_CUSTOMER_ALREADY_BLOCKED` | refresh — someone already blocked them                     |
| `CUSTOMERS_CUSTOMER_NOT_BLOCKED`     | refresh                                                    |
| `NOT_FOUND`                          | on page > 1, an empty page; on a detail, a not-found state |

### Permissions · Post-success Navigation

Any `is_staff`. Block / restore → stay, re-render from the response.

---

## Module: `reviews` `[CONTAINED]`

**Type**: `[CONTAINED]` · **Route**: `/reviews` ·
**Contract**: `api-contracts/customers.md`
**Description**: The moderation queue — what is waiting for a verdict.

> **The modal is a verdict, not CRUD.** `[CONTAINED]` is the closest fit — one
> route, a list, a modal — but there is **no create, no edit and no delete**. The
> builder must not scaffold a create button, an edit action, or a delete: the
> only write is `POST .../moderate/`.

### List Page

**Tabs** — three, and `?status=` **is** validated here (unlike `customers`).

| Label     | Filter                                    |
| --------- | ----------------------------------------- |
| Waiting   | `{ status: "pending" }` — **the default** |
| Published | `{ status: "published" }`                 |
| Rejected  | `{ status: "rejected" }`                  |

**Oldest first** — it is a queue, and the server orders it that way.

> The `published` and `rejected` tabs are **read-only history**: a review must be
> `pending` to be moderated, and a published or rejected one **cannot be
> re-moderated until the customer edits it**. No verdict action renders there.

| Accessor        | Title         | Icon                | Render                                                                       |
| --------------- | ------------- | ------------------- | ---------------------------------------------------------------------------- |
| _(product)_     | Product       | `PackageIcon`       | `product_name`                                                               |
| `rating`        | Rating        | `StarIcon`          | `Rating` read-only, `size="xs"`, + the number                                |
| `title`         | Review        | —                   | stacked: `title` over a `body` excerpt                                       |
| `customer_name` | Customer      | `UsersIcon`         | stacked: name over `customer_email`                                          |
| `status`        | Status        | `PulseIcon`         | `statusColumn` — `rejected`→**`red`** · `pending`→`ink` · `published`→`gray` |
| `is_edited`     | Edited        | `NotePencilIcon`    | `booleanColumn` — "Edited" / "—"                                             |
| `created_at`    | Waiting since | `CalendarBlankIcon` | `dateColumn`                                                                 |

**`is_edited` earns a column** because an edited review **re-enters `pending`** —
it is the difference between a first opinion and a second look.

### The verdict modal

Pattern E (`DESIGN.md` 5E): **status anchors the page, evidence anchors the
decision, the buttons anchor the action.**

| Region   | Content                                                                           |
| -------- | --------------------------------------------------------------------------------- |
| Evidence | product · `rating` · **the full `body`** · customer · `is_edited` · waiting since |
| Decision | **Publish** · **Reject** — two peer actions, not one primary                      |
| Reason   | `note`, `Textarea`, ≤ 255                                                         |

**The full body, not the excerpt** — the excerpt is the row; the evidence is the
decision.

### Field → API Mapping — the one that would fail

| Form field       | DTO field     | Notes                                                                         |
| ---------------- | ------------- | ----------------------------------------------------------------------------- |
| Publish / Reject | **`approve`** | **boolean, required.** Not a status string                                    |
| Reason           | **`note`**    | `moderation_note` is the **read** field — posting it omits `approve` and 400s |

> **The note only ever reaches the customer on rejection** (`customers` §9):
> approval notes are stored and _"surface nowhere"_. Labelled **"Reason — shown
> to the customer when rejecting"**.

### Error → UI Behavior

| `error.code`                      | UI does                                                        |
| --------------------------------- | -------------------------------------------------------------- |
| `CUSTOMERS_REVIEW_STATUS_INVALID` | _"Someone already moderated this."_ + refresh the queue        |
| `VALIDATION_ERROR`                | missing `approve` is a form bug; a bad `?status=` is a tab bug |

### Permissions · Post-success Navigation

Any `is_staff`. Verdict → the modal closes, the queue invalidates, and **the next
waiting review is not auto-opened** — a queue that advances itself makes the
operator verify a decision they have already lost sight of.

---

## Module: `company` `[CUSTOM]`

**Type**: `[CUSTOM]` · **Route**: `/company` ·
**Contract**: `api-contracts/company.md` · **Forms**: `design/forms.md` §4
**Description**: What the store looks like to the public — an enforced singleton.

### Custom Implementation

**Why no template fits** — **no list, no create, and there can never be a second
row.** The profile is created server-side on first touch. Two independent forms
(`PATCH` profile, `PUT` hours) mean two submits, so stacking them in one scroll
would put two primary actions in view.

**Interaction model** — `Tabs`: **Profile** · **Opening hours**, each panel its
own `FormWrapper` with its own save. One primary action per panel.

**Sections** — Identity · Logos and hero · Contact · Finding the shop · Social ·
Registration. Full spec: `forms.md` §4a.

### The two things that would ship wrong

> **1. The logo field names are the opposite of how they read.** `company` §4:
> _"`logo_light` is for dark backgrounds, `logo_dark` for light ones."_ Labelled
> by **use** — "Logo for dark backgrounds" / "Logo for light backgrounds" — and
> each preview sits on the ground it is _for_, so the choice is verified by
> looking rather than by reading a key.

> **2. `weekday` is `0` = Monday … `6` = Sunday.** Python's convention — **not**
> ISO's 1–7 and **not** JavaScript's `getDay()`, where 0 is Sunday. Getting it
> wrong shifts the entire week. Converted **once**, at the API layer; rows are
> labelled by name and the integer is **never shown**.

### Images — replaced, never cleared

- **`null` is rejected and there is no delete endpoint.** **No remove control**
  on any of the three slots.
- **Logos ≤ 2 MB, hero ≤ 5 MB** — two different limits on one screen, stated on
  the section.
- The three fields are **write-only**: uploads never echo back. Read from the
  **`media` map**.
- **A replaced image keeps its path**, so the render URL is cache-busted with the
  profile's `updated_at`. Nothing about the URL says the bytes changed.
- Replaced bytes are **never cleaned up from storage** (Q18).

### Hours — the whole week, every time

`PUT /company/admin/hours/` takes a **bare JSON array of exactly 7 rows**, one
per `weekday` 0–6. **There is no per-day update.** Save labelled **"Save the
week"**.

A closed row's times are nulled server-side; the `TimeInput`s are **disabled and
cleared** when `is_closed` is on. An open row needs **both** times with
`closes_at` **after** `opens_at`.

**Section action: "Copy Monday to Tuesday–Friday"** — the largest single effort
reduction on the form, since one weekday schedule is the norm.

> **A line under the table:** _"`is_open_now` follows this schedule against Nepal
> time. There is no holiday calendar, so a festival closure will still read as
> open."_ (Q19.) In Nepal that is not an edge case, and the operator should not
> learn it from a customer.

### Dirty tracking

**Compare against the response, not against what was typed.** Text is
**Unicode-normalised server-side**, so accented or Devanagari input can return
byte-different and read as an unsaved change that cannot be saved away.

### Error → UI Behavior

| `error.code`            | UI does                                                                                      |
| ----------------------- | -------------------------------------------------------------------------------------------- |
| `COMPANY_HOURS_INVALID` | **the message names the weekday** — bind it to that row                                      |
| `VALIDATION_ERROR`      | per-field: image oversize / undecodable / wrong format, or a malformed email, URL or decimal |
| `NOT_FOUND`             | media only — a field with no image. Do not request a `null` slot                             |

### Permissions

Any `is_staff` — including reading `pan_number` and writing the profile. The
concept's Staff-read-only / Admin-write split **cannot be expressed** (Q3).
`pan_number` has **no documented format validation** (Q20), so **no client-side
pattern** — guessing one would reject a valid PAN.

### Post-success Navigation

Stay on the tab. Changes are **live on the public storefront immediately**, and
the profile save says so.

---

## Module: `accounts` `[MULTI_PAGE]` — **superadmin only**

**Type**: `[MULTI_PAGE]` · **Routes**: `/accounts` · `/accounts/[id]` ·
**Contract**: `api-contracts/authenticate.md`
**Description**: Who works here, and who needs their access fixed.

### The route guard comes first

**Eleven endpoints, all refused to an `admin` with 403.** `authenticate` §7:
_"an admin-portal client should not render account management at all for an
admin session."_

- **The rail row is not rendered** for an `admin` — `useIsSuperadmin()`.
- Reaching `/accounts` directly gives a **refusal screen naming who can**, not a
  blank table and not a 403 toast.

### List Page

No tabs, no filters — the endpoint takes none. Paginated.

| Accessor               | Title                | Icon                     | Render                                                    |
| ---------------------- | -------------------- | ------------------------ | --------------------------------------------------------- |
| `display_name`         | Person               | `IdentificationCardIcon` | plain                                                     |
| `username`             | Username             | `AtIcon`                 | `Mono`                                                    |
| `authority_type`       | Tier                 | `PulseIcon`              | `statusColumn` — both `gray`; the word is the whole of it |
| `email`                | Email                | `EnvelopeSimpleIcon`     | plain                                                     |
| `is_active`            | Access               | `CheckCircleIcon`        | `booleanColumn` — "Active" / "Blocked"                    |
| `mfa_enabled`          | MFA                  | `ShieldCheckIcon`        | `booleanColumn` — "On" / **"Off"**                        |
| `must_change_password` | Must change password | `LockKeyIcon`            | `booleanColumn` — **"Yes"** / "—"                         |
| `last_login`           | Last login           | `ClockIcon`              | `dateColumn` `emptyLabel="Never"`                         |

**The three booleans are the whole point of the screen** — _whose access is in a
bad state_ — so they are columns, not detail fields.

### Create — the one-time reveal

`POST /auth/users/` → **201** `{ user, temporary_password? }`.

Modal: `username` **(required)** · `authority_type` **(required — only `admin` is
offered)** · `display_name` · `full_name` · `email` · `phone` · `password`
_(optional — **omit to auto-generate**)_.

> ### The temporary password is shown exactly once
>
> `temporary_password` is present **only when the server generated it**, and the
> key is **absent**, not null, otherwise. It is never re-fetchable.
>
> So success opens a **one-time reveal panel** — the password in `Mono`,
> copy-to-clipboard, and an explicit _"You will not see this again. Give it to
> them now."_ **Never a toast**, which can be missed and cannot be recovered, and
> **the list does not navigate away** until it is dismissed.

**`authority_type: "staff"` is a 400** `VALIDATION_ERROR` on
`details.authority_type` — the value no longer exists. It is not offered, so
this should be unreachable.

### View Page

Header: `display_name` · tier · access · **Block** / **Restore**.

| Section                 | Content                                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **Secure this account** | the guided sequence — see below                                                                                                 |
| **Profile**             | `display_name` · `full_name` · `email` · `phone` — editable. **`username` and `authority_type` are facts**, not disabled inputs |
| **Sessions**            | `Session[]`, active only, unpaginated · revoke one or all                                                                       |
| **Activity**            | `AuthEvent[]`, paginated, newest first — `event_type` × **17**                                                                  |

> ### "Secure this account" is a guided sequence, not a button
>
> `authenticate` §9: _"`block`/`restore` alone **do not rotate credentials**."_
>
> The panel offers, in order, **Reset password → Reset MFA** — both of which
> revoke every session — and says plainly that **blocking alone is not enough**.
> This is the most consequential thing on the screen: an operator who blocks a
> compromised account and stops has left the credentials working.

Reset password uses the **same one-time reveal** as create.

### What no control may imply

- **Nobody manages a superadmin** via the API. Recovery is
  `reset_superadmin_password` / `reset_superadmin_mfa` on the server.
- **Self is not manageable here** — acting on your own id returns
  `AUTH_USER_NOT_FOUND` (404). Own account is `/security`.
- **Scope is by tier, not ownership** — a superadmin manages _every_ admin, not
  only ones they created. No "created by" column, because there is no such
  concept.

### Field → API Mapping

| Form field   | DTO field        | Notes                                                 |
| ------------ | ---------------- | ----------------------------------------------------- |
| Tier         | `authority_type` | **create only** — immutable after                     |
| Password     | `password`       | **optional; omit to auto-generate**                   |
| Block reason | `reason`         | optional on block, optional on restore                |
| Revoke one   | `session_id`     | **no `others_only` here** — that is self-service only |

### Error → UI Behavior

| `error.code`             | HTTP | UI does                                                                                                              |
| ------------------------ | ---- | -------------------------------------------------------------------------------------------------------------------- |
| `AUTH_USER_NOT_FOUND`    | 404  | **three causes, one code**: outside the tier, does not exist, **or is yourself**. A not-found state naming all three |
| `AUTH_INVALID_AUTHORITY` | 403  | unreachable — only `admin` is offered                                                                                |
| `AUTH_USERNAME_TAKEN`    | 409  | inline on `username`                                                                                                 |
| `AUTH_PASSWORD_WEAK`     | 400  | **`details.password`** — note the key differs from self-service's `details.new_password`                             |
| `AUTH_SESSION_NOT_FOUND` | 404  | refresh the session list                                                                                             |
| `VALIDATION_ERROR`       | 400  | per-field                                                                                                            |

### Permissions · Post-success Navigation

**Superadmin only**, all eleven. Create → **stay on `/accounts`** with the reveal
panel open. Block / restore / reset → stay, re-render.

---

## Module: `audit` `[MULTI_PAGE]`

**Type**: `[MULTI_PAGE]` · **Routes**: `/audit` · `/audit/[id]` ·
**Contract**: `api-contracts/audit.md`
**Description**: What happened, who did it, and when — read-only.

### The sentence the page must carry

> `audit` §9: _"A successful action may occasionally have **NO** central audit
> event, even though it happened. Do **NOT** use the central audit as proof that
> an action did or did not occur; it is an aggregate, not a guarantee."_
>
> **This is stated on the page.** An operator treating a gap as evidence — that a
> colleague did not do something, that a record was never touched — is the
> failure mode, and no table design prevents it. Only the sentence does.
> Coverage is also **per-app and not provably complete**.

### List Page

**No tabs** — filters, all **AND-combined**, and **every dropdown is populated
from `GET /audit/events/facets/`**.

| Filter           | Param                     | Source                                                                                    |
| ---------------- | ------------------------- | ----------------------------------------------------------------------------------------- |
| App              | `?app=`                   | **facets** — grows with the data                                                          |
| Action           | `?action=`                | **facets** — grows                                                                        |
| Entity type      | `?entity_type=`           | **facets** — grows                                                                        |
| Actor type       | `?actor_type=`            | facets — the **closed** enum, 5 values                                                    |
| Outcome          | `?success=`               | **a real tri-state** — this is the one boolean filter in the backend that honours `false` |
| Search summaries | `?search=`                | **≥ 2 characters**                                                                        |
| From / To        | `?date_from=` `?date_to=` | **Gregorian `YYYY-MM-DD`, both inclusive, NPT calendar days**                             |
| Fiscal year      | `?fiscal_year=`           | `2082/83`                                                                                 |
| Order            | `?order=`                 | `desc` default · `asc`                                                                    |

> **`apps`, `actions` and `entity_types` have no enum a client could read them
> from. Never hard-code them** (§5, explicit). The facets query gets its **own
> key with a long `staleTime`**, fetched **once per screen load** — it scans
> distinct values, so it is _"cheap to call but not free"_. Never per keystroke,
> never `refetchOnWindowFocus`.

> **Date filters are Gregorian on input** even though responses render BS.
> **No BS date picker** — it would round-trip through a conversion this app
> cannot verify. `?fiscal_year=` is the BS-aligned range filter and exists for
> the purpose.

| Accessor      | Title   | Icon                | Render                                                                           |
| ------------- | ------- | ------------------- | -------------------------------------------------------------------------------- |
| `created_at`  | When    | `CalendarBlankIcon` | `dateColumn` **`bsAccessor="created_at_bs"`** — **never null** on a stored event |
| `app_label`   | App     | `FolderIcon`        | plain                                                                            |
| `action`      | Action  | `LightningIcon`     | stacked: `action` + `entity_type`, with `summary` beneath **when present**       |
| `actor_label` | Actor   | `UserIcon`          | `emptyLabel` — **empty for system/ai actors**                                    |
| `entity_id`   | Entity  | `FileIcon`          | `Mono`, truncated, copyable                                                      |
| `success`     | Outcome | `CheckCircleIcon`   | `statusColumn` — **`false`→`red`**, `true`→`gray`                                |

> **No `source` column.** §9 is explicit: only `authenticate` populates it, so a
> column would be empty for every other app (Q26).

> **`summary` is never the sole row text.** It _"is often empty"_, so the Action
> cell is `action` + `entity_type` **first**. A row whose only text came from
> `summary` would frequently be blank. The search box is labelled **"Search
> summaries"** so its limit is visible, and an empty result **is not proof of
> absence** (Q27).

### View Page

Header: `action` · `app_label` · outcome badge · both calendars.

| Section                    | Content                                                                                           |
| -------------------------- | ------------------------------------------------------------------------------------------------- |
| **What changed**           | `changes` as a **before / after diff**                                                            |
| **Metadata**               | an open key/value bag                                                                             |
| **Context**                | `actor_type` · `actor_label` · `actor_id` · `ip_address` · `reason` · `entity_type` · `entity_id` |
| **This record's timeline** | the YELLOW deep link — see below                                                                  |

**`changes` and `metadata` are `unknown`-valued maps rendered generically** —
`Object.entries`, safe against a nested object in `from`/`to`. There is no schema
to type against, and inventing one breaks the first time an app adds a key.

> **`changes` is not a record snapshot.** _"Not every field of the changed record
> appears — only the ones the emitting app judged meaningful."_ The section is
> titled **"What changed, as reported"**, not "Before and after".

> **YELLOW win — the record timeline.** There is no per-record history endpoint,
> but `?entity_type=&entity_id=&order=asc` **is** one. Every event detail carries
> that deep link, and so does every record screen in the app.
>
> **Do not reverse a page client-side** (§7, explicit): page 1 of a descending
> list is the _newest_ page, so reversing it gives the wrong end of the timeline.
> Ask the server for `asc`.

**`entity_type` and `source` look structured (`app.model`) but that shape is a
convention, not a contract — treat them as opaque and never parse.**

### Error → UI Behavior

| `error.code`            | HTTP | UI does                                                                                                                                                                                  |
| ----------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AUDIT_EVENT_NOT_FOUND` | 404  | a not-found state — **a specific code, not the generic one**                                                                                                                             |
| `VALIDATION_ERROR`      | 400  | per-field on the filter bar: a bad UUID, a non-boolean `success`, a bad `fiscal_year`, an unparseable date, `date_from` after `date_to`, `search` under 2 characters, an unknown `order` |
| `PERMISSION_DENIED`     | 403  | **hide the audit UI** — §8's own instruction                                                                                                                                             |
| `NOT_FOUND`             | 404  | an out-of-range page → an empty page                                                                                                                                                     |

### Permissions · Post-success Navigation

Any `is_staff`. **Read-only — there is no write API by design**, so there is no
post-success navigation. Every "action" here is a filter or a deep link.

**No retention policy exists** (Q29) — a record's timeline grows without bound,
so **paginate; never fetch a full history**.

---

## Module: `policy` `[CUSTOM]`

**Type**: `[CUSTOM]` · **Routes**: `/policy` · `/policy/[permissionKey]` ·
**Contract**: `api-contracts/policy_engine.md`
**Description**: What this API can do, and what it costs to change — governance
tooling, read-only.

### Custom Implementation

**Why no template fits** — read-only, addressed by **`permission_key`** rather
than a UUID, and its primary surface is a **grouped permission tree**, not a
table.

**Interaction model**

| Route                     | Surface                                                                                   |
| ------------------------- | ----------------------------------------------------------------------------------------- |
| `/policy`                 | applications rail _(paginated)_ → **permission tree** grouped app → category → permission |
| `/policy/[permissionKey]` | endpoint detail + three tabs: **Dependencies** · **Version history** · **Change log**     |

Model it on `docs/backend/policy_engine/policy_engine_flows.md` — the backend's
own worked example, and the file `FRONTEND_README.md` §7 points at.

### The route param has dots in it

`permission_key` (`authenticate.user.delete`) is captured as a **single URL
segment**, and **§7 says to send the raw dotted form** — it must not be
`encodeURIComponent`'d into the API path.

### The tree is not the inventory

> `policy_engine` §7: _"a registered endpoint with no category mapping is
> **silently absent** from this tree, though it still exists in the registry."_
>
> So the tree is a **curated** surface and its count can legitimately be below
> the registry's 130. **Never present it as the endpoint inventory.** A total, if
> shown, comes from `registry_export.json`.

`?include_inactive=true` adds retired permissions and deprecated categories;
**by default every node has `is_active: true`**, so a status column is only
meaningful with the flag on.

### Dependencies — the direction is the point

| Field      | Means                              | Label             |
| ---------- | ---------------------------------- | ----------------- |
| `forward`  | what this endpoint **requires**    | **"This needs"**  |
| `backward` | what **breaks if it were removed** | **"Would break"** |

§7: _"A UI revoking a permission should warn using `backward`."_ Labelled in
those words — "forward/backward" tells the reader nothing.

**The response is an object, not an array** — `{ forward, backward }` — so it
renders as two separately-labelled sections, never one list.

### `requires_superadmin` — the join

> **The policy API does not expose it.** `PolicyEndpoint` carries `risk_level`,
> `is_internal`, `is_dependency_root` and the six retirement fields, but **not
> `requires_superadmin`**; `PermissionTreeNode` carries `is_sensitive`, a
> different field. The flag lives **only** in the committed
> `registry_export.json` (Q37).
>
> **YELLOW win:** join through `lib/superadmin.ts`, which already loads it. This
> screen becomes the one place the superadmin-only set is **discoverable by a
> human** — and it does so from a local file, not a response field.

### The sentence this screen exists to carry

> **Every one of the 130 endpoints has a permission key, and no view consults
> one.** The registry _describes_ the permission surface; it does not gate
> requests. A reader looking at a tree of enforced-looking permissions needs
> telling that **none of them is enforced yet** (Q1) — and this is the screen
> where that is most conspicuous.

### Columns / node content

**Tree node**: `key` `KeyIcon` → `label` → `operation` → **`risk_level`**
`WarningIcon` _(`critical`→**`red`**, `high`→`ink`, `medium`/`low`→`gray`)_ →
`is_sensitive` → **SA** _(from the join)_ → `dependencies` count.

**Version history**: `version` → `http_method` → `route_pattern` →
`is_current` → `created_at`. **Most-recent-first, never deleted, exactly one
`is_current`** — which is **derived, not stored**.

**Change log**: `created_at` → `change_type` _(14 values)_ → `summary` →
`created_by_type` → `created_by_identifier` → `branch_name` →
`based_on_commit_sha`. **The only paginated sub-resource.**

`snapshot` is **opaque** — its keys are not contractually pinned. Rendered as a
raw JSON block, never a typed diff.

### Error → UI Behavior

| `error.code`        | HTTP | UI does                                                                                                                        |
| ------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------ |
| `NOT_FOUND`         | 404  | unknown `app_key`, or an unknown `permission_key` on **all four** sub-resources — they 404 rather than returning an empty list |
| `PERMISSION_DENIED` | 403  | authenticated but not staff                                                                                                    |

**There is no `VALIDATION_ERROR` path at all** — the module accepts no input, and
`error.details` is always `{}`.

### Permissions · Post-success Navigation

Any `is_staff`. **Read-only** — nothing to navigate after.

---

## Module: `overview` `[NOT_CONTAINED]`

**Type**: `[NOT_CONTAINED]` · **Route**: `/` ·
**Contract**: every digest — it composes hooks the other modules own
**Description**: Is the store healthy right now, and what needs a human?

### Page Content

Built **last**, because every figure is a count taken from a list that must
already exist.

> **There is no analytics endpoint.** Every tile is **`meta.count` on a filtered
> query with `?page_size=1`** — ask for one row, read the count. **Never fetch
> full pages to count rows.**

`DESIGN.md` 5C: a dashboard is **an operational signal board, not a wall of
charts.** Exceptions outrank trends.

| Region               | Content                                                                            | Source                                                                                  |
| -------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| **Stat tiles**       | Orders needing action                                                              | `?status=pending` + `confirmed` + `processing`, three counts summed                     |
|                      | Unpaid or partial order value                                                      | `?payment_status=unpaid` and `partial` counts _(**value** needs page data — see below)_ |
|                      | Low-stock variants                                                                 | `variants/low-stock/` count                                                             |
|                      | Reviews waiting                                                                    | `admin/reviews/?status=pending` count                                                   |
| **`BitColumns`**     | Orders per day over the window                                                     | `placed_at` across a page of the queue                                                  |
| **Exception strips** | Low stock → `/catalogue/stock` · Moderation → `/reviews` · Recent audit → `/audit` | the first rows of each                                                                  |

> **"Unpaid or partial order value" is a count, not a sum, unless a page is
> fetched.** `meta.count` gives how many, never how much. The tile shows the
> **count** with the honest label _"orders unpaid or part-paid"_; a rupee total
> would need every matching order fetched and summed client-side, which is the
> pattern this section forbids. **RED** if the shop wants the figure — a backend
> aggregate is the answer (recorded, not worked around).

**This is where the one expressive moment goes** (`design-system.md` §1.4), and
nowhere else. The CRUD tables stay efficient and quiet.

`MaybeLink` for any strip whose route is not built yet — it renders as text
rather than a dead link.

### Data freshness is shown

`DESIGN.md` Part 3, **Truth**. These are counts taken at a moment, from **four
separate queries that do not agree with each other to the second**. The page
states when it was read and offers a refresh — acting confidently on a lie is
worse than acting slowly on the truth.

### UI States

| State                        | UI behavior                                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------------------ |
| Loading                      | **skeletons shaped like the tiles and strips**, independently — one slow query must not blank the page |
| Empty _(a fresh shop)_       | _"Nothing needs attention."_ Not a blank grid, and not zeros dressed as data                           |
| Request-failed _(one query)_ | **that tile** shows an inline retry; the others render. Four independent queries fail independently    |
| Request-failed _(all)_       | one inline failure with a retry                                                                        |

### Permissions · Post-success Navigation

Any `is_staff`. **Read-only** — every element is a figure or a deep link.

---

## Open questions carried into the build

All 42 live in `docs/backend/_project/OPEN-QUESTIONS.md`. **None is resolved by
guessing**, and each UI position taken in their absence is marked there so an
answer overturns one decision rather than a screen.

The six that shape a surface in this document — and their fallbacks — are in
**Surviving RED** above.

## Definition of done, per module

1. Every UI state in its table renders — **not just the happy path**.
2. Every documented `error.code` for its domain is handled by code, **not by the
   global fallback**.
3. `ModuleErrorBoundary` with `resetKeys`.
4. Its `docs/AI.md` written in the same phase.
5. Its **`COVERAGE.md` rows filled** in the same commit — a `—` surviving its own
   phase is a gap to report.
6. `pnpm format && check-types && lint` clean.
7. `.todo/implementation-admin.md` boxes ticked as each step lands.
