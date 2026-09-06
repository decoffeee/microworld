# AI Map — mojito-app

## App purpose

A media-intelligence admin. Three surfaces are built and they close a loop: the
**Brief** (the daily synthesis for one watched subject, and the signed-in
landing page), **Stories** (one real-world event each, with every document
underneath), and **Watches** (the standing subjects and event windows the
collector runs on). Brief → story → items → the watch it came from → back to the
Brief.

The rail names eight more rows — signals, search, assessments, narratives,
predictions, entities, sources, coverage. None of those routes exist, and every
link to one renders as text until it does.

Behind all of it: a sign-in door and a password-reset request.

The product's look is a near-monochrome bit language — dot-matrix figures, mono
labels, one red that means bad news, a blue↔orange pair that means stance and
nothing else, charts made of squares — set app-wide by
`config/theme/theme.mantine.ts` and `config/theme/bit.css` and drawn in full on
the Brief.

Modelled on `apps/gunaso`, which is the fuller reference for every pattern here.
When a pattern below looks thin, read gunaso's version of the same file before
inventing a new one.

## The one thing to know first

**Every auth path is fixture-backed** — password, Google, Apple, and the reset
request. There is no auth API. `modules/core/auth/auth.api.ts` holds the real
function signatures with stubbed bodies; `auth.fixtures.ts` is the stand-in
server and holds the one credential that works (`admin` / `mojito`), which the
sign-in screen posts in its footer.

Going live is: swap the bodies in `auth.api.ts` for `api.post(...)` calls (the
snippets are in that file's docblocks), delete `auth.fixtures.ts`, and delete the
**credential line** from the sign-in footer. **Delete it in the same commit** —
a posted credential outliving the fixture is the failure worth guarding against.
The legal note above it stays; it is not part of the fixture.

`lib/api.ts` is fully configured regardless and calls nothing yet.

## Read by task type

| Task                     | Read first                           | Then inspect                                               |
| ------------------------ | ------------------------------------ | ---------------------------------------------------------- |
| Edit the sign-in         | `modules/core/auth/docs/AI.md`       | that module's files only                                   |
| Edit the Brief           | `modules/core/brief/docs/AI.md`      | that module's files only                                   |
| Edit Watches             | `modules/core/watches/docs/AI.md`    | that module's files only                                   |
| Edit Stories             | `modules/core/stories/docs/AI.md`    | that module's files only                                   |
| Edit the theme           | this file → Config, The admin ground | `config/theme/theme.mantine.ts`, `config/theme/surface.ts` |
| Add a nav row            | this file → Routes                   | `layouts/admin-layout/*.navigation.ts` + `*.hooks.ts`      |
| Add a module             | `.claude/CLAUDE.md` → Module Types   | `modules/core/index.ts`, `app/`                            |
| Wire the real API        | the section above                    | `modules/core/auth/auth.api.ts`, `lib/api.ts`              |
| Edit session state       | this file → State                    | `stores/authStore.ts`                                      |
| Edit the reset flow      | `modules/core/auth/docs/AI.md`       | that module's files only                                   |
| Edit the logo            | this file → Shared components        | `components/mojito-mark/` — it serves two surfaces         |
| Edit visual design       | `.claude/DESIGN.md`                  | target component only                                      |
| Edit a chart or a figure | this file → Shared components        | `components/bit-*`, `config/theme/bit.css`, `lib/bit.ts`   |

## Routes

`app/` files are re-exports only. No logic lives there.

| Route                | `app/` file                              | Renders                | Layout                         |
| -------------------- | ---------------------------------------- | ---------------------- | ------------------------------ |
| `/sign-in`           | `app/sign-in/page.tsx`                   | `ModuleSignIn`         | root only — no chrome, no gate |
| `/forgot-password`   | `app/forgot-password/page.tsx`           | `ModuleForgotPassword` | root only — no chrome, no gate |
| `/`                  | `app/(admin)/page.tsx`                   | `ModuleBrief`          | `app/(admin)/layout.tsx`       |
| `/stories`           | `app/(admin)/stories/page.tsx`           | `ModuleStories`        | same                           |
| `/stories/[id]`      | `app/(admin)/stories/[id]/page.tsx`      | `ModuleStoryView`      | same                           |
| `/watches`           | `app/(admin)/watches/page.tsx`           | `ModuleWatches`        | same                           |
| `/watches/new`       | `app/(admin)/watches/new/page.tsx`       | `ModuleWatchNew`       | same                           |
| `/watches/[id]`      | `app/(admin)/watches/[id]/page.tsx`      | `ModuleWatchView`      | same                           |
| `/watches/[id]/edit` | `app/(admin)/watches/[id]/edit/page.tsx` | `ModuleWatchEdit`      | same                           |

`app/(admin)/loading.tsx` re-exports `BrandSplash` as the segment's Suspense
fallback. It is a re-export like every other file in `app/`.

`(admin)` is a route group, so it adds a layout without adding a URL segment.
**Everything placed inside it is behind the auth gate** — that is the whole
reason the group exists. A new signed-in page goes in there; a new pre-auth page
goes beside `sign-in/`.

## Layouts

| Layout        | Path                   | Job                                                |
| ------------- | ---------------------- | -------------------------------------------------- |
| `LayoutRoot`  | `layouts/root-layout`  | The `<html>` document. Server Component.           |
| `LayoutAdmin` | `layouts/admin-layout` | `AdminShell` chrome **and the auth gate**. Client. |

The `"use client"` boundary is `layouts/root-layout/components/app-providers` —
it also imports `@/lib/api` for its boot-time side effect (the API client and the
mutation notification defaults), which is why that import looks unused.

**The gate lives in `admin-layout.tsx`, nowhere else.** No token → `router.replace("/sign-in")`
in an effect, with a spinner rendered meanwhile. Redirecting during render is a
React error, and rendering the chrome for one frame shows a signed-out person the
admin surface.

## Modules

| Module  | Path                   | Type                                            | Route                          | Module AI map                     |
| ------- | ---------------------- | ----------------------------------------------- | ------------------------------ | --------------------------------- |
| Auth    | `modules/core/auth`    | MultiPageModule                                 | `/sign-in`, `/forgot-password` | `modules/core/auth/docs/AI.md`    |
| Brief   | `modules/core/brief`   | ContainedModule (Not-Contained — reporting)     | `/`                            | `modules/core/brief/docs/AI.md`   |
| Watches | `modules/core/watches` | MultiPageModule (list, two forms, a detail)     | `/watches` ×4                  | `modules/core/watches/docs/AI.md` |
| Stories | `modules/core/stories` | MultiPageModule (list + a Not-Contained detail) | `/stories` ×2                  | `modules/core/stories/docs/AI.md` |

**The dependency runs one way: Stories imports `useWatchOptions` from Watches,
and Watches never imports Stories.** A story belongs to a watch; a watch does not
need to know what was made from it.

`modules/core/_shared/` is **not a module**. It holds the vocabulary all three
media modules speak — `media.types.ts` (tones, splits, source kinds, channels),
`sentiment.ts` (`netOf`, `toneOf`), `labels.ts` (the words for all of them) — and
`fixture-world.ts`, the one place the three fixture files agree on ids. It has no
barrel in `modules/core/index.ts` and is reached by path, so importing a shared
type never drags a module's components in behind it. `fixture-world.ts` is
deleted with the fixtures and must not be imported outside a `*.fixtures.ts`.

## Shared components

`components/` at the app root holds components used by **more than one** layout
or module. A component used in exactly one module belongs in that module's own
`components/` folder instead.

### The chrome

| Component           | Path                              | Used by                                                                                                                                                              |
| ------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BrandSplash`       | `components/brand-splash/`        | the auth gate in `admin-layout` while the session is checked, and `app/(admin)/loading.tsx` as Next's Suspense fallback                                              |
| `ColorSchemeToggle` | `components/color-scheme-toggle/` | the auth door's header band, via `AuthShell`'s `headerAction`. `AdminShell` carries its own toggle as a user-menu row, so the signed-in chrome does not use this one |
| `MojitoMark`        | `components/mojito-mark/`         | the auth door's header lockup and the brand panel watermark; `AdminShell`'s navbar brand, expanded and collapsed                                                     |

`MojitoMark` is one inline SVG path in `currentColor` — no asset, nothing to load
before the door paints, and the colour set by whatever wraps it. It is decorative
and `aria-hidden` unless given a `title`, which only the collapsed navbar rail
does, because there the glyph is the only thing carrying the product name.

### The bit language

The drawing language every reporting surface is built from. It was the Brief's
until a second and third module needed the same squares; nothing about it is
Brief-shaped now. All of it is exported from `@/components`.

| Component                | Path                          | What it is                                                                                                                                          |
| ------------------------ | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Figure`                 | `components/bit-type/`        | a number in the dot-matrix face. Sized by its caller — there is no theme step for a 7rem hero figure                                                |
| `Mono`                   | `components/bit-type/`        | a value or label that has to line up column-wise                                                                                                    |
| `Eyebrow`                | `components/bit-type/`        | the small uppercase label over or beside a thing. `component="h2"` when it is also a heading in the outline                                         |
| `Heading`                | `components/bit-type/`        | a region's title, `h2` by default. `SectionHeading` is the usual way to reach it                                                                    |
| `Caption`                | `components/bit-type/`        | one sentence of context, in the body face, quietly                                                                                                  |
| `SectionHeading`         | `components/section-heading/` | the line a region opens with: `Heading` left, `Eyebrow` right for the unit, the window or a legend                                                  |
| `StatTile` / `StatTiles` | `components/stat-tile/`       | a row of evenly weighted figures, each a label, a figure and one line of context. `voice="mono"` for a value that is not a number — a ratio, an age |
| `Pill`                   | `components/pill/`            | a mono uppercase capsule. A `<button>` when it does something, a `<span>` when it says something — never both                                       |
| `MaybeLink`              | `components/maybe-link/`      | a link whose route may not exist yet; renders its label as text until the `*_HREF` constant is set                                                  |
| `Delta`                  | `components/delta/`           | a movement: direction glyph plus mono number. Red only when the movement is bad news                                                                |
| `BitSpark`               | `components/bit-spark/`       | a sparkline as a trail of 2px cells, red for a net-negative subject                                                                                 |
| `BitSplit`               | `components/bit-split/`       | a sentiment split as a row of cells — red, grey, ink, left to right                                                                                 |
| `BitColumns`             | `components/bit-columns/`     | days of volume as stacked cells, one cell = N items, with the scale printed                                                                         |
| `StepChart`              | `components/step-chart/`      | a time series in horizontal and vertical steps, never curves                                                                                        |
| `DottedBaseline`         | `components/dotted-baseline/` | every chart's baseline: a run of 2px cells inside a parent `<svg>`                                                                                  |

Their geometry is `lib/bit.ts` and their number formatting is `lib/format.ts`.
Neither touches the DOM, and neither belongs to a module.

The type voices are **components, not classes**. A voice used to be a class in
`brief.module.css`; three modules read it now, and a class cannot be put on a
Mantine component here. `<Eyebrow component="dt">` is what that rule looks like
in practice.

## State

| Concern          | Where                                                                                   |
| ---------------- | --------------------------------------------------------------------------------------- |
| Session + tokens | `stores/authStore.ts` (Zustand)                                                         |
| Server data      | React Query — `auth.hooks.ts`, `brief.hooks.ts`, `watches.hooks.ts`, `stories.hooks.ts` |
| List query state | `DataTableShell`'s own store — page, search, sort, filters, column preferences          |
| Navbar collapsed | `AdminShell`, via `persistKey="mojito-admin"`                                           |

There is no Zustand store beyond the session. Everything else is server state
(React Query) or local to one component — the item filters on a story page are
`useState`, because they are one reader's view of one page and nothing else needs
them.

The auth store is **in memory only, deliberately** — no `persist`. A refresh
token in `localStorage` makes every XSS a permanent session theft. A reload
signing you out is the accepted trade; the answer when it stops being acceptable
is an HttpOnly cookie, not `localStorage`.

## Config

| File                            | Holds                                                                                                                                              |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config/theme/bit.css`          | The bit language's tokens on `:root`, with the dark block under `[data-mantine-color-scheme="dark"]`. Imported **once**, in `layouts/root-layout`. |
| `config/theme/colorScheme.ts`   | `DEFAULT_COLOR_SCHEME`. **Type-only** `@peppermint/ui` import, so a Server Component can read it.                                                  |
| `config/theme/surface.ts`       | `ADMIN_SURFACE` — the dot-grid paper behind the admin chrome. Plain strings, no imports at all.                                                    |
| `config/theme/theme.mantine.ts` | `MOJITO_THEME` — the `ink` ramp, the re-cut `red`, pill controls. `"use client"`; imported by `AppProviders` **by path**, never from the barrel.   |
| `lib/api.ts`                    | The app's single Axios instance + mutation defaults.                                                                                               |
| `.env.example` / `.env.local`   | `NEXT_PUBLIC_API_URL` — `lib/api.ts` throws at boot without it.                                                                                    |

Do not put anything that _evaluates_ a Mantine value (`createTheme()`,
`Modal.extend()`) in `config/theme/` and read it from a Server Component:
`@peppermint/ui` is a `"use client"` module, so on the server its value exports
are client-reference proxies.

## Design docs

`.claude/DESIGN.md` is the doctrine; this app's direction is `docs/design/`:
`design-system.md` (every token, its home in code, the three colour jobs and the
validated stance pair), `motion-system.md` (three durations, reduced motion) and
`DESIGN.md` (personality, the eleven Mintwater laws as doctrine, the five
"no data" states, the six screens). Repeated surfaces are `docs/patterns/`:
the context bar, the evidence drawer, the command palette, the quiet states.
All of it was written by `/sync-design mojito-app` on 2026-09-06 from the
Mintwater document set in the repo-root `docs/` and the confirmed direction
brief; re-run it when those change rather than editing by hand.

The identity itself lives in code: `config/theme/theme.mantine.ts` (the palette
and control shapes, merged over `peppermintTheme`), the three fonts in
`layouts/root-layout/root-layout.tsx` (`--font-doto`, `--font-mono`,
`--font-devanagari`), the bit tokens in `config/theme/bit.css`, and the type
voices in `components/bit-type/`. The original design source is the "Brief
Explorations" canvas, direction B.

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
- Do not import Stories from Watches. The dependency runs one way.
- Do not put logic in `app/`. Those six files are re-exports.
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
  `SIGN_IN_REFUSAL`, for every cause — and `PROVIDER_REFUSAL` for every provider
  failure, for the same reason one directory further out.
- Do not make the password-reset acknowledgement depend on whether the account
  exists. It needs no password to operate, which makes it the cheapest
  enumeration oracle in the app.
- Do not delete `auth.fixtures.ts` without also deleting the credential line from
  the sign-in footer — but leave the legal note above it.
- Do not point `TERMS_HREF` / `PRIVACY_HREF` at a route that does not exist. They
  are `undefined` on purpose and `LegalNote` renders names instead of links.
- Do not put the Mojito mark back to `SparkleIcon`, and do not fork it. One
  component, `@/components/mojito-mark`, serves the door and the navbar.
- Do not export `MOJITO_THEME` from the `config/theme` barrel, and do not import
  it from a Server Component. It evaluates Mantine values at module scope.
- Do not write `light-dark()` inside a `.module.css`. The CSS pipeline lowers it
  into fallback variables nothing defines and the token comes out invalid; switch
  on `[data-mantine-color-scheme="dark"]` instead. Inline styles and
  `surface.ts` are unaffected — the browser resolves those natively.
- Do not add a chart library. The charts are squares on purpose — see
  `modules/core/brief/docs/AI.md → Charts`.
- Do not define a `--bit-*` token anywhere but `config/theme/bit.css`, and do not
  import that file a second time. A token defined per module is a token that
  resolves to nothing the first time its component is reused somewhere else.
- Do not put a type voice back into a `.module.css`. `Figure` / `Mono` /
  `Eyebrow` / `Heading` / `Caption` are components for a reason.
- Do not import from `modules/core/_shared/fixture-world.ts` outside a
  `*.fixtures.ts`. It exists so the three fixture files agree on ids, and it is
  deleted with them.
