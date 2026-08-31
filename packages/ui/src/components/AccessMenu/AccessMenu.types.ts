/** Who can reach a module, ordered from most closed to most open. */
export type AccessLevel = "private" | "restricted" | "organization" | "public";

export interface AccessAccount {
  id: string;
  name: string;
  email?: string;
  avatarUrl?: string;
}

export interface AccessRole {
  id: string;
  name: string;
}

export interface AccessMenuData {
  level: AccessLevel;
  /** Individuals granted access on top of `level`. */
  accounts?: AccessAccount[];
  /** Roles granted access on top of `level`. */
  roles?: AccessRole[];
}

/** Emitted when the operator picks a different level. */
export interface AccessMenuChange {
  level: AccessLevel;
}

export interface AccessMenuProps {
  data: AccessMenuData;
  /** Omit to render the menu read-only — the level options become facts, not levers. */
  onChange?: (change: AccessMenuChange) => void;
  /** When set, the menu offers a copy-link item. */
  shareUrl?: string;
}
