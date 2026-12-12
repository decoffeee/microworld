# AI Map — mwi-admin

## App purpose

The staff console for **Microworld**, a single-vendor tech store in Nepal. One
login per person who works there, and every surface the store is run from:
catalogue and taxonomy, stock, the storefront's editorial surfaces, campaign
deals, the company profile, account management, the audit log and backups.

**The rebuild (2026-12-10).** The store sells over WhatsApp, so the console was
cut to what that needs: orders, customers, reviews and the policy registry were
**removed**; the storefront's content (hero, collections, FAQ, blog, policy
pages), campaigns and backups were **added** against backend 0.4. The plan of
record is `docs/requirements/mwi-admin-rebuild.md`.

It sits over the Django/DRF backend documented under `docs/backend/`, digested
per domain in `docs/api-contracts/<domain>.md` — the digest is the authority on
shapes, codes and quirks. The storefront the same backend serves is a separate
app (`apps/mwi-web`) that shares no code with this one, deliberately: the two
use different token issuers, and a staff token on a customer endpoint is
refused.

The product's look is a near-monochrome **bit language** — dot-matrix figures,
mono labels, one red that means bad news, charts made of squares — set app-wide
by `config/theme/theme.mantine.ts` and `config/theme/bit.css`. It was cloned
wholesale from `apps/mojito-app`, structure and look, and **`mojito-app` itself
is never modified**. Nothing here is designed from scratch; the design phase was
deliberately skipped.

## The one thing to know first

**Everything is live.** There are no fixtures: every `<name>.api.ts` calls the
backend through `@/lib/api`. Before changing a module, read its digest in
`docs/api-contracts/` — the backend's change history there is what each screen
was built against (inventory 1.16, company 1.4, content, promotions,
authenticate 1.7.2, audit, backups).

**The rail is authority-aware.** `navigationFor(isSuperadmin)` drops
`/accounts` and `/backups` for an `admin` (`SUPERADMIN_ONLY` in
`admin-layout.navigation.ts`) — hidden, not disabled. A section left empty is
dropped whole. That is **not** the guard: each of those routes refuses on its
own, because a URL can be typed and only the route can say no.

The rail carries seventeen rows in six groups — Overview, Catalogue, Storefront,
Promotions, Store, Platform — and **a row is added in the same change as the
route it points at.** The command palette (`layouts/admin-layout/components`)
searches products, collections and campaigns and lists every destination.

## Read by task type

| Task                                                       | Read first                                  | Then inspect                                                                        |
| ---------------------------------------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------- |
| Change a module                                            | `docs/requirements/mwi-admin-rebuild.md`    | that module's `docs/AI.md`                                                          |
| Understand an endpoint                                     | `docs/api-contracts/<domain>.md`            | `docs/backend/<domain>/` — never the OpenAPI body                                   |
| Edit the sign-in                                           | `modules/core/auth/docs/AI.md`              | that module's files only                                                            |
| Edit an image, slug, markdown, schedule or reorder control | this file → Shared components → The editors | the component under `components/`, and `lib/{media,slug,nepal-time,positions}.ts`   |
| Edit the theme                                             | this file → Config, The admin ground        | `config/theme/theme.mantine.ts`, `config/theme/surface.ts`                          |
| Add a nav row                                              | this file → Routes                          | `layouts/admin-layout/*.navigation.ts` + `*.hooks.ts`                               |
| Add a module                                               | `.claude/CLAUDE.md` → Module Types          | `modules/`, `app/`                                                                  |
| Handle an API error                                        | the domain digest's error table             | the module's `*.hooks.ts`; global fallbacks in `lib/api.ts` and `app-providers.tsx` |
| Edit session state                                         | this file → State                           | `stores/authStore.ts`                                                               |
| Edit the wordmark                                          | this file → Shared components               | `admin-layout.tsx`, `brand-splash/`, auth `APP_MASTHEAD`                            |
| Edit visual design                                         | `.claude/DESIGN.md`                         | target component only                                                               |
| Edit a chart or a figure                                   | this file → Shared components               | `components/bit-*`, `config/theme/bit.css`, `lib/bit.ts`                            |

## Routes

`app/` files are re-exports only. No logic lives there.

Every route below is `app/(admin)/…` unless the Layout column says otherwise.

| Route                                      | Renders                                                     | Layout                                                                             |
| ------------------------------------------ | ----------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `/sign-in`                                 | `ModuleSignIn`                                              | `app/sign-in/` — no chrome, no gate                                                |
| `/reset-password`                          | `ModuleResetPassword`                                       | `app/reset-password/` — no gate; `Referrer-Policy: no-referrer` (`next.config.ts`) |
| `/force-password-change`                   | `ModuleForcePasswordChange`                                 | `app/(forced)/layout.tsx`                                                          |
| `/mfa-enroll`                              | `ModuleMfaEnroll`                                           | `app/(forced)/layout.tsx`                                                          |
| `/`                                        | `ModuleOverview`                                            | `app/(admin)/layout.tsx`                                                           |
| `/catalogue`                               | `ModuleTaxonomy`                                            | `app/(admin)/layout.tsx`                                                           |
| `/catalogue/products` ·`/new` ·`/[id]`     | `ModuleProducts` · `ModuleProductNew` · `ModuleProductEdit` | `app/(admin)/layout.tsx`                                                           |
| `/catalogue/stock` ·`/[variantId]`         | `ModuleStock` · `ModuleStockLedger`                         | `app/(admin)/layout.tsx`                                                           |
| `/storefront/hero`                         | `ModuleHero`                                                | `app/(admin)/layout.tsx`                                                           |
| `/storefront/browse`                       | `ModuleHomeBrowse`                                          | `app/(admin)/layout.tsx`                                                           |
| `/storefront/collections` ·`/new` ·`/[id]` | `modules/storefront/collections`                            | `app/(admin)/layout.tsx`                                                           |
| `/storefront/faq`                          | `ModuleFaq`                                                 | `app/(admin)/layout.tsx`                                                           |
| `/storefront/blog` ·`/new` ·`/[id]`        | `modules/storefront/blog`                                   | `app/(admin)/layout.tsx`                                                           |
| `/storefront/pages` ·`/new` ·`/[id]`       | `modules/storefront/policy-pages`                           | `app/(admin)/layout.tsx`                                                           |
| `/campaigns` ·`/[id]`                      | `modules/campaigns`                                         | `app/(admin)/layout.tsx`                                                           |
| `/company`                                 | `ModuleCompany`                                             | `app/(admin)/layout.tsx`                                                           |
| `/accounts` ·`/[id]`                       | `ModuleAccounts` · `ModuleAccountView` — superadmin only    | `app/(admin)/layout.tsx`                                                           |
| `/audit` ·`/[id]`                          | `ModuleAudit` · `ModuleAuditView`                           | `app/(admin)/layout.tsx`                                                           |
| `/backups`                                 | `ModuleBackups` — superadmin only                           | `app/(admin)/layout.tsx`                                                           |
| `/security`                                | `ModuleSecurity`                                            | `app/(admin)/layout.tsx`                                                           |

The storefront, campaign and backup page exports are named in each module's own
`docs/AI.md`; open the `app/` file for the exact import.

`app/(admin)/loading.tsx` re-exports `BrandSplash` as the segment's Suspense
fallback. It is a re-export like every other file in `app/`.

`(admin)` is a route group, so it adds a layout without adding a URL segment.
**Everything placed inside it is behind the auth gate** — that is the whole
reason the group exists. A new signed-in page goes in there; a new pre-auth page
goes beside `sign-in/`.

`(forced)` is the second route group, and it exists because `LayoutAdmin`
redirects **to** those two routes — a route inside the gate that the gate sends
you to is a loop. They cannot be ungated either: without a token there is no
account to change a password on. So they get their own guard, and they render on
the pre-auth door rather than inside the admin chrome, because a rail full of
links the operator may not follow is a lie about where they are.

> **There is no `/forgot-password` route.** "Forgot password?" on the sign-in
> form opens `ForgotPasswordModal` (`POST password/reset/`, always the same
> answer); the emailed link lands on `/reset-password#token=…`. A link is only
> sent to a **verified** email, and verifying one needs `/verify-email`, which
> this app does not have — see `modules/core/auth/docs/AI.md`. There is no
> `/mfa-challenge` either — a one-call login is valid, so the challenge (code or
> backup code) is a step revealed in place.

## Layouts

| Layout         | Path                    | Job                                                 |
| -------------- | ----------------------- | --------------------------------------------------- |
| `LayoutRoot`   | `layouts/root-layout`   | The `<html>` document. Server Component.            |
| `LayoutAdmin`  | `layouts/admin-layout`  | `AdminShell` chrome **and the auth gate**. Client.  |
| `LayoutForced` | `layouts/forced-layout` | The two forced gates, on the pre-auth door. Client. |

The `"use client"` boundary is `layouts/root-layout/components/app-providers` —
it also imports `@/lib/api` for its boot-time side effect (the API client and the
mutation notification defaults), which is why that import looks unused.

**Three layouts, three questions. Do not add a fourth.**

| Layout         | Guards       | Order                                                                               |
| -------------- | ------------ | ----------------------------------------------------------------------------------- |
| `LayoutRoot`   | the document | —                                                                                   |
| `LayoutAdmin`  | `(admin)`    | restore → no token? `/sign-in` → forced flag? that gate → render                    |
| `LayoutForced` | `(forced)`   | restore → no token? `/sign-in` → `landingFor(user) !== pathname`? go there → render |

**`landingFor(user)` is the single source of the gate order**, shared by the
door, the admin gate and the forced gate — so none of them can disagree.
Password change comes before MFA because §7 says so: the change revokes every
session, so it has to happen before the thing that does not.

Redirects run in an **effect** with `BrandSplash` rendered meanwhile.
Redirecting during render is a React error, and rendering the chrome for one
frame shows a signed-out person the admin surface.

**Boot-time restore.** `useSessionRestore` makes one `POST /auth/refresh/` on a
cold load; in production the credential is an HttpOnly cookie the browser sends
itself, so a session is recovered without the app ever holding a secret.
`authStore.restore` is a three-state (`idle`/`pending`/`settled`) because the
gate needs a third answer a boolean cannot give: _not yet_. Without it, every
reload bounces a signed-in operator to the door.

## Modules

Every module's type is fixed in `docs/requirements/mwi-admin-rebuild.md`.

| Module       | Path                              | Type           | Route                                                                  | Module AI map                                |
| ------------ | --------------------------------- | -------------- | ---------------------------------------------------------------------- | -------------------------------------------- |
| Auth         | `modules/core/auth`               | `[CUSTOM]`     | `/sign-in`, `/reset-password`, `/force-password-change`, `/mfa-enroll` | `modules/core/auth/docs/AI.md`               |
| Security     | `modules/core/security`           | `[CUSTOM]`     | `/security`                                                            | `modules/core/security/docs/AI.md`           |
| Overview     | `modules/overview`                | `[CUSTOM]`     | `/`                                                                    | `modules/overview/docs/AI.md`                |
| Taxonomy     | `modules/catalogue/taxonomy`      | `[CUSTOM]`     | `/catalogue`                                                           | `modules/catalogue/taxonomy/docs/AI.md`      |
| Products     | `modules/catalogue/products`      | `[MULTI_PAGE]` | `/catalogue/products` ·`/new` ·`/[id]`                                 | `modules/catalogue/products/docs/AI.md`      |
| Stock        | `modules/catalogue/stock`         | `[MULTI_PAGE]` | `/catalogue/stock` ·`/[variantId]`                                     | `modules/catalogue/stock/docs/AI.md`         |
| Hero         | `modules/storefront/hero`         | `[CUSTOM]`     | `/storefront/hero`                                                     | `modules/storefront/hero/docs/AI.md`         |
| Home browse  | `modules/storefront/home-browse`  | `[CONTAINED]`  | `/storefront/browse`                                                   | `modules/storefront/home-browse/docs/AI.md`  |
| Collections  | `modules/storefront/collections`  | `[MULTI_PAGE]` | `/storefront/collections` ·`/new` ·`/[id]`                             | `modules/storefront/collections/docs/AI.md`  |
| FAQ          | `modules/storefront/faq`          | `[CUSTOM]`     | `/storefront/faq`                                                      | `modules/storefront/faq/docs/AI.md`          |
| Blog         | `modules/storefront/blog`         | `[MULTI_PAGE]` | `/storefront/blog` ·`/new` ·`/[id]`                                    | `modules/storefront/blog/docs/AI.md`         |
| Policy pages | `modules/storefront/policy-pages` | `[MULTI_PAGE]` | `/storefront/pages` ·`/new` ·`/[id]`                                   | `modules/storefront/policy-pages/docs/AI.md` |
| Campaigns    | `modules/campaigns`               | `[MULTI_PAGE]` | `/campaigns` ·`/[id]`                                                  | `modules/campaigns/docs/AI.md`               |
| Company      | `modules/company`                 | `[CUSTOM]`     | `/company`                                                             | `modules/company/docs/AI.md`                 |
| Accounts     | `modules/accounts`                | `[MULTI_PAGE]` | `/accounts` ·`/[id]` — **superadmin only**                             | `modules/accounts/docs/AI.md`                |
| Audit        | `modules/audit`                   | `[MULTI_PAGE]` | `/audit` ·`/[id]`                                                      | `modules/audit/docs/AI.md`                   |
| Backups      | `modules/backups`                 | `[CONTAINED]`  | `/backups` — **superadmin only**                                       | `modules/backups/docs/AI.md`                 |

`modules/catalogue/` and `modules/storefront/` carry group barrels because
several modules nest under each. Top-level modules (`company`, `accounts`, `audit`, …)
are imported by their routes directly — there is no `modules/index.ts`, and adding
one would be a second place for the same fact to go stale.

**The folder is `taxonomy`; the navigation says "Structure".** Nobody behind a
counter says taxonomy. The code keeps the domain's word and the operator gets theirs.

`ModuleOverview` is **catalogue health**: four tiles (products, stock, live
deals, storefront) and a "Needs attention" strip — campaigns ending within 48
hours, collections showing nothing, hidden hero slides. Every figure is
`meta.count` on a filtered list with `?page_size=1`, because the backend has no
analytics endpoint; it composes sibling modules' `list*` functions through their
barrels and owns no endpoint of its own.

## Authority model

**Two tiers, and `superadmin` is not a superset of `admin`.**

- **`superadmin`** — the store owner. Account management, backups and the
  structural catalogue deletes. Does not run day-to-day operations.
- **`admin`** — everyone who works in the store. Full authority over catalogue,
  stock, the storefront's content, campaigns and the company profile. Manages no
  accounts and deletes no structural catalogue records.

The eight superadmin-only deletes are read from `requires_superadmin` in
`docs/backend/_project/registry_export.json` — **never hardcoded**. A control an
`admin` cannot use is **hidden, not merely 403'd**; `lib/superadmin.ts` owns that
call.

A third tier, `staff`, was removed from the backend on 2026-08-18. Historical
audit rows may still carry `actor_type: "staff"`. **Render it, never offer it.**

## Shared components

`components/` at the app root holds components used by **more than one** layout
or module. A component used in exactly one module belongs in that module's own
`components/` folder instead.

### The chrome

| Component           | Path                              | Used by                                                                                                                                                              |
| ------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BrandSplash`       | `components/brand-splash/`        | the auth gate in `admin-layout` while the session is checked, and `app/(admin)/loading.tsx` as Next's Suspense fallback                                              |
| `ColorSchemeToggle` | `components/color-scheme-toggle/` | the auth door's header band, via `AuthShell`'s `headerAction`. `AdminShell` carries its own toggle as a user-menu row, so the signed-in chrome does not use this one |

There is no logo graphic. The brand is the text wordmark `microworld.np`: the
navbar brand in `admin-layout.tsx` (`mw` on the collapsed rail), `BrandSplash`,
and the auth door's lockup via `APP_MASTHEAD` in `modules/core/auth/auth.constants.ts`.

### The bit language

The drawing language every reporting surface is built from. All of it is
exported from `@/components`.

| Component                | Path                          | What it is                                                                                                                                            |
| ------------------------ | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Figure`                 | `components/bit-type/`        | a number in the dot-matrix face. Sized by its caller — there is no theme step for a 7rem hero figure                                                  |
| `Mono`                   | `components/bit-type/`        | a value or label that has to line up column-wise                                                                                                      |
| `Eyebrow`                | `components/bit-type/`        | the small uppercase label over or beside a thing. `component="h2"` when it is also a heading in the outline                                           |
| `Heading`                | `components/bit-type/`        | a region's title, `h2` by default. `SectionHeading` is the usual way to reach it                                                                      |
| `Caption`                | `components/bit-type/`        | one sentence of context, in the body face, quietly                                                                                                    |
| `SectionHeading`         | `components/section-heading/` | the line a region opens with: `Heading` left, `Eyebrow` right for the unit, the window or a legend                                                    |
| `StatTile` / `StatTiles` | `components/stat-tile/`       | a row of evenly weighted figures, each a label, a figure and one line of context. `voice="mono"` for a value that is not a number — a ratio, an age   |
| `Pill`                   | `components/pill/`            | a mono uppercase capsule. A `<button>` when it does something, a `<span>` when it says something — never both                                         |
| `MaybeLink`              | `components/maybe-link/`      | a link whose route may not exist yet; renders its label as text until the `*_HREF` constant is set                                                    |
| `Delta`                  | `components/delta/`           | a movement: direction glyph plus mono number. Red only when the movement is bad news — the signed `quantity` on a stock ledger row is its Phase 4 job |
| `BitSpark`               | `components/bit-spark/`       | a sparkline as a trail of 2px cells                                                                                                                   |
| `BitSplit`               | `components/bit-split/`       | three ordered parts of a whole, as a row of cells. **No call site yet** — see the component's own note                                                |
| `StepChart`              | `components/step-chart/`      | a time series in horizontal and vertical steps, never curves                                                                                          |
| `DottedBaseline`         | `components/dotted-baseline/` | every chart's baseline: a run of 2px cells inside a parent `<svg>`                                                                                    |

Their geometry is `lib/bit.ts` and their number formatting is `lib/format.ts`.
Neither touches the DOM, and neither belongs to a module.

The type voices are **components, not classes** — a class cannot be put on a
Mantine component here. `<Eyebrow component="dt">` is what that rule looks like
in practice.

### The editors

Built for the rebuild and shared by catalogue, storefront, campaigns and
company. Reach for these before writing a module-local copy.

| Component                         | Path                                                       | What it is                                                                                                                                            |
| --------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AuthedImage`                     | `components/authed-image/`                                 | an `<img>` for a root-relative, versioned media URL (`?v=`), resolved through `toApiPath`                                                             |
| `MediaSlot`                       | `components/media-slot/`                                   | one image slot: preview, upload (one file per request), remove (sends JSON `null`)                                                                    |
| `SlugField`                       | `components/slug-field/`                                   | a slug input with a "Use …" suggestion from the name; warns, never blocks, when a published record's slug changes                                     |
| `MarkdownEditor`                  | `components/markdown-editor/`                              | Mantine rich text editor over a Markdown form field (blog body); Markdown in, Markdown out                                                            |
| `MarkdownField`                   | `components/markdown-field/`                               | Write / Preview tabs; the server's refusals show on Preview                                                                                           |
| `WindowFields`                    | `components/window-fields/`                                | the shows-from / shows-until pair, in Nepal wall time (`+05:45`)                                                                                      |
| `LiveState`                       | `components/live-state/`                                   | the badge for a scheduled record: draft, scheduled, starting, live, not shown, ended; `useRefetchAtWindowEdges` re-reads the list at each window edge |
| `MoveButtons`                     | `components/move-buttons/`                                 | ↑ / ↓ reorder buttons, driven by `useMovePosition`                                                                                                    |
| `ProductPicker` / `VariantPicker` | `components/product-picker/`, `components/variant-picker/` | searchable selects over the inventory lists (2+ characters)                                                                                           |
| `QrCode`                          | `components/qr-code/`                                      | the MFA enrolment QR                                                                                                                                  |

Their helpers live in `lib/`:

| File                | Holds                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------ |
| `lib/media.ts`      | `toApiPath` — strips the `/api/v1` prefix from a media URL so it goes through the Axios instance       |
| `lib/slug.ts`       | `SLUG_PATTERN`, `SLUG_HINT`, `slugify`                                                                 |
| `lib/nepal-time.ts` | `toNepalWallTime` / `fromNepalWallTime` (+ `OrNull`) — content and promotions datetimes carry `+05:45` |
| `lib/positions.ts`  | `useMovePosition`, `planMove` — reorder by position, invalidating on failure                           |
| `lib/bs.ts`         | Bikram Sambat and Gregorian date formatting                                                            |
| `lib/money.ts`      | NPR formatting                                                                                         |

## State

| Concern          | Where                                                                          |
| ---------------- | ------------------------------------------------------------------------------ |
| Session + tokens | `stores/authStore.ts` (Zustand) — **in memory, no `persist`**                  |
| Boot restore     | `authStore.restore` + `useSessionRestore` — one `POST /auth/refresh/`          |
| Server data      | React Query — each module's `*.hooks.ts`                                       |
| List query state | `DataTableShell`'s own store — page, search, sort, filters, column preferences |
| Navbar collapsed | `AdminShell`, via `persistKey="mwi-admin"`                                     |

There is no Zustand store beyond the session. Everything else is server state
(React Query) or local to one component.

The auth store is **in memory only, deliberately** — no `persist`. A refresh
token in `localStorage` makes every XSS a permanent session theft. A reload
signing you out is the accepted trade; the answer when it stops being acceptable
is an HttpOnly cookie, not `localStorage`. In production the backend sets the
refresh token as an HttpOnly cookie and omits it from the body; in dev it is in
the body. **Both have to work.**

## Config

| File                            | Holds                                                                                                                                                                                                                                                                  |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config/theme/bit.css`          | The bit language's tokens on `:root`, with the dark block under `[data-mantine-color-scheme="dark"]`. Imported **once**, in `layouts/root-layout`.                                                                                                                     |
| `config/theme/colorScheme.ts`   | `DEFAULT_COLOR_SCHEME`. **Type-only** `@peppermint/ui` import, so a Server Component can read it.                                                                                                                                                                      |
| `config/theme/surface.ts`       | `ADMIN_SURFACE` / `DOT_GRID_SURFACE` — the grounds. Plain strings, no imports at all.                                                                                                                                                                                  |
| `config/theme/theme.mantine.ts` | `MICROWORLD_THEME` — the `ink` ramp, the re-cut `red`, pill controls. `"use client"`; imported by `AppProviders` **by path**, never from the barrel.                                                                                                                   |
| `lib/api.ts`                    | The app's single Axios instance, and the one response interceptor: a gate 403 (`AUTH_PASSWORD_CHANGE_REQUIRED` / `AUTH_MFA_ENROLLMENT_REQUIRED`) hard-navigates to that gate. Mutation defaults (incl. the `RATE_LIMIT_EXCEEDED` sentence) are in `app-providers.tsx`. |
| `next.config.ts`                | One header: `Referrer-Policy: no-referrer` on `/reset-password`.                                                                                                                                                                                                       |
| `.env.example` / `.env.local`   | `NEXT_PUBLIC_API_URL` — `lib/api.ts` throws at boot without it. The `/api/v1` root is part of it, so module paths are written relative (`/auth/...`).                                                                                                                  |

Do not put anything that _evaluates_ a Mantine value (`createTheme()`,
`Modal.extend()`) in `config/theme/` and read it from a Server Component:
`@peppermint/ui` is a `"use client"` module, so on the server its value exports
are client-reference proxies.

## Design docs

`.claude/DESIGN.md` is the doctrine; this app's direction is `docs/design/`:
`design-system.md` (every token, its home in code, the three colour jobs),
`motion-system.md` (three durations, reduced motion) and `DESIGN.md`
(personality, the doctrine as applied, the "no data" states).

**These came across with the clone and describe the bit language, which is what
this app kept.** They were written by `/sync-design` for the media-intelligence
product, so anything in them that names a media surface is describing a screen
that no longer exists — read them for the tokens and the laws, not the examples.
By the build plan's first locked decision there is no design phase here and no
`/sync-design` run: the look is inherited whole.

The identity itself lives in code: `config/theme/theme.mantine.ts` (the palette
and control shapes, merged over `peppermintTheme`), the three fonts in
`layouts/root-layout/root-layout.tsx` (`--font-doto`, `--font-mono`,
`--font-devanagari` — the last for the Devanagari in product names, addresses
and staff notes), the bit tokens in `config/theme/bit.css`, and the type voices
in `components/bit-type/`.

## The admin ground

`ADMIN_SURFACE` is passed to `AdminShell`'s `surface` prop by `admin-layout`. The
shell paints it on its root with the navbar and main region transparent over it,
so the paper runs unbroken behind the rail and the page instead of restarting at
their boundary.

It is a 14px dot grid on paper, both from tokens, and both schemes come from one
string: `light-dark()` wraps each **colour** inside the background shorthand, not
the whole value — `light-dark()` takes colours only, and wrapping the shorthand
drops the declaration. The reasoning is in `config/theme/surface.ts`.

The auth door does not use it. It has its own two-plane ground — a near-white or
near-black form column against a charcoal panel — and a texture under that would
be a third surface competing with the split.

## Do not do

- Do not scan the full app — the rule holds however small it is.
- Do not modify `apps/mojito-app`. This app was cloned from it; the original is
  a separate product and is never touched as a side effect of work here.
- Do not put logic in `app/`. Those files are re-exports — one named import and
  one `export default`, nothing else.
- Do not add a surface that is not in `docs/requirements/mwi-admin-rebuild.md`.
  Orders, customers, reviews, coupons, cart, checkout and wishlist were cut on
  purpose — do not bring one back as a side effect.
- Do not type a payload from `openapi.json`. Its bodies are generic; the
  authority is each domain's digest in `docs/api-contracts/`.
- Do not hardcode the superadmin-only set, the audit filter facets, or any other
  list the backend publishes as data. They grow.
- Do not render a control the signed-in tier cannot use. Hide it.
- Do not **call** a `@peppermint/ui` helper (`rem()`, `createTheme()`) from a
  component that renders on the server — `BrandSplash` does not, deliberately.
  The package is `"use client"`, so on the server its value exports are
  client-reference proxies and calling one fails the build. Render its
  components freely; read its functions never. `fz="xl"` instead of `rem(20)` is
  what that rule looks like in practice.
- Do not add a second auth gate. `LayoutAdmin` owns it.
- Do not import from `@mantine/*` or `@peppermint/api-client` — ESLint blocks
  both. Mantine comes through `@peppermint/ui`, the Axios instance through
  `@/lib/api`.
- Do not add `persist` to `authStore`. Read the reason in that file first.
- Do not surface a server's reason for a failed sign-in. One sentence,
  `SIGN_IN_REFUSAL`, for every cause — except the two rejections that arrive
  _after_ the password was accepted (the device ceiling, a bad code), which name
  themselves because doing so reveals nothing. `signInRefusalFor` owns the table.
- Do not convert `useSignIn` to `useAppMutation`. It notifies on every
  rejection, and `AUTH_MFA_REQUIRED` is a protocol step, not a failure — a red
  toast there tells the operator they got something wrong when they did not.
- Do not render disabled inputs for a value the API cannot change. On
  `/security`, username and email are text plus a sentence; only display name,
  full name and phone (`PATCH me`) are inputs.
- Do not say "Saved" after an email edit without saying it is pending. An email
  is held in `pending_email` until its link is opened (authenticate 1.6.0).
- Do not keep backup codes or a reset token anywhere but component state — no
  storage, no query cache, no URL.
- Do not build a status or `revoked_reason` column on a session list. Both
  endpoints return active sessions only, so each would hold one constant value
  and imply a history that is not there.
- Do not hand-roll an image slot, slug input, markdown editor, schedule pair
  or reorder control in a module. The editors under `components/` own them.
- Do not point `TERMS_HREF` / `PRIVACY_HREF` at a route that does not exist. They
  are `undefined` on purpose and `LegalNote` renders names instead of links.
- Do not export `MICROWORLD_THEME` from the `config/theme` barrel, and do not
  import it from a Server Component. It evaluates Mantine values at module scope.
- Do not write `light-dark()` inside a `.module.css`. The CSS pipeline lowers it
  into fallback variables nothing defines and the token comes out invalid; switch
  on `[data-mantine-color-scheme="dark"]` instead. Inline styles and
  `surface.ts` are unaffected — the browser resolves those natively.
- Do not add a chart library. The charts are squares on purpose.
- Do not define a `--bit-*` token anywhere but `config/theme/bit.css`, and do not
  import that file a second time. A token defined per module is a token that
  resolves to nothing the first time its component is reused somewhere else.
- Do not put a type voice back into a `.module.css`. `Figure` / `Mono` /
  `Eyebrow` / `Heading` / `Caption` are components for a reason.
