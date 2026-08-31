# AdminShell

```tsx
import {
  AdminShell,
  useAdminShell,
  useAdminShellCollapse,
  useAdminShellStore,
  ADMIN_SHELL_NAVBAR_WIDTH,
  ADMIN_SHELL_RAIL_WIDTH,
  ADMIN_SHELL_HEADER_HEIGHT,
  type AdminShellNavSection,
  type AdminShellProps,
} from "@peppermint/admin";
```

The admin layout — a header, a sidenav that narrows to an icon rail on desktop and
opens as a drawer on mobile, and the page. Built on Mantine's `AppShell`.

Navigation is a **config array**, not children: you describe the sections and the shell
renders them, derives active state, marks the current page, and handles collapse. That
keeps navigation identical in every app instead of each one re-solving it.

The shell holds **no routing state**. You pass `pathname`; it derives everything from
that string. `linkComponent` is whatever renders a link in your framework — `next/link`
in a Next.js app, the default `"a"` otherwise.

## Usage

```tsx
"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AdminShell, type AdminShellNavSection } from "@peppermint/admin";
import { Badge, Text } from "@peppermint/ui";
import {
  ClockCounterClockwiseIcon,
  GaugeIcon,
  GearIcon,
  KeyIcon,
  SignOutIcon,
  UsersIcon,
} from "@peppermint/ui/icons";

// Defined at module scope: a fresh array on every render re-memoises the shell.
const NAVIGATION: AdminShellNavSection[] = [
  {
    key: "overview",
    items: [
      {
        key: "dashboard",
        label: "Dashboard",
        href: "/admin",
        icon: <GaugeIcon />,
      },
    ],
  },
  {
    key: "identity",
    label: "Identity",
    items: [
      {
        key: "users",
        label: "Users",
        href: "/admin/users",
        icon: <UsersIcon />,
        badge: <Badge size="xs">12</Badge>,
      },
      {
        key: "roles",
        label: "Roles",
        href: "/admin/roles",
        icon: <KeyIcon />,
        disabled: true,
        disabledReason: "Requires the Access Admin role",
      },
    ],
  },
  {
    key: "operations",
    label: "Operations",
    items: [
      {
        key: "activity",
        label: "Activity",
        href: "/admin/activity",
        icon: <ClockCounterClockwiseIcon />,
      },
      {
        key: "settings",
        label: "Settings",
        href: "/admin/settings",
        icon: <GearIcon />,
      },
    ],
  },
];

export function LayoutAdmin({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <AdminShell
      header={{ title: "Gunaso Admin" }}
      linkComponent={Link}
      navigation={NAVIGATION}
      pathname={pathname}
      persistKey="gunaso-admin"
      user={{
        name: "Ada Lovelace",
        email: "ada@example.com",
        menu: [
          { key: "profile", label: "Profile", href: "/admin/profile" },
          {
            key: "sign-out",
            label: "Sign out",
            icon: <SignOutIcon />,
            destructive: true,
            onClick: signOut,
          },
        ],
      }}
    >
      {children}
    </AdminShell>
  );
}
```

Keep `navigation` at module scope or memoised. It is a dependency of the shell's config
context, so a new array literal per render re-renders every consumer of `useAdminShell()`.

## The page renders in a panel, and the panel has no padding

`children` renders inside a **content panel**: a bordered, rounded box with the header as
its top band. The shell owns that box — its border, its radius, and its background. It is
inset from the frame by `xs` at the top, the bottom and the right, and sits **flush
against the navbar** on the left, so the panel begins exactly where the navigation column
ends.

**Do not wrap `children` in a panel of your own.** A card around the page inside
the panel is two boxes for one thing.

The panel's inside carries **no padding**. A shell-wide inset is a guess about
content the shell cannot see: it is wrong for every full-bleed surface —
`DataTableShell` and `FormShell` both draw their own edge-to-edge header and
footer bands — and where it is right it stacks with whatever padding the page
already has.

**Each page owns its gutter.** A page of ordinary content wraps itself:

```tsx
<Stack gap="lg" p="md">
  {/* …page content… */}
</Stack>
```

A full-bleed surface passes nothing and reaches the panel's edges, which is what
it wants.

## The document never scrolls — the panel does

The shell is exactly one viewport tall and clips. **All scrolling happens inside the
panel**, and neither the page nor the nav list overscrolls: no chaining to whatever is
behind them, and no elastic bounce at either end.

What this means for a page: you are laying out inside a box of known height, not on an
infinite document.

- A page that should **fill** the panel takes the height with `flex: 1` — never
  `height: 100%`, which has nothing definite to resolve against.
- A page **taller** than the panel scrolls inside it, with the header band staying put.
- Do not set `height: 100vh` on anything. The viewport is already accounted for, gutter
  and all; a `100vh` child overflows the panel by exactly the gutter.

The panel is `display: flex; flex-direction: column`, which is why `flex: 1`
resolves — this is how `DataTableShell` and `FormShell` size themselves
with `flex: 1` and `minHeight: 0`.

```tsx
<Box style={{ display: "flex", flex: 1, flexDirection: "column", minHeight: 0 }}>
  <FormWrapper …>
    <FormShell …>{fields}</FormShell>
  </FormWrapper>
</Box>
```

## Props

| Prop                   | Type                           | Default      | Notes                                                                          |
| ---------------------- | ------------------------------ | ------------ | ------------------------------------------------------------------------------ |
| `navigation`           | `AdminShellNavSection[]`       | —            | Required. `[]` renders the empty-navigation state.                             |
| `pathname`             | `string`                       | —            | Required. `usePathname()` in a Next.js app.                                    |
| `children`             | `ReactNode`                    | —            | Required. Rendered in the content panel, which has **no padding** — see below. |
| `surface`              | `string`                       | flat neutral | Any CSS `background` for the chrome's ground — a gradient included.            |
| `linkComponent`        | `ElementType`                  | `"a"`        | Receives only `href` plus Mantine's own props.                                 |
| `header`               | `AdminShellHeaderConfig`       | —            | Omitted still renders the burger and the trail.                                |
| `brand`                | `ReactNode`                    | —            | Product mark, in a navbar section exactly `headerHeight` tall.                 |
| `brandCollapsed`       | `ReactNode`                    | `brand`      | What `brand` becomes on the rail — usually the mark without text.              |
| `breadcrumbs`          | `AdminShellBreadcrumb[]`       | —            | The trail. Wins over `header.title` when both are given.                       |
| `search`               | `AdminShellSearchConfig`       | —            | Finder trigger under the brand. Omit to render none.                           |
| `user`                 | `AdminShellUserConfig`         | —            | Omitted renders no user block.                                                 |
| `footer`               | `ReactNode`                    | —            | A navbar section below the user block — not `AppShell.Footer`.                 |
| `collapsible`          | `boolean`                      | `true`       | `false` removes the desktop rail and its toggle entirely.                      |
| `defaultCollapsed`     | `boolean`                      | `false`      | Uncontrolled seed. Read once, at mount.                                        |
| `collapsed`            | `boolean`                      | —            | Passing it switches the shell to controlled mode.                              |
| `onCollapsedChange`    | `(collapsed: boolean) => void` | —            | Fires in both modes.                                                           |
| `persistKey`           | `string`                       | —            | Uncontrolled only. Stores under `adminShell:<key>`.                            |
| `navbarWidth`          | `number`                       | `264`        | `ADMIN_SHELL_NAVBAR_WIDTH`                                                     |
| `navbarCollapsedWidth` | `number`                       | `68`         | `ADMIN_SHELL_RAIL_WIDTH`                                                       |
| `headerHeight`         | `number`                       | `40`         | `ADMIN_SHELL_HEADER_HEIGHT`. Also the brand section's height.                  |
| `navAriaLabel`         | `string`                       | `"Main"`     | Accessible name for the `<nav>` landmark.                                      |

## Navigation

An `AdminShellNavItem` is a **link** (`href`), a **button** (`onClick`), or a **group**
(`items`).

**A group expands; it does not navigate.** Mantine's `NavLink` calls
`preventDefault()` on every click once it has children, which cancels a native anchor
and `next/link` alike — so an `href` on an expanded group would look navigable and
silently refuse. Give a group that needs its own page an "Overview" child:

```tsx
{
  key: "billing",
  label: "Billing",
  icon: <CreditCardIcon />,
  items: [
    { key: "billing-overview", label: "Overview", href: "/admin/billing", matchExact: true },
    { key: "invoices", label: "Invoices", href: "/admin/billing/invoices" },
  ],
}
```

On the collapsed rail the children are not rendered, so a group with an `href` becomes an
ordinary link again. A group **without** one opens the navbar and expands itself instead
— the rail has nowhere to put children, and a control that does nothing is worse than one
that does the obvious thing.

| Field            | Type                  | Notes                                                      |
| ---------------- | --------------------- | ---------------------------------------------------------- |
| `key`            | `string`              | Unique within the shell.                                   |
| `label`          | `string`              | Also the rail tooltip. Name the consequence, not the noun. |
| `href`           | `string`              | Matched against `pathname`.                                |
| `icon`           | `ReactNode`           | From `@peppermint/ui/icons`. The rail shows nothing else.  |
| `badge`          | `ReactNode`           | Hidden in the rail.                                        |
| `items`          | `AdminShellNavItem[]` | Nested group.                                              |
| `disabled`       | `boolean`             | Non-interactive. Never active.                             |
| `disabledReason` | `string`              | Tooltip on a disabled item — say why, don't just refuse.   |
| `onClick`        | `() => void`          | For items that act instead of navigating.                  |
| `matchExact`     | `boolean`             | Exact match instead of prefix. `"/"` is always exact.      |

**Active matching** is by prefix, so `/admin/users` stays lit on `/admin/users/42`. Set
`matchExact` on an item whose path is a prefix of its siblings — typically an index route.

Exactly one item gets `aria-current="page"`: the deepest matching leaf. Ancestors get
active styling only.

## Breadcrumbs and search

Three levels, three places: the navbar says what you can do, the header says where you
are, the page says what it is. So the trail goes in `breadcrumbs` and the page keeps its
own H1 — `header.title` would only repeat it, which is why `breadcrumbs` wins when both
are given.

```tsx
<AdminShell
  breadcrumbs={[
    { key: "root", label: "Gunaso Portal", icon: <HouseIcon size={12} />, href: "/admin" },
    { key: "queues", label: "Queues" },
    { key: "unclassified", label: "Unclassified" },
  ]}
  search={{ placeholder: "Search", shortcut: "⌘K", onTrigger: openSpotlight }}
  …
/>
```

**Root the trail, but do not repeat the brand verbatim.** `brand` sits at the top of the
navbar, level with the header and inches away, so a root crumb reading the same word
prints it twice across one row. Give the root a name of its own — "Gunaso Portal" beside
a "Gunaso" brand — and a home icon, so it reads as a step in the trail rather than a
second logo.

Crumb links take their colour from the trail and drop the underline: the shell styles
them, so a bare `next/link` does not come through as a blue underlined anchor.

A crumb with a `menu` becomes a switcher — the place to jump sideways to a sibling
without walking back up the tree. The last crumb never links to itself.

Search sits under the brand, same place on every screen. It is a **button styled as a
field**: `onTrigger` opens your finder. `shortcut` is display only — wire the actual
key next to whatever it opens.

## Nav sections

A section can be more than a label:

```tsx
{
  key: "queues",
  label: "Queues",
  action: { label: "New queue", onClick: createQueue },  // trailing icon-only control
  items: [ … ],
}
```

A heading is a **label, not a control**: it does not fold, and it takes no icon of its
own. It renders as the smallest, quietest type in the shell — a group name that gets out
of the way of the rows beneath it.

Sections are separated by a rule; rows within one are separated by space alone.

## Brand and chrome

Put the logo and product name in `brand`, not in `header`. The navbar is
full-height (`layout="alt"`), so `brand` renders in a navbar section exactly
`headerHeight` tall — the same band the panel's header occupies — and sits above
the navigation it names, instead of floating over the page.

```tsx
<AdminShell
  brand={
    <>
      <ShieldIcon size={20} />
      <Text fw={700} size="sm">Gunaso</Text>
    </>
  }
  …
/>
```

Every icon in the header and navbar renders at Phosphor's **bold** weight, set once
through `IconContext` — including the icons you pass in `navigation`, so you never set
`weight` yourself. Page content keeps the repo default of `regular`.

Two neutral surfaces. The whole frame — navbar and the ground around the panel — is one
continuous surface (`gray-1` / `dark-8`); the content panel is the body colour, because it
is what you read. The header has no surface of its own: transparent on the panel, with a
rule under it.

**The navbar has no border**, and neither does the brand row. Frame and navbar are the
same surface, so a line between them would mark a boundary where nothing changes — the
gutter says where the column ends. The panel's border is the only one in the shell.

Inside the navbar, the rules between nav sections, the divider above the user block, and
the indicator bar on the active item all stay. Those separate items from each other, which
is a different job from separating regions. Nothing is distinguished by fill.

Brand colour belongs on the **mark, not the row**. A filled bar is a block of colour that
means nothing; a coloured logo is the one place brand colour is the message. `brand` is
yours to render, so set it there — and pass `weight` explicitly, since the chrome's bold
context would otherwise apply:

```tsx
brand={
  <>
    <ShieldIcon color="var(--mantine-primary-color-filled)" size={18} weight="fill" />
    <Text fw={700} size="xs">Gunaso</Text>
  </>
}
```

Everywhere else colour stays free to mean something: when a status pill or a destructive
action appears, it is the only coloured thing on screen, which is the entire point.

Type in the chrome is `xs` throughout — nav labels, section headings, the user name, the
header title — matching the size the theme already gives inputs, buttons, and menu items.
The active nav item is marked by its bar and a heavier label, not a filled row.

## `surface` — the ground under the chrome

By default the frame is a flat scheme-aware neutral. `surface` replaces it with
any CSS `background` value, gradients included:

```tsx
<AdminShell surface="light-dark(linear-gradient(…), linear-gradient(…))" … />
```

It is painted on the shell's **root**, and the navbar and main region are
transparent over it. That is what makes a gradient usable here: painted on the
two regions instead, each would restart the gradient against its own box and the
two halves would meet in a visible seam down the edge of the rail.

One value, covering both colour schemes — the shell paints once and does not
branch, so a `light-dark()` or `color-mix()` expression is how you answer dark
mode. And note that a wash which reads as subtle on white is rarely the same
wash at the same strength on near-black; mixing the hues _into_ the dark ground
usually gets closer than reusing the light stops.

Nothing else in the shell changes: the content panel keeps its own
`--mantine-color-body` fill, so the work still sits on a solid, legible surface
whatever the ground behind it is doing.

## Collapse

The navbar collapses to a 68px icon rail at **any** desktop width — this is not a
breakpoint behaviour. The toggle lives in the brand row at the top of the navbar, beside
the thing it resizes; the mobile `Burger` stays in the header and the two never appear
together. Add `persistKey` and the choice survives a reload.

**Text-only navigation should set `collapsible={false}`.** The rail shows an item's icon
and nothing else, so without icons it collapses to a column of blank rows. That pins the
navbar open and removes the toggle; the mobile drawer is unaffected, since it is not the
rail.

In the rail: labels become tooltips, section headings go to the accessibility tree only,
search becomes a centred icon button, the user block becomes an avatar, and `badge` is
dropped.

The brand and the toggle **stack** rather than competing for one 68px row — the mark
keeps `headerHeight`, so the brand band is the same height at both widths, and the
control takes its own row underneath. Pass `brandCollapsed` with the mark alone; a wordmark will
not fit, and the shell cannot pick the icon out of `brand` for you.

Uncontrolled by default. Add `persistKey` and the choice survives a reload:

```tsx
<AdminShell persistKey="gunaso-admin" defaultCollapsed navigation={NAVIGATION} … />
```

Controlled when you pass `collapsed` — the shell then renders your value and never
changes it itself:

```tsx
const [collapsed, setCollapsed] = useState(false);

<AdminShell collapsed={collapsed} onCollapsedChange={setCollapsed} … />;
```

Pick a mode at mount and keep it. Switching a mounted shell between the two is not
supported — the internal state was seeded from `defaultCollapsed` and never mirrored the
prop, so the rail would jump to that seed when the prop went away.

The mobile drawer is always shell-owned; there is no controlled equivalent. It closes on
Escape, on a route change, and after any nav entry is activated, and returns focus to the
burger.

## The user menu

The dropdown is the account surface. Top to bottom: an identity header (avatar, name,
`badge`, email), the dark-mode switch, the safe entries, the destructive ones below a
divider, and `menuFooter` last.

```tsx
user={{
  name: "Ada Lovelace",
  email: "ada@example.com",
  badge: <Badge color="teal" size="xs" variant="light">Staff</Badge>,
  menu: [
    { key: "settings", label: "Settings", icon: <GearIcon size={14} />, href: "/admin/settings" },
    { key: "logout", label: "Log out", icon: <SignOutIcon size={14} />, destructive: true, onClick: signOut },
  ],
  menuFooter: <>v1.5.69 · <Anchor href="/terms" inherit>Terms</Anchor></>,
}}
```

**Dark mode lives here, not in the header** — it is an account preference, and the header
is for where you are and what you can do to the thing in front of you. Set
`showColorSchemeToggle: false` to drop it.

The switch is a _picture_ of the state and the row is the control: a real switch nested
in a menu item would be an interactive element inside an interactive element, with two
tab stops for one setting. The row announces as `menuitemcheckbox`.

`badge` shows in the dropdown header only, not the navbar row — width is scarce there and
the name is what identifies the account. `menuFooter` is for facts (version, legal), not
actions; nothing in it should be worth a click that changes something.

The avatar is a filled disc in the theme's `primaryColor`. Override the colour per app
with `avatarColor` — any Mantine colour name — when brand colour on the identity is wrong
for that product.

## The account switcher

A switch button sits directly above the identity block. It renders as soon as you pass
**either** `onAddAccount` or `accounts` — pass neither and there is no row.

**One session at a time?** That is `onAddAccount` alone: "switch" means end this session
and sign in as somebody else.

```tsx
user={{
  name: "Ada Lovelace",
  onAddAccount: () => void signOut(),
  addAccountLabel: "Sign in as someone else",   // default: "Use another account"
}}
```

**Several accounts to hop between?** Add `accounts` + `onSwitchAccount` for a row of
faces: one click on a face switches, without opening the menu first.

```tsx
user={{
  name: "Ada Lovelace",
  email: "ada@example.com",
  accounts: [
    { id: "2", name: "Ada (Registry)", email: "ada.registry@example.com" },
    { id: "3", name: "Support desk", email: "desk@example.com", disabled: true, disabledReason: "Session expired" },
  ],
  onSwitchAccount: (id) => void switchAccount(id),
  switchAccountLabel: "Switch to",   // default
  menu: [ … ],
}}
```

`accounts` holds the accounts **other than** the one signed in — the shell does not know
which id is current and will not filter for you, and an entry that lands you where you
already are is a click that does nothing.

Switching is the app's job. The shell holds no session: `onSwitchAccount` gets the `id`
and everything after that — the token exchange, the cache reset, the redirect — is yours.

Three accounts get a chip; the rest fold into a `+N` menu. On the collapsed rail the whole
row becomes one switch button that opens the same list. Chips are grey against the
brand-coloured identity avatar below, so the account you are _in_ reads differently from
the ones you can move to. Give a blocked account `disabled` + `disabledReason` rather than
dropping it from the list — the tooltip then says why.

## Hooks

All three throw when called outside `<AdminShell>`.

### `useAdminShell()`

The resolved configuration plus the collapse controls — `navigation`, `pathname`,
`linkComponent`, `header`, `user`, `footer`, the dimensions, `collapsed`, `isControlled`,
`setCollapsed`, `toggleCollapsed`. Use it in page chrome that needs to know how much room
the navbar is taking, or to drive collapse from somewhere other than the header.

### `useAdminShellCollapse()`

The collapse and drawer controls alone: `collapsed`, `isControlled`, `setCollapsed`,
`toggleCollapsed`, `mobileOpen`, `setMobileOpen`, `toggleMobile`, `closeMobile`. Memoised
on its contents, so it is safe in a dependency array or behind `React.memo`.

### `useAdminShellStore(selector)`

Subscribes to a slice of the shell's UI store. Call at the top level and keep the
selector narrow.

```tsx
const mobileOpen = useAdminShellStore((s) => s.mobileOpen);
```

## Utilities

| Export                                | Purpose                                         |
| ------------------------------------- | ----------------------------------------------- |
| `isHrefActive(href, pathname, exact)` | The prefix/boundary match the shell uses.       |
| `isNavItemActive(item, pathname)`     | True for the item or any descendant.            |
| `findActiveNavItem(sections, path)`   | The single item that owns the path.             |
| `getDefaultExpandedKeys(sections, p)` | Group keys that should start open.              |
| `flattenNavItems(sections)`           | Every item, parents before children.            |
| `getUserInitials(name)`               | Avatar fallback.                                |
| `createAdminShellStore(options)`      | The store factory. You rarely need it directly. |

## Gotchas

- **`navigation` must be stable.** Module scope or `useMemo`. A fresh array literal each
  render re-renders every `useAdminShell()` consumer.
- **Icons come from `@peppermint/ui/icons`**, which is a **curated** barrel — if the icon
  you want is not exported, add one line to `packages/ui/src/icons/index.ts` first. The
  upstream Phosphor barrel does not resolve under this repo's `nodenext` setting.
- **Give every top-level item an `icon`** — or set `collapsible={false}`. The collapsed
  rail shows nothing else, so a text-only nav with the rail on collapses to blank rows.
- **A group never navigates when expanded**, `href` or not. Add an "Overview" child.
- **A rail-collapsed group is a link to its own `href`**, or — without one — a control
  that reopens the navbar. Its children are not reachable from the rail either way.
- **`badge` disappears in the rail.** If a count must survive collapse, put it in the icon.
- **`persistKey` is ignored in controlled mode.** There the value is yours to store.
- **`footer` is a navbar section**, below the user block — not `AppShell.Footer`. The
  shell exposes no page footer and no aside.
- **Nesting is one level in practice.** Deeper items render, but without extra indentation
  and without rail treatment.
