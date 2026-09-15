# AI Map — mwi-admin

## App purpose

The staff console for **Microworld**, a single-vendor tech store in Nepal. One
login per person who works there, and every surface the store is run from:
catalogue and taxonomy, stock, the order queue, customers, review moderation,
the company profile, account management, the audit log, and the policy registry.

It sits over a Django/DRF backend that is **fully documented and fully built**
— 130 registered endpoints, 94 of which belong to this app. The storefront the
same backend serves is a separate app (`apps/mwi-web`) that shares no code with
this one, deliberately: the two use different token issuers, and a staff token
on a customer endpoint is refused.

The product's look is a near-monochrome **bit language** — dot-matrix figures,
mono labels, one red that means bad news, charts made of squares — set app-wide
by `config/theme/theme.mantine.ts` and `config/theme/bit.css`. It was cloned
wholesale from `apps/mojito-app`, structure and look, and **`mojito-app` itself
is never modified**. Nothing here is designed from scratch; the design phase was
deliberately skipped.

## The one thing to know first

**The build is in progress, and it is fixtures-first.** The plan of record is
`.todo/implementation-admin.md` at the repo root — ten phases, with the live
backend cutover as Phase 10. Read it before adding a surface: it already names
every screen, every endpoint, and every backend quirk each screen has to absorb.

Until that cutover, **every module ships a `<name>.api.ts` with the real
function signatures and stubbed bodies, plus a `<name>.fixtures.ts` that stands
in for the server.** Nothing above the `.api.ts` file knows the data is
fabricated. Going live is: swap each body for its `api.*` call (the snippet is
in that file's docblock) and delete the fixture file **in the same commit**.

`lib/api.ts` is fully configured regardless and calls nothing yet.

### What exists today

**Phases 0–9.** The scaffold, the contract intake, identity, the catalogue's
structure, products and stock, the order queue, customer oversight and review
moderation, the four governance surfaces — the company profile, staff accounts,
the audit log and the policy registry — the landing dashboard, and the chrome:
an authority-aware rail and a command palette over products, orders and
customers.

**Every one of the 94 endpoints this app owns now has a screen behind it.**
`docs/backend/_project/COVERAGE.md` has no unmapped rows left. The dashboard and the chrome are built. **What remains is only the live
cutover (Phase 10)**, and it is blocked on its stated precondition: a reachable
backend and a bootstrapped superadmin. Until then every module is
fixtures-first — `<name>.api.ts` carries the real signatures and the real
`api.*` call in each docblock, `<name>.fixtures.ts` stands in for the server,
and nothing above the seam knows the difference.

Identity is built against the real `authenticate` contract: `device_id`, the
in-place MFA step, both forced gates, boot-time session restore, and
`/security`. Four fixture accounts exercise every path — `admin`, `newbie`
(forced password change), `owner` (superadmin with MFA), `crowded` (device
limit); the code is `000000`.

`/` is still a placeholder — the dashboard is Phase 8, because every figure on
it is a count taken from a list that does not exist yet.

`/catalogue` is the taxonomy — six `inventory` resources in four tabs, with a
depth-3 category tree and a product-type master-detail. It is the phase
everything else in the catalogue depends on.

Customer oversight is **read-only by contract** — there is no admin edit of a
profile, and no admin view of a customer's wishlist or reviews (`customers` §9).
The only writes are block and restore.

**The rail is authority-aware from Phase 7 on.** `navigationFor(isSuperadmin)`
drops `/accounts` for an `admin` — hidden, not disabled, because a greyed row
nobody can open advertises a room they are locked out of. A section left empty
is dropped whole. That is **not** the guard: both accounts routes refuse on
their own, because a URL can be typed and only the route can say no.

The navigation rail carries thirteen rows in five groups, and **a row is added in
the same phase as the route it points at.** A rail listing eleven sections where five of them 404
teaches the operator that the navigation lies.

## Read by task type

| Task                     | Read first                           | Then inspect                                               |
| ------------------------ | ------------------------------------ | ---------------------------------------------------------- |
| Build the next phase     | `.todo/implementation-admin.md`      | the phase's own section, top to bottom                     |
| Understand an endpoint   | `docs/backend/<domain>/`             | that domain's `INTEGRATION.md` §4 — never the OpenAPI body |
| Edit the sign-in         | `modules/core/auth/docs/AI.md`       | that module's files only                                   |
| Edit the theme           | this file → Config, The admin ground | `config/theme/theme.mantine.ts`, `config/theme/surface.ts` |
| Add a nav row            | this file → Routes                   | `layouts/admin-layout/*.navigation.ts` + `*.hooks.ts`      |
| Add a module             | `.claude/CLAUDE.md` → Module Types   | `modules/`, `app/`                                         |
| Wire the real API        | the section above                    | the module's `*.api.ts`, `lib/api.ts`                      |
| Edit session state       | this file → State                    | `stores/authStore.ts`                                      |
| Edit the logo            | this file → Shared components        | `components/microworld-mark/` — it serves two surfaces     |
| Edit visual design       | `.claude/DESIGN.md`                  | target component only                                      |
| Edit a chart or a figure | this file → Shared components        | `components/bit-*`, `config/theme/bit.css`, `lib/bit.ts`   |

## Routes

`app/` files are re-exports only. No logic lives there. **The table grows as
phases land** — see `.todo/implementation-admin.md` for the routes each phase
adds and the screen inventory the backend published.

Every route below is `app/(admin)/…` unless the Layout column says otherwise.

| Route                          | Renders                     | Layout                              |
| ------------------------------ | --------------------------- | ----------------------------------- |
| `/sign-in`                     | `ModuleSignIn`              | `app/sign-in/` — no chrome, no gate |
| `/force-password-change`       | `ModuleForcePasswordChange` | `app/(forced)/layout.tsx`           |
| `/mfa-enroll`                  | `ModuleMfaEnroll`           | `app/(forced)/layout.tsx`           |
| `/`                            | `ModuleOverview`            | `app/(admin)/layout.tsx`            |
| `/catalogue`                   | `ModuleTaxonomy`            | `app/(admin)/layout.tsx`            |
| `/catalogue/products`          | `ModuleProducts`            | `app/(admin)/layout.tsx`            |
| `/catalogue/products/new`      | `ModuleProductNew`          | `app/(admin)/layout.tsx`            |
| `/catalogue/products/[id]`     | `ModuleProductEdit`         | `app/(admin)/layout.tsx`            |
| `/catalogue/stock`             | `ModuleStock`               | `app/(admin)/layout.tsx`            |
| `/catalogue/stock/[variantId]` | `ModuleStockLedger`         | `app/(admin)/layout.tsx`            |
| `/orders`                      | `ModuleOrders`              | `app/(admin)/layout.tsx`            |
| `/orders/new`                  | `ModuleOrderNew`            | `app/(admin)/layout.tsx`            |
| `/orders/[id]`                 | `ModuleOrderView`           | `app/(admin)/layout.tsx`            |
| `/customers`                   | `ModuleCustomers`           | `app/(admin)/layout.tsx`            |
| `/customers/[id]`              | `ModuleCustomerView`        | `app/(admin)/layout.tsx`            |
| `/reviews`                     | `ModuleReviews`             | `app/(admin)/layout.tsx`            |
| `/company`                     | `ModuleCompany`             | `app/(admin)/layout.tsx`            |
| `/accounts`                    | `ModuleAccounts`            | `app/(admin)/layout.tsx`            |
| `/accounts/[id]`               | `ModuleAccountView`         | `app/(admin)/layout.tsx`            |
| `/audit`                       | `ModuleAudit`               | `app/(admin)/layout.tsx`            |
| `/audit/[id]`                  | `ModuleAuditView`           | `app/(admin)/layout.tsx`            |
| `/policy`                      | `ModulePolicy`              | `app/(admin)/layout.tsx`            |
| `/policy/[permissionKey]`      | `ModulePolicyDetail`        | `app/(admin)/layout.tsx`            |
| `/security`                    | `ModuleSecurity`            | `app/(admin)/layout.tsx`            |

**`/orders` reads `?q=` off the address** and seeds the search box with it, because
there is no per-customer order endpoint — the customer profile's "orders by this
customer" link is this queue filtered by their email. It is the only route in the
app that reads a query parameter.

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

> **`/forgot-password` was deleted, not rewritten.** `authenticate` §1 publishes
> no self-service reset, so the route promised an email nothing sends. A whole
> route for one sentence is furniture; the sentence sits under the sign-in button
> and names who can help. There is no `/mfa-challenge` either — a one-call login
> is valid, so the challenge is a step revealed in place.

## Layouts

| Layout        | Path                   | Job                                                |
| ------------- | ---------------------- | -------------------------------------------------- |
| `LayoutRoot`  | `layouts/root-layout`  | The `<html>` document. Server Component.           |
| `LayoutAdmin` | `layouts/admin-layout` | `AdminShell` chrome **and the auth gate**. Client. |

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

**The table grows as phases land.** Every module's type is fixed in
`.todo/implementation-admin.md` before it is built.

| Module    | Path                         | Type              | Route                                               | Module AI map                           |
| --------- | ---------------------------- | ----------------- | --------------------------------------------------- | --------------------------------------- |
| Auth      | `modules/core/auth`          | `[CUSTOM]`        | `/sign-in`, `/force-password-change`, `/mfa-enroll` | `modules/core/auth/docs/AI.md`          |
| Security  | `modules/core/security`      | `[CUSTOM]`        | `/security`                                         | `modules/core/security/docs/AI.md`      |
| Taxonomy  | `modules/catalogue/taxonomy` | `[CUSTOM]`        | `/catalogue`                                        | `modules/catalogue/taxonomy/docs/AI.md` |
| Products  | `modules/catalogue/products` | `[MULTI_PAGE]`    | `/catalogue/products` ·`/new` ·`/[id]`              | `modules/catalogue/products/docs/AI.md` |
| Stock     | `modules/catalogue/stock`    | `[MULTI_PAGE]`    | `/catalogue/stock` ·`/[variantId]`                  | `modules/catalogue/stock/docs/AI.md`    |
| Orders    | `modules/orders`             | `[MULTI_PAGE]`    | `/orders` ·`/new` ·`/[id]`                          | `modules/orders/docs/AI.md`             |
| Customers | `modules/customers`          | `[MULTI_PAGE]`    | `/customers` ·`/[id]`                               | `modules/customers/docs/AI.md`          |
| Reviews   | `modules/reviews`            | `[CONTAINED]`     | `/reviews`                                          | `modules/reviews/docs/AI.md`            |
| Company   | `modules/company`            | `[CUSTOM]`        | `/company`                                          | `modules/company/docs/AI.md`            |
| Accounts  | `modules/accounts`           | `[MULTI_PAGE]`    | `/accounts` ·`/[id]` — **superadmin only**          | `modules/accounts/docs/AI.md`           |
| Audit     | `modules/audit`              | `[MULTI_PAGE]`    | `/audit` ·`/[id]`                                   | `modules/audit/docs/AI.md`              |
| Policy    | `modules/policy`             | `[CUSTOM]`        | `/policy` ·`/[permissionKey]`                       | `modules/policy/docs/AI.md`             |
| Overview  | `modules/overview`           | `[NOT_CONTAINED]` | `/`                                                 | `modules/overview/docs/AI.md`           |

`modules/catalogue/` carries a group barrel (`modules/catalogue/index.ts`) because
three modules nest under it. `orders`, `customers` and `reviews` are top-level and
each route imports its module directly — there is no `modules/index.ts`, and adding
one would be a second place for the same fact to go stale.

**The folder is `taxonomy`; the navigation says "Structure".** Nobody behind a
counter says taxonomy. The code keeps the domain's word and the operator gets theirs.

`ModuleOverview` is **the real dashboard** as of Phase 8. Every figure on it is
`meta.count` on a filtered list query with `?page_size=1`, because the backend
has no analytics endpoint — which is why it was built last, after the lists it
counts. It composes the sibling modules' `list*` functions through their
barrels and owns no endpoint of its own, so the Phase 10 cutover needs no change
to it at all.

## Authority model

**Two tiers, and `superadmin` is not a superset of `admin`.**

- **`superadmin`** — the store owner. Account management and the eight
  structural catalogue deletes. Does not run day-to-day operations.
- **`admin`** — everyone who works in the store. Full authority over catalogue,
  stock, orders, customers, moderation and the company profile. Manages no
  accounts and deletes no structural catalogue records.

The eight superadmin-only deletes are read from `requires_superadmin` in
`docs/backend/_project/registry_export.json` — **never hardcoded**. A control an
`admin` cannot use is **hidden, not merely 403'd**; `lib/superadmin.ts` owns that
call (Phase 1c).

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
| `MicroworldMark`    | `components/microworld-mark/`     | the auth door's header lockup; `AdminShell`'s navbar brand, expanded and collapsed                                                                                   |

`MicroworldMark` is two inline SVG shapes in `currentColor` — a stroked ring and
a filled dot, no asset, nothing to load before the door paints, and the colour
set by whatever wraps it. It is decorative and `aria-hidden` unless given a
`title`, which only the collapsed navbar rail does, because there the glyph is
the only thing carrying the product name.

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
| `BitColumns`             | `components/bit-columns/`     | days of volume as stacked cells, one cell = N items, with the scale printed. **Its `DayVolume` shape is inherited and Phase 8 reshapes it**           |
| `StepChart`              | `components/step-chart/`      | a time series in horizontal and vertical steps, never curves                                                                                          |
| `DottedBaseline`         | `components/dotted-baseline/` | every chart's baseline: a run of 2px cells inside a parent `<svg>`                                                                                    |

Their geometry is `lib/bit.ts` and their number formatting is `lib/format.ts`.
Neither touches the DOM, and neither belongs to a module.

The type voices are **components, not classes** — a class cannot be put on a
Mantine component here. `<Eyebrow component="dt">` is what that rule looks like
in practice.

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

| File                            | Holds                                                                                                                                                 |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config/theme/bit.css`          | The bit language's tokens on `:root`, with the dark block under `[data-mantine-color-scheme="dark"]`. Imported **once**, in `layouts/root-layout`.    |
| `config/theme/colorScheme.ts`   | `DEFAULT_COLOR_SCHEME`. **Type-only** `@peppermint/ui` import, so a Server Component can read it.                                                     |
| `config/theme/surface.ts`       | `ADMIN_SURFACE` / `DOT_GRID_SURFACE` — the grounds. Plain strings, no imports at all.                                                                 |
| `config/theme/theme.mantine.ts` | `MICROWORLD_THEME` — the `ink` ramp, the re-cut `red`, pill controls. `"use client"`; imported by `AppProviders` **by path**, never from the barrel.  |
| `lib/api.ts`                    | The app's single Axios instance + mutation defaults.                                                                                                  |
| `.env.example` / `.env.local`   | `NEXT_PUBLIC_API_URL` — `lib/api.ts` throws at boot without it. The `/api/v1` root is part of it, so module paths are written relative (`/auth/...`). |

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
- Do not add a surface that is not in `.todo/implementation-admin.md`, and do not
  build one out of phase order. The catalogue is the heart of the system and
  everything downstream depends on it.
- Do not type a payload from `openapi.json`. Its bodies are generic; the
  authority is each domain's `INTEGRATION.md` §4.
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
- Do not render disabled inputs for a value the API cannot change. `/security`'s
  profile is text plus a sentence naming who _can_ change it, because there is
  no self-profile-edit endpoint at all.
- Do not build a status or `revoked_reason` column on a session list. Both
  endpoints return active sessions only, so each would hold one constant value
  and imply a history that is not there.
- Do not delete a `*.fixtures.ts` without swapping its `*.api.ts` bodies in the
  same commit — and for auth, without also deleting the credential line from the
  sign-in footer. Leave the legal note above it.
- Do not point `TERMS_HREF` / `PRIVACY_HREF` at a route that does not exist. They
  are `undefined` on purpose and `LegalNote` renders names instead of links.
- Do not fork the Microworld mark. One component, `@/components/microworld-mark`,
  serves the door and the navbar.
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
