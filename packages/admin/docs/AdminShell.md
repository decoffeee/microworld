# AdminShell — Implementation

Consumer docs: [`usage-doc/admin/AdminShell.md`](../../../usage-doc/admin/AdminShell.md).

```
src/shells/AdminShell/
├── AdminShell.tsx           AppShell composition, collapse resolution, providers
├── AdminShell.types.ts      public contract — nav tree, header/user config, props
├── AdminShell.store.ts      per-instance store: collapsed, mobileOpen, expandedKeys
├── AdminShell.context.ts    the two contexts and their throwing accessors
├── AdminShell.hooks.ts      public hooks + persistence, escape, close-on-navigate
├── AdminShell.utils.ts      active-path matching, tree flattening, initials
├── components/
│   ├── admin-shell-nav/                     the navigation tree and the <nav> landmark
│   ├── admin-shell-header/                  burger, rail toggle, trail, actions
│   ├── admin-shell-breadcrumbs/             the trail, with switcher menus
│   ├── admin-shell-search/                  the finder trigger under the brand
│   ├── admin-shell-user-menu/               identity block and account menu
│   ├── admin-shell-account-switcher/        the quick switch above the identity
│   └── admin-shell-color-scheme-toggle/     light/dark switch
└── index.ts
```

## Framework-agnostic by design

`@peppermint/admin` has no `next` dependency and does not gain one here. The shell
takes `pathname` as a plain string and an optional `linkComponent`, defaulting to
`"a"`. A Next.js app passes `usePathname()` and `next/link`; nothing else in the
shell knows a router exists.

The cost is that the caller must supply the pathname on every render. The benefit is
that the shell has no routing state to keep in sync, so every active state is a pure
function of props.

## The header is in the panel, not in the shell

There is no `AppShell.Header`, and no `header` slot declared on `AppShell`. The
header renders as the top band of the **content panel**, inside `AppShell.Main`.

The shell is three regions, not four: the ground, the navbar standing on it, and
one panel holding everything the operator is actually working on — trail and page
together, in one bordered box. A header that spans the window is a fourth region
that says "chrome" about something (where am I) that belongs to the page. Inside
the panel, the trail sits over the page it describes.

Declaring `header={{ height }}` while rendering no `AppShell.Header` would
reserve that height as empty space at the top of `Main`, so the prop goes with
the region.

`headerHeight` still exists and still means what it did — it sizes the panel's
header band and the navbar's brand section. `AdminShellHeader` itself is
unchanged and still sizes to its parent (`h="100%"`); the shell wraps it in a
`Box h={headerHeight}` because there is no `AppShell.Header` left to inherit
from.

## The gutter is three-sided, and it stops at the panel

`p={0}` on `AppShell`, `py="xs"` and `pe="xs"` on `AppShell.Main`, and
`display: flex; flex-direction: column` on the same element.

`AppShell`'s own padding lands on all four sides of `Main`, and the gutter this
shell wants is not symmetric: top, bottom and right hold the panel off the frame,
while the left is **flush against the navbar**, so the panel begins exactly where
the navigation column ends. A gutter on the left would stack on the navbar's own
inner padding and read as a gap twice the size of the other three.

So the shell's padding is zero and the three sides are set on `Main` directly.
`pl` is absent rather than `0`: with `layout="alt"` Mantine writes the navbar's
width into `Main`'s `padding-inline-start`, and any left padding here overwrites
that offset — the page slides under the navbar. `pe` rather than `pr` for the
same reason in reverse: the right side is `padding-inline-end` in Mantine's
stylesheet, so the logical prop overrides that declaration instead of racing it
with a physical one.

The gutter stops at the panel. The shell still cannot see its content, so an
inset on the _page_ would still be a guess — wrong for `DataTableShell` and
`FormShell`, both of which draw edge-to-edge header and footer bands, and where
it is right it stacks with the page's own padding, which is how a form ends up
with three nested gutters. Inside the panel the page is edge-to-edge as before,
and pages still own their own gutters.

## The document does not scroll, and nothing overscrolls

`AppShell.Main` carries `height: 100dvh` — a **definite** height, overriding Mantine's
`min-height: 100dvh` — plus `overflow: hidden`.

A minimum lets the flex column grow with its content, which puts the scrollbar on the
document. A scrolling document drags the panel up past the fixed navbar and pushes the
gutter off the bottom of the screen, so the panel stops reading as a panel. A definite
height is also the thing `flex: 1` on the panel resolves against — without it the panel
is content-sized and every inner `overflow: auto` is decorative.

So the panel is exactly the viewport less its vertical gutter — `box-sizing` is
`border-box`, so `py` comes out of the `100dvh` rather than adding to it — and **all
scrolling happens inside it**, in its body region.

Both scrollers refuse to overscroll:

| Scroller                           | Where                                                      |
| ---------------------------------- | ---------------------------------------------------------- |
| The page — the panel's body region | `CONTENT_BODY` → `overscroll-behavior: none`               |
| The nav list                       | `ScrollArea` `viewportProps` → `overscroll-behavior: none` |

`none` rather than `contain` because there are two separate things to refuse: chaining, so
a flick that reaches the end of a table is not handed on to whatever is behind it, and the
elastic bounce at either end, which makes a pinned panel look unmoored from the frame it
is pinned to. `Main` gets it as well, since with the panel pinned to its height any scroll
there is a bounce and nothing else.

`overscroll-behavior` on the nav list goes on `viewportProps` because that is the element
`ScrollArea` actually scrolls — its root only holds the scrollbars.

**One thing this does not reach: the document itself.** Killing Safari's whole-page
rubber-band needs `overscroll-behavior: none` on `html`, and this package ships no CSS. In
Chrome the point is moot — nothing overflows the document, so there is nothing to bounce.

The panel carries `flex: 1` and `min-height: 0`, and its body region carries them again —
without `min-height: 0` a flex child refuses to shrink below its content and every
`overflow: auto` below it silently stops working. The panel is `overflow: hidden` so its
rounded corners clip; its body region is `overflow: auto`, because a page that is simply
as tall as its content has no inner scroller of its own and `hidden` would cut it off at
the fold.

**Apps must not wrap `children` in a panel of their own.** The shell owns the
border, the radius, and the content background now.

## Sub-components take props, not context

The two contexts are the **consumer** surface — `useAdminShell()`, `useAdminShellStore()`.
The shell's own parts receive explicit props instead. Routing internal plumbing through
context would make the data flow harder to follow, not easier, and would couple each
sub-component to the shell it happens to sit in.

## Controlled vs uncontrolled collapse

`collapsed` present ⇒ controlled: the shell renders the prop and never writes the store.
Absent ⇒ uncontrolled: the store owns it, seeded once from `defaultCollapsed`.
`onCollapsedChange` fires in both modes.

The store is seeded from `defaultCollapsed` only, never from the controlled prop, and is
never resynced. That makes switching modes on a mounted shell unsupported — documented on
the prop rather than defended against, because the alternative (mirroring the prop into
the store) buys a mode switch nobody needs at the cost of two sources of truth.

## `renderRoot`, not `component`

Mantine's polymorphic components infer their element type at the call site. A variable
of type `ElementType` gives that inference nothing to work with:

```
Type 'AdminShellLinkComponent' is not assignable to type '"symbol" | undefined'.
```

`renderRoot={(props) => <LinkComponent {...props} href={href} />}` renders the element
here instead, which type-checks with no cast. `NavLink` and `Menu.Item` both use it.

## A group expands, it never navigates

`NavLink`'s own `handleClick` calls `event.preventDefault()` whenever the component has
children (`NavLink.mjs`), which cancels native anchor navigation and makes `next/link`
skip its `router.push` — it checks `defaultPrevented`. An expanded group rendered as
`<a href>` would therefore look navigable and silently refuse. `asLink` is
`Boolean(href) && !showChildren`: a group is an expander, and a group needing its own
page gets an "Overview" child.

The rail is the exception. Children are not rendered there, so a group with an `href` is
a plain link again. A group _without_ one would be a dead control, so it calls
`onExpandRail` instead: open the navbar, expand that group.

## Active state is neutral, not brand

The current item gets a neutral surface plus a 2px indicator bar on its leading edge,
not Mantine's `variant="light"` brand fill. Brand colour on every active nav item is
decoration — it says "this is our orange", not "you are here" — and it competes with
whatever the page below is using colour to mean. Position and weight carry the meaning;
the surface only supports it. The inactive state keeps a transparent border of the same
width, so nothing shifts sideways as the bar moves.

This is why the entries do not use `active` + `variant`: both would repaint the fill.
The styles are applied by hand, in four constants at the top of `admin-shell-nav.tsx`.

## Two surfaces, one border

`CHROME_SURFACE` (`gray-1` / `dark-8`) is the entire frame — navbar and the ground around
the panel alike, one continuous surface. The content panel is `--mantine-color-body`. That
is the whole palette.

The navbar and the ground are not two regions that happen to match; they are one surface
with one object floating on it. Which is why **the navbar carries no border**
(`withBorder={false}` on `AppShell`) and the brand row carries no rule under it: a line
between two identical surfaces draws a boundary where nothing changes. The gutter says
where the column ends, and the brand keeps `headerHeight` so it still occupies the same
band the panel's header does — alignment saying what a line used to.

The panel's border is the only one left in the shell. One line, around the one thing being
read.

The header has **no surface of its own**. It is transparent, taking the panel's colour,
with a rule under it — which is the whole reason it can live inside the panel without
reading as a separate region.

Both surfaces are neutral. This is a colour budget, not a style preference: an admin
screen has a small number of things that genuinely need colour — a status, a severity, a
destructive action — and every surface tinted for decoration spends against them.

What is still bordered inside the navbar is _list structure_, not chrome: the rules
between nav sections. Those separate items from each other, which is a different job from
separating regions. The rule that used to sit above the user block is gone — the navbar
foot is one region (switcher, identity, `footer`), and a line across it read as the start
of another.

The `light-dark()` value is written inline as a constant rather than in a stylesheet
because this package ships no CSS: `@peppermint/admin` is built by `tsc`, which copies no
`.module.css` into `dist`.

The brand block is the one withdrawal. Brand colour there means _identity_ — "this is the
product" — which is the single thing it can say without competing with a status or an
action, and it anchors the top-left corner. Being filled, it separates itself, so that
row carries no border.

## Chrome icons are bold

`IconContext.Provider` wraps the navbar and the panel's header band with
`weight: "bold"`, so every glyph in the chrome renders bold — including ones the _app_
passes in its nav config, which is the point: no rule for consumers to remember, and no
way for one row's icon to end up lighter than its neighbours. It is opened twice, because
the header now lives inside `AppShell.Main` and `children` must stay outside it: page
content keeps the repo default of `regular`.

`color` and `size` are repeated in the context value because `IconBase` reads them off it
and an omitted `size` renders an SVG with no width at all.

`brand` renders in a navbar section of exactly `headerHeight`, so the mark occupies the
same band the panel's header does — the navbar is full-height under `layout="alt"`, so a
brand in `header` would sit over the page instead of over the navigation it names. There
is no rule under it: the band is defined by the alignment, not by a line.

Type in the chrome is `xs` throughout, matching the theme's own control sizes.
`NavLink` has no size prop for its label, so that one goes through the Styles API
(`LABEL_STYLE`).

## `collapsible`, and where its control lives

The rail is icons and nothing else, so a text-only navigation has nothing to collapse
into. `collapsible={false}` pins `collapsed` to `false` in `AdminShell.tsx` — resolved
there rather than at each call site, so nothing downstream can render a rail the app has
turned off. The mobile drawer is untouched either way.

The toggle sits in the navbar's **brand row**, not the header: a control that resizes the
sidebar belongs on the sidebar rather than across the page from it. At 68px the row has
space for the control or the mark, not both, so the rail drops the mark — the control is
the one you need in order to get the mark back. The mobile `Burger` stays in the header,
and the two never appear at the same breakpoint.

## A section heading is a label, not a control

It does not fold and it carries no mark. Both existed briefly and were removed: a caret
invites a click whose only outcome is hiding navigation, and a glyph on the heading
competes with the glyphs on the rows beneath it for the one icon column they share.

The heading is also the smallest type in the shell —
`calc(var(--mantine-font-size-xs) * 0.85)`, a step below the smallest token, derived from
the scale rather than typed as a pixel value. It names a group and gets out of the way.

## Active-state matching

`isHrefActive` matches by path prefix, with a boundary check on the next character so
`/user` does not match `/users`. `"/"` is always exact; an empty `href` never matches.
`pathname` is stripped of query and hash first — `usePathname()` never supplies them,
but the shell takes a string and cannot enforce where it came from.

`findActiveNavItem` resolves the **one** item that owns the path, so exactly one element
_in the navigation_ carries `aria-current="page"`. The last breadcrumb carries one too —
two landmarks, each marking the current page within its own trail, which is the standard
pattern and not a duplicate claim. Longest match wins; at equal length a leaf beats a group,
because a group is an expander and the claim belongs on the link that navigates. A parent
lit because a descendant matched gets `active` styling but not `aria-current` — "contains
the current page" is a different claim from "is the current page".

## No CSS module

`tsc` emits no CSS and the package ships only `dist`, so a `.module.css` import would
resolve at compile time and fail at the consumer's bundler. Everything is Mantine props,
the `style` prop, and the four Styles API constants at the top of `admin-shell-nav.tsx`
— the active/inactive indicator bar, and the rail variants that also collapse the
`NavLink` body and its section margin. Those are the parts no prop expresses. Adding a
CSS module to this package requires a build-pipeline change first.

## The mobile drawer is not a `Drawer`

`AppShell.Navbar` is an ordinary element. It renders over the page at mobile widths but
brings no dialog behaviour, so the things a keyboard operator expects are wired by hand
in `AdminShell.tsx`: `FocusTrap` while open, `useEscapeToCloseMobile` for the escape
hatch, and a `burgerRef` so closing returns focus to the control that opened it. Route
changes close it too — leaving it open would cover the page the tap just requested.

`useCloseMobileOnDesktop` closes it on a `matchMedia` crossing of the breakpoint as well.
`mobileOpen` is plain state while the layout switches on a media query, so resizing past
`sm` with the drawer open would otherwise leave the focus trap armed around a navbar that
is no longer an overlay — and Tab could not reach the page. The breakpoint therefore
lives in two forms next to each other, the `sm` token for `AppShell` and `48em` for
`matchMedia`; they must be changed together.

## Three levels, three places

`.claude/DESIGN.md` §1.3 asks that navigation levels stop competing. The shell gives each
one a fixed home and never lets a second thing claim it:

- **navbar** — what can I do (product areas)
- **header** — where am I (the trail, and the switchers for jumping sideways)
- **page** — what is this (its own H1, which is why `breadcrumbs` wins over `header.title`
  when both are given: a title in the header only repeats the page)

Search sits under the brand rather than in the header, in the same place on every screen,
because a control reached constantly should be somewhere the hand goes without the eye.
It is a **button styled as a field**: search here opens a finder, and a box you can type
into that then hands off to a palette is two interactions pretending to be one.

## Compactness

Nav rows are tightened to roughly 28px via `ROW_PADDING`, derived from the spacing scale
rather than typed as pixels. The chrome sits at `xs` throughout. Section headings are
dimmed, uppercase, and lighter than the entries beneath them, so a heading introduces its
links instead of competing with them.

A rule separates sections and nothing separates rows within one. Space alone is enough
when a heading follows; the line is there for the case where none does.

## The rail's brand row

Expanded, the mark and the rail toggle sit side by side. On the rail they stack: the mark
keeps `headerHeight` so the brand band is the same height at both widths, and the toggle
takes its own row below. Dropping the mark to make room — which is what this did
at first — trades the thing that identifies the product for a button.

`brandCollapsed` exists because `brand` is an opaque `ReactNode`. The shell cannot pick
the icon out of a fragment containing a glyph and a wordmark, and any rule for guessing
which child to keep would be one no consumer could predict.

## The user menu owns the display preference

The colour-scheme control moved out of the header and into the menu. It is an account
preference; the header is for where you are and what you can do to the thing in front of
you, and a display setting there costs a slot while saying nothing about the page.
`AdminShellHeaderConfig.showColorSchemeToggle` is gone with it — the flag now lives on
`AdminShellUserConfig`.

The row is the control and the pill on the right is a **drawn** picture of its state, not
a `Switch`. Mantine's switch is an `<input>` and `Menu.Item` is a `<button>`: an
interactive input inside a button is invalid content, and in practice the click landed on
both, so the scheme toggled twice and the row looked dead. Drawing the pill leaves one
control, one tab stop, one click. `role="menuitemcheckbox"` plus `aria-checked` is what
makes the row announce correctly, and `closeMenuOnClick={false}` lets the operator see the
result of the toggle they just made.

The dropdown repeats the identity that the navbar row already shows, deliberately: it can
open over the page with that row obscured, and an account menu that does not name the
account is how the wrong session gets signed out of.

Four bands, each fenced by a divider: identity, the display setting, the navigating
entries, the destructive one — then the footer. Dark mode gets its own band because it
takes effect where you stand while everything under it navigates away; two different
kinds of thing should not share one band.

The avatar is **filled** with the theme's `primaryColor`, overridable per app with
`AdminShellUserConfig.avatarColor`. It was `gray` first, on the argument that a second
coloured mark competes with the logo — but the switcher put other faces beside it, and
once there is more than one account in the navbar foot the signed-in one has to be
distinguishable without reading. Colour there means _identity_, the same thing it means on
the brand mark, and the switcher's chips stay grey so the contrast does the telling.

## The account switcher

The **button** is the row, and it renders whenever the shell is given either `accounts` or
`onAddAccount`. That split matters: a deployment holding one session at a time — which is
the common case — has no accounts to list, and an earlier cut that keyed the whole row on
a non-empty `accounts` array rendered nothing at all in exactly that case. There, "switch"
means end this session and sign in as somebody else, which is `onAddAccount`. With neither
prop the row disappears, because then it would be a control that cannot act.

`accounts` adds faces in front of the button. Chips rather than menu rows because
switching is frequent for anyone holding two accounts, and inside a dropdown the common
case costs two clicks and a read of a list; a chip costs one click on a face. Three fit
beside the label — a row that wraps to a second line of faces stops reading as a row of
faces — and the button's menu carries the **full** list regardless, so nothing past the
third is reachable only by chip. The list holds the accounts _other than_ the current one;
the shell cannot filter that itself without being told which id is current.

`onSwitchAccount` is what makes a chip clickable. Without it the accounts still render, as
tooltipped faces, and only `onAddAccount` acts — a legitimate read-only roster.

The mark is `ArrowsLeftRightIcon`, not a face-with-arrows: the row already carries faces,
and the button's job is the _movement_ between them.

On the rail the label and the chips go and the button stays, opening the same menu. A
switcher you have to expand the navbar to find is one nobody uses. A chip carries no text,
so its tooltip names the account rather than merely announcing that something is
clickable, and a `disabled` account states its `disabledReason` there.

`onAddAccount` sits under a rule at the foot of the menu, below the accounts that merely
switch: it ends the session you are in, which the entries above it do not.

## Persistence

`persistKey` mirrors the collapsed state to `localStorage` under `adminShell:<key>`.
Rehydration is a mount effect rather than a store initial value: the server has no
`localStorage`, so seeding from it would diverge from the first client render.

The write effect skips its first run. Both effects land in the same commit, and
`collapsed` in that render is still the pre-rehydration value — writing it would stamp
the default straight back over what was just restored.

## Known limits

- **Nesting is one level in practice.** `AdminShellNavItem.items` is recursive and the
  renderer recurses, but only depth 0 gets rail treatment and `childrenOffset` is flat,
  so depth 2+ renders without additional indentation.
- **The rail hides children entirely.** A collapsed group is a link to its own `href`, or
  — with no `href` — a control that reopens the navbar. Either way its children are not
  reachable from the rail itself.
- **One frame of flash on a persisted rail.** Rehydration runs after first paint, so a
  shell persisted as collapsed renders once at full width.
- **`badge` is dropped in the rail**, not relocated. A count that matters at rail width
  needs to live in the icon.
- **`AdminShellState.collapsed` is meaningless in controlled mode.** It holds the seed
  value forever. Read the effective state from `useAdminShell()`.
- **No `aside` and no footer bar.** `AppShell` supports both; the shell exposes neither.
  `footer` is a navbar section, not `AppShell.Footer`.
