"use client";

import { createContext, useContext } from "react";

import type {
  AdminShellConfigContextValue,
  AdminShellStoreContextValue,
} from "./AdminShell.types.js";

// Two contexts, for the same reason DataTableWrapper has two: the store context
// is a constant for the shell's lifetime, so anything reading only the store
// never re-renders on a config change.
export const AdminShellConfigContext =
  createContext<AdminShellConfigContextValue | null>(null);
AdminShellConfigContext.displayName = "AdminShellConfigContext";

export const AdminShellStoreContext =
  createContext<AdminShellStoreContextValue | null>(null);
AdminShellStoreContext.displayName = "AdminShellStoreContext";

export function useAdminShellConfigContext(): AdminShellConfigContextValue {
  const ctx = useContext(AdminShellConfigContext);
  if (!ctx) {
    throw new Error("useAdminShell must be used inside <AdminShell>");
  }
  return ctx;
}

export function useAdminShellStoreContext(): AdminShellStoreContextValue {
  const ctx = useContext(AdminShellStoreContext);
  if (!ctx) {
    throw new Error("useAdminShellStore must be used inside <AdminShell>");
  }
  return ctx;
}
