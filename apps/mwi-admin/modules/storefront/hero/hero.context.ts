"use client";

import { createContext, useContext } from "react";

import type {
  HeroMoveDirection,
  HeroServerErrors,
  HeroSlideAdmin,
} from "./hero.types";

/**
 * What the cells and the form reach for from inside the shell.
 *
 * The shell renders `columns` and the modal forms itself, so none of them can
 * take props from `ModuleHero`. A context provided around the shell is the
 * seam — and it is what lets `HERO_COLUMNS` stay a module-scope constant
 * instead of being rebuilt on every list refetch.
 */
export interface HeroContextValue {
  /** The full list in server order — what a move is planned against. */
  rows: HeroSlideAdmin[];
  /** `meta.count`, for the `n / 20` header. */
  total: number;
  onMove: (id: string, direction: HeroMoveDirection) => void;
  /** A move is in flight: every ↑/↓ waits. */
  movePending: boolean;
  /** The last failed save, for inline field messages. */
  serverErrors: HeroServerErrors | null;
}

export const HeroContext = createContext<HeroContextValue | null>(null);
HeroContext.displayName = "HeroContext";

export function useHeroContext(): HeroContextValue {
  const value = useContext(HeroContext);
  if (!value) throw new Error("useHeroContext must be used inside ModuleHero");
  return value;
}
