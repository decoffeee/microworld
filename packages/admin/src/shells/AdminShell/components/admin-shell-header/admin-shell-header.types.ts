import type { Ref } from "react";

import type {
  AdminShellBreadcrumb,
  AdminShellHeaderConfig,
  AdminShellLinkComponent,
} from "../../AdminShell.types.js";

export interface AdminShellHeaderProps {
  /**
   * Attached to the burger. Escape-closing the mobile drawer returns focus
   * here, so the operator lands back on the control they opened it with.
   */
  burgerRef: Ref<HTMLButtonElement>;
  /** Header contents. Omitted config still renders the burger and the toggle. */
  header: AdminShellHeaderConfig | undefined;
  /** The trail. Takes the header's left side when present. */
  breadcrumbs: AdminShellBreadcrumb[] | undefined;
  /** Element used for crumbs that carry an `href`. */
  linkComponent: AdminShellLinkComponent;
  /** Whether the mobile drawer is open. */
  mobileOpen: boolean;
  /** Toggles the mobile drawer. */
  onToggleMobile: () => void;
}
