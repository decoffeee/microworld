"use client";

import { createContext, useContext } from "react";

export interface DataTableShellContextValue<T = unknown> {
  activeTab: number;
  setActiveTab: (index: number) => void;
  /** Derived from store selection + current rows — never stored separately. */
  selectedRecords: T[];
}

// Rows are `unknown` at the context boundary; `useDataTableShellContext<T>()`
// narrows them at the point of use, where the caller knows the row type.
export const DataTableShellContext =
  createContext<DataTableShellContextValue<unknown> | null>(null);
DataTableShellContext.displayName = "DataTableShellContext";

export function useDataTableShellContext<
  T = unknown,
>(): DataTableShellContextValue<T> {
  const ctx = useContext(DataTableShellContext);
  if (!ctx)
    throw new Error(
      "useDataTableShellContext must be used inside <DataTableShell>",
    );
  return ctx as DataTableShellContextValue<T>;
}
