import type { ElementType, ReactNode } from "react";
import type { StoreApi } from "zustand/vanilla";

/**
 * A single navigation entry.
 *
 * An item is a **link** (`href`), a **button** (`onClick`), or a **group**
 * (`items`) — pick one.
 *
 * A group **expands, it does not navigate**, even when it carries an `href`:
 * Mantine cancels the click on any nav link that has children. Give a group
 * that needs its own page an "Overview" child pointing at it. The `href` on a
 * group is still used for active-state matching, and it does navigate on the
 * collapsed rail, where the children are not rendered.
 */
export interface AdminShellNavItem {
  /** Stable identity for React keys and active-state lookups. Unique within the shell. */
  key: string;
  /**
   * The visible label. Name the consequence, not the noun — "Suspend user", not
   * "Manage". Also the tooltip text when the navbar is collapsed to the rail.
   */
  label: string;
  /** Target path. Matched against `pathname` to derive the active state. */
  href?: string;
  /**
   * Leading icon, from `@peppermint/ui/icons`. Required in practice for
   * top-level items: the collapsed rail shows nothing else.
   */
  icon?: ReactNode;
  /** Trailing slot — a count `Badge`, a status dot. Hidden in the collapsed rail. */
  badge?: ReactNode;
  /** Child entries. Rendered as a nested, collapsible group. One level deep. */
  items?: AdminShellNavItem[];
  /** Renders the item non-interactive. Pair with `disabledReason`. */
  disabled?: boolean;
  /**
   * Why the item is unavailable — "Requires the Billing role". Shown as the
   * tooltip on a disabled item, so a blocked control explains itself rather
   * than simply refusing.
   */
  disabledReason?: string;
  /** Called on activation. Use for items that act instead of navigating. */
  onClick?: () => void;
  /**
   * Match `href` exactly instead of by path prefix. Default is prefix matching,
   * so `/users` stays active on `/users/42`. `"/"` is always matched exactly.
   */
  matchExact?: boolean;
}

/** A trailing control on a section heading — typically "add one of these". */
export interface AdminShellSectionAction {
  /** Accessible name. Required: the control is icon-only. */
  label: string;
  /** The glyph. Defaults to a plus. */
  icon?: ReactNode;
  /** Target path, if it navigates. */
  href?: string;
  /** Called on activation, if it acts. */
  onClick?: () => void;
}

/**
 * A titled group of navigation entries.
 *
 * Sections are the operator's mental model, not the schema — "Identity",
 * "Access", "Billing", "Risk". A section with no `label` renders as an
 * untitled block separated by space alone; the first group usually is one,
 * since the things you reach for constantly need no heading to find.
 *
 * A heading is a label, not a control: it does not fold, and it carries no mark
 * of its own. Both were tried and removed — a caret invites a click that hides
 * navigation, and a glyph on the heading competes with the glyphs on the rows
 * it introduces.
 */
export interface AdminShellNavSection {
  /** Stable identity for React keys. Unique within the shell. */
  key: string;
  /** Optional section heading. Omit for the primary/overview block. */
  label?: string;
  /** Trailing control on the heading row. */
  action?: AdminShellSectionAction;
  /** The entries in this section, in the order they should be read. */
  items: AdminShellNavItem[];
}

/**
 * A breadcrumb in the header.
 *
 * The trail answers "where am I", so it carries the object's own name and mark
 * — not the route segment. An item with a `menu` becomes a switcher: the place
 * to jump sideways to a sibling without going back up first.
 */
export interface AdminShellBreadcrumb {
  /** Stable identity for React keys. Unique within the trail. */
  key: string;
  /** The visible label — the object's name, not the URL segment. */
  label: string;
  /** A mark for the object. */
  icon?: ReactNode;
  /** Target path. The last crumb is the current page and usually has none. */
  href?: string;
  /** Turns the crumb into a dropdown for jumping to a sibling. */
  menu?: AdminShellUserMenuItem[];
}

/** The search control under the brand. */
export interface AdminShellSearchConfig {
  /** Placeholder text. Default `"Search"`. */
  placeholder?: string;
  /**
   * Keyboard hint rendered on the right — `"⌘K"`, `"/"`. Display only; wiring
   * the actual shortcut is the app's job, next to whatever it opens.
   */
  shortcut?: string;
  /**
   * Opens the app's search. The control is a **button**, not an input: search
   * here means "open the finder", and a box you can type into that then hands
   * off to a palette is two interactions pretending to be one.
   */
  onTrigger?: () => void;
}

/** An entry in the user menu. */
export interface AdminShellUserMenuItem {
  /** Stable identity for React keys. Unique within the menu. */
  key: string;
  /** The visible label. */
  label: string;
  /** Leading icon, from `@peppermint/ui/icons`. */
  icon?: ReactNode;
  /** Target path, if the entry navigates. */
  href?: string;
  /** Called on activation, if the entry acts. */
  onClick?: () => void;
  /**
   * Marks the entry as destructive or session-ending (sign out, delete
   * account). Destructive entries render in red **below a divider**, separated
   * from the safe ones so they are harder to hit by accident.
   */
  destructive?: boolean;
  /** Renders the entry non-interactive. Pair with `disabledReason`. */
  disabled?: boolean;
  /** Why the entry is unavailable. Shown as the tooltip on a disabled entry. */
  disabledReason?: string;
}

/**
 * An account the operator can switch into.
 *
 * The list holds the accounts *other than* the one signed in — the switcher is
 * a way out of the current account, and an entry that lands you where you
 * already are is a click that does nothing.
 */
export interface AdminShellAccount {
  /** Stable identity. Handed back to `onSwitchAccount`. */
  id: string;
  /** Display name. Also the source of the chip's initials fallback. */
  name: string;
  /** Secondary line in the overflow menu, and part of the chip's tooltip. */
  email?: string;
  /** Avatar image URL. Falls back to initials when absent or broken. */
  avatarUrl?: string;
  /** Renders the account non-interactive. Pair with `disabledReason`. */
  disabled?: boolean;
  /**
   * Why the account cannot be switched into — "Session expired", "Suspended".
   * Shown as the tooltip, so a blocked account explains itself rather than
   * simply refusing.
   */
  disabledReason?: string;
}

/** The signed-in operator, rendered at the foot of the navbar. */
export interface AdminShellUserConfig {
  /** Display name. Also the source of the avatar's initials fallback. */
  name: string;
  /** Secondary line under the name. Hidden in the collapsed rail. */
  email?: string;
  /** Avatar image URL. Falls back to initials when absent or broken. */
  avatarUrl?: string;
  /**
   * Colour of the identity avatar. Defaults to the theme's `primaryColor` — the
   * signed-in account is the one thing in the navbar foot that should be
   * unmistakably *yours*, and the switcher chips beside it stay neutral so the
   * contrast reads.
   */
  avatarColor?: string;
  /**
   * Other accounts this operator can switch into, rendered as a row of chips
   * above the identity block. Omit — or pass no `onSwitchAccount` — to render
   * no switcher; a control that cannot act is worse than no control.
   */
  accounts?: AdminShellAccount[];
  /**
   * Called with the chosen account's `id`. Switching is the app's job: the
   * shell holds no session and does not know what changing one costs.
   */
  onSwitchAccount?: (accountId: string) => void;
  /** Label in front of the switcher chips. Default `"Switch to"`. */
  switchAccountLabel?: string;
  /**
   * Called by the switcher's last entry — "use another account". Present it
   * whenever signing in as somebody else is possible at all: with no
   * `accounts` this is the whole switcher, which is the usual case for a portal
   * that holds one session at a time.
   */
  onAddAccount?: () => void;
  /** Label for that entry. Default `"Use another account"`. */
  addAccountLabel?: string;
  /**
   * A pill beside the name in the dropdown's header — a plan, a role. Shown
   * there only, not in the navbar row, where width is scarce and the name is
   * what identifies the account.
   */
  badge?: ReactNode;
  /** Menu entries. With none, the block renders as static identity, not a button. */
  menu?: AdminShellUserMenuItem[];
  /**
   * A quiet last row under a divider — version, legal links. For facts about
   * the product, not actions: nothing here should be worth a click that
   * changes something.
   */
  menuFooter?: ReactNode;
  /**
   * Show the light/dark switch as the first row of the menu. Default `true`.
   *
   * It lives here rather than in the header because it is an account
   * preference, not a page control — the header is for where you are and what
   * you can do to the thing in front of you.
   */
  showColorSchemeToggle?: boolean;
}

/** The header row: brand on the left, actions on the right. */
export interface AdminShellHeaderConfig {
  /** Brand mark, left of the title. Keep it small — the header is chrome, not a banner. */
  logo?: ReactNode;
  /** Product or area name, beside the logo. */
  title?: ReactNode;
  /** Right-aligned slot — notifications, environment badge, page actions. */
  actions?: ReactNode;
}

/**
 * The element the shell renders navigation entries as.
 *
 * The shell is framework-agnostic and defaults to `"a"`. A Next.js app passes
 * `next/link` here so navigation is client-side; the shell only ever gives it
 * an `href`.
 */
export type AdminShellLinkComponent = ElementType;

export interface AdminShellProps {
  /**
   * The navigation tree, in reading order. An empty array renders the shell's
   * empty-navigation state rather than a blank navbar.
   */
  navigation: AdminShellNavSection[];
  /**
   * The current path. In a Next.js app this is `usePathname()`. The shell
   * derives every active state from it and holds no routing state of its own.
   */
  pathname: string;
  /**
   * The ground the chrome is drawn on — any CSS `background` value, including a
   * gradient.
   *
   * It is set on the shell's **root**, and the navbar and main region are
   * transparent over it, so a gradient runs unbroken from the rail across the
   * page instead of restarting at their boundary and seaming down the middle.
   *
   * Defaults to a flat scheme-aware neutral. Pass one value; the app is
   * responsible for it answering both colour schemes (a `light-dark()` or a
   * `color-mix()` expression, not two props).
   */
  surface?: string;
  /** @see AdminShellLinkComponent. Default `"a"`. */
  linkComponent?: AdminShellLinkComponent;
  /** Header contents. Omit to render an empty header row (the burger still shows). */
  header?: AdminShellHeaderConfig;
  /**
   * The trail in the header, root first. Replaces `header.title` when both are
   * given — a page states its position or its name, not both.
   */
  breadcrumbs?: AdminShellBreadcrumb[];
  /** Search control, rendered under the brand. Omit to render none. */
  search?: AdminShellSearchConfig;
  /**
   * The product mark, rendered in a navbar section exactly `headerHeight` tall
   * so it lines up with the header bar beside it. Put the logo and name here
   * rather than in `header` when the navbar is full-height (`layout="alt"`,
   * which is what the shell uses) — the brand then sits above the navigation it
   * belongs to instead of floating over the page.
   */
  brand?: ReactNode;
  /**
   * What `brand` becomes on the rail, where a wordmark will not fit. Usually
   * the same mark without the text. Falls back to `brand`, which is only right
   * if that is already a bare glyph.
   *
   * A separate prop rather than the shell picking the icon out of `brand`:
   * that node is opaque to it, and guessing which child to keep would be a rule
   * nobody could predict.
   */
  brandCollapsed?: ReactNode;
  /** The signed-in operator. Omit to render no user block. */
  user?: AdminShellUserConfig;
  /** The page. Rendered inside `AppShell.Main`. */
  children: ReactNode;
  /**
   * Whether the desktop navbar can collapse to the icon rail. Default `true`.
   *
   * Set `false` for a text-only navigation, where a rail has nothing to show —
   * the toggle disappears and the navbar keeps its full width at every desktop
   * size. The mobile drawer is unaffected; it is not the rail.
   */
  collapsible?: boolean;
  /**
   * Seeds the collapsed state in **uncontrolled** mode. Ignored once the user
   * toggles, and ignored entirely when `collapsed` is passed or `collapsible`
   * is `false`.
   */
  defaultCollapsed?: boolean;
  /**
   * Collapsed state. Passing it puts the shell in **controlled** mode: the
   * shell renders this value and never changes it on its own — respond to
   * `onCollapsedChange` and pass the new value back.
   *
   * Pick a mode at mount and keep it. Switching between controlled and
   * uncontrolled on a mounted shell is not supported: the internal state was
   * seeded from `defaultCollapsed` and never mirrored the prop, so the rail
   * would jump to that seed the moment the prop went away.
   */
  collapsed?: boolean;
  /**
   * Fired whenever the operator toggles the rail, in both modes. In controlled
   * mode this is the only way the value changes.
   */
  onCollapsedChange?: (collapsed: boolean) => void;
  /**
   * Persists the collapsed state to `localStorage` under this key. Uncontrolled
   * mode only — in controlled mode the owner decides where the value lives.
   */
  persistKey?: string;
  /** Expanded navbar width in px. Default `ADMIN_SHELL_NAVBAR_WIDTH`. */
  navbarWidth?: number;
  /** Collapsed rail width in px. Default `ADMIN_SHELL_RAIL_WIDTH`. */
  navbarCollapsedWidth?: number;
  /** Header height in px. Default `ADMIN_SHELL_HEADER_HEIGHT`. */
  headerHeight?: number;
  /** Rendered at the foot of the navbar, below the user block. */
  footer?: ReactNode;
  /**
   * Accessible name for the `<nav>` landmark. Default `"Main"`. Override only
   * when a page carries a second navigation landmark to disambiguate from.
   */
  navAriaLabel?: string;
}

/** The shell's own UI state. Nothing route-derived lives here. */
export interface AdminShellState {
  /**
   * Desktop rail state — the **uncontrolled** source of truth only. In
   * controlled mode the shell renders the `collapsed` prop and this field is
   * left at its seed value; read the effective state from `useAdminShell()`
   * or `useAdminShellCollapse()`, never from here.
   */
  collapsed: boolean;
  /** Mobile drawer state. Always shell-owned; there is no controlled equivalent. */
  mobileOpen: boolean;
  /** Keys of expanded nav groups. */
  expandedKeys: string[];
  setCollapsed: (collapsed: boolean) => void;
  setMobileOpen: (open: boolean) => void;
  toggleMobile: () => void;
  closeMobile: () => void;
  toggleExpanded: (key: string) => void;
  setExpanded: (key: string, expanded: boolean) => void;
}

export type AdminShellStore = StoreApi<AdminShellState>;

/** Stable for the shell's lifetime — consumers subscribe to slices themselves. */
export interface AdminShellStoreContextValue {
  store: AdminShellStore;
}

/**
 * The resolved configuration plus the collapse controls. Changes whenever a
 * prop or the collapsed state changes, which is also when the whole shell
 * needs to re-render, so nothing is lost by keeping them together.
 */
export interface AdminShellConfigContextValue {
  navigation: AdminShellNavSection[];
  brand: ReactNode;
  brandCollapsed: ReactNode;
  breadcrumbs: AdminShellBreadcrumb[] | undefined;
  search: AdminShellSearchConfig | undefined;
  pathname: string;
  linkComponent: AdminShellLinkComponent;
  header: AdminShellHeaderConfig | undefined;
  user: AdminShellUserConfig | undefined;
  footer: ReactNode;
  navAriaLabel: string;
  navbarWidth: number;
  navbarCollapsedWidth: number;
  headerHeight: number;
  /** The effective collapsed state, from the prop in controlled mode and the store otherwise. */
  collapsed: boolean;
  /** Whether the collapsed state is owned by the caller. */
  isControlled: boolean;
  setCollapsed: (collapsed: boolean) => void;
  toggleCollapsed: () => void;
}
