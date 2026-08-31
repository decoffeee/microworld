import type { ReactElement } from "react";

import type { AdminShellAccount } from "../../AdminShell.types.js";

export interface AdminShellAccountSwitcherProps {
  /** The accounts to switch into — never the one signed in. May be empty. */
  accounts: AdminShellAccount[];
  /** Whether the navbar is collapsed to the rail — only the button survives. */
  collapsed: boolean;
  /** Label in front of the chips. Hidden on the rail. */
  label?: string;
  /** Called with the chosen account's `id`. Without it, chips are inert. */
  onSwitchAccount?: (accountId: string) => void;
  /** Called by the menu's last entry — signing in as somebody else. */
  onAddAccount?: () => void;
  /** Label for that entry. */
  addAccountLabel: string;
}

export interface AdminShellAccountMenuProps {
  /** The accounts listed in the dropdown. */
  accounts: AdminShellAccount[];
  /** Where the dropdown opens relative to its trigger. */
  position: "top-end" | "right-end";
  /** The control that opens it. Must accept a ref — it becomes `Menu.Target`. */
  children: ReactElement;
  /** Called with the chosen account's `id`. */
  onSwitchAccount?: (accountId: string) => void;
  /** Called by the last entry, when the shell was given one. */
  onAddAccount?: () => void;
  /** Label for that entry. */
  addAccountLabel: string;
}
