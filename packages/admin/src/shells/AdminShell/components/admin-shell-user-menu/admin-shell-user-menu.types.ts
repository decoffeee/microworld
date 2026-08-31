import type {
  AdminShellLinkComponent,
  AdminShellUserConfig,
} from "../../AdminShell.types.js";

export interface AdminShellUserMenuProps {
  /** The signed-in operator. */
  user: AdminShellUserConfig;
  /** Whether the navbar is collapsed to the rail — hides the name and email. */
  collapsed: boolean;
  /** Element used for menu entries that carry an `href`. */
  linkComponent: AdminShellLinkComponent;
}
