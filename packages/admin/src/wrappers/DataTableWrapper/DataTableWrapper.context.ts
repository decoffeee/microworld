"use client";

import { createContext, useContext } from "react";
import type {
  DataTableDataContextValue,
  DataTableStoreContextValue,
} from "./DataTableWrapper.types.js";

// `unknown` rather than a row generic: DataTableDataContextValue<T> is covariant
// in T (rows: T[]), so any concrete instantiation is assignable to this.
export const DataTableDataContext =
  createContext<DataTableDataContextValue<unknown> | null>(null);
DataTableDataContext.displayName = "DataTableDataContext";

export const DataTableStoreContext =
  createContext<DataTableStoreContextValue | null>(null);
DataTableStoreContext.displayName = "DataTableStoreContext";

export function useDataTableDataContext<
  T = unknown,
>(): DataTableDataContextValue<T> {
  const ctx = useContext(DataTableDataContext);
  if (!ctx)
    throw new Error("useTableData must be used inside <DataTableWrapper>");
  return ctx as DataTableDataContextValue<T>;
}

export function useDataTableStoreContext(): DataTableStoreContextValue {
  const ctx = useContext(DataTableStoreContext);
  if (!ctx)
    throw new Error("useTableStore must be used inside <DataTableWrapper>");
  return ctx;
}
