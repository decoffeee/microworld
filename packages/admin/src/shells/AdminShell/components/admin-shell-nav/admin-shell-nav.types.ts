import type {
  AdminShellLinkComponent,
  AdminShellNavItem,
  AdminShellNavSection,
} from "../../AdminShell.types.js";

export interface AdminShellNavProps {
  /** The navigation tree, in reading order. */
  navigation: AdminShellNavSection[];
  /** The current path, for deriving active state. */
  pathname: string;
  /** Element used for entries that carry an `href`. */
  linkComponent: AdminShellLinkComponent;
  /** Whether the navbar is collapsed to the rail. */
  collapsed: boolean;
  /** The item that owns the current path — the only one marked `aria-current`. */
  activeItem: AdminShellNavItem | undefined;
  /** Keys of open groups. */
  expandedKeys: string[];
  /** Accessible name for the `<nav>` landmark. */
  navAriaLabel: string;
  /** Toggles a nav group open or closed. */
  onToggleExpanded: (key: string) => void;
  /**
   * Called when a group is activated on the rail: opens the navbar and expands
   * that group, since the rail has nowhere to render children.
   */
  onExpandRail: (key: string) => void;
  /** Called after an entry is activated, so the mobile drawer can close. */
  onNavigate: () => void;
}

export interface AdminShellNavEntryProps extends Pick<
  AdminShellNavProps,
  | "pathname"
  | "linkComponent"
  | "collapsed"
  | "activeItem"
  | "expandedKeys"
  | "onToggleExpanded"
  | "onExpandRail"
  | "onNavigate"
> {
  /** The entry to render. */
  item: AdminShellNavItem;
  /** Nesting depth. Children render at depth 1 and never expand further. */
  depth: number;
}
