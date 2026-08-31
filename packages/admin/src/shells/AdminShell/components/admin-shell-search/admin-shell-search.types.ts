import type { AdminShellSearchConfig } from "../../AdminShell.types.js";

export interface AdminShellSearchProps {
  /** The search configuration. */
  search: AdminShellSearchConfig;
  /** Whether the navbar is collapsed to the rail — drops to an icon button. */
  collapsed: boolean;
}
