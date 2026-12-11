"use client";

import { createContext, useContext } from "react";

import type {
  CategoryOption,
  HomeSectionAdmin,
  HomeSectionMoveDirection,
  HomeSectionServerErrors,
} from "./home-browse.types";

/**
 * What the cells and the form reach for from inside the shell, which renders
 * them itself and so cannot pass them props — the hero module's seam.
 */
export interface HomeBrowseContextValue {
  /** The full list in server order — what a move is planned against. */
  rows: HomeSectionAdmin[];
  /** `meta.count`, for the `n / 12` header. */
  total: number;
  /** The ids the storefront shows now; `undefined` until the public read answers. */
  shown: Set<string> | undefined;
  /** Every category with its path, keyed by id. */
  categories: Map<string, CategoryOption>;
  onMove: (id: string, direction: HomeSectionMoveDirection) => void;
  /** A move is in flight: every ↑/↓ waits. */
  movePending: boolean;
  /** The last failed save, for inline field messages. */
  serverErrors: HomeSectionServerErrors | null;
  /** Forgets the last refusal — a newly opened form starts clean. */
  clearServerErrors: () => void;
  /** The taxonomy's categories are still loading. */
  categoriesLoading: boolean;
}

export const HomeBrowseContext = createContext<HomeBrowseContextValue | null>(
  null,
);
HomeBrowseContext.displayName = "HomeBrowseContext";

export function useHomeBrowseContext(): HomeBrowseContextValue {
  const value = useContext(HomeBrowseContext);
  if (!value) {
    throw new Error(
      "useHomeBrowseContext must be used inside ModuleHomeBrowse",
    );
  }
  return value;
}
