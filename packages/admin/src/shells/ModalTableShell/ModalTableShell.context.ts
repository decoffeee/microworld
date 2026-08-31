"use client";

import { createContext, useContext } from "react";
import type { ModalTableShellContextValue } from "./ModalTableShell.types.js";

// The context is deliberately generic-erased. Unlike DataTableShell's, this
// value is *invariant* in T — `openEditModal` consumes a row while `records`
// produces one — so no concrete type is assignable in both directions and
// `unknown` will not do. `useModalTableShellContext<T>()` restores the row type
// at the point of use, where the caller is the one that knows it.
export const ModalTableShellContext =
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  createContext<ModalTableShellContextValue<any> | null>(null);
ModalTableShellContext.displayName = "ModalTableShellContext";

export function useModalTableShellContext<
  T extends object,
>(): ModalTableShellContextValue<T> {
  const ctx = useContext(ModalTableShellContext);
  if (!ctx)
    throw new Error(
      "useModalTableShellContext must be used inside <ModalTableShell>",
    );
  return ctx as ModalTableShellContextValue<T>;
}
