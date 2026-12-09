"use client";

import { createContext, useContext } from "react";

import type { MoveDirection } from "@/lib/positions";

import type { FaqAdmin } from "./faq.types";

/**
 * What a row's cells need from the module: the whole list in server order (a
 * move is a swap with a neighbour, and a filtered view has gaps) and the one
 * shared move mutation, so every ↑/↓ waits while any move is in flight.
 *
 * Context, not props: the cells are rendered by the shell's column `render`,
 * several layers below the module.
 */
export interface FaqListContextValue {
  rows: FaqAdmin[];
  move: (id: string, direction: MoveDirection) => void;
  moving: boolean;
}

export const FaqListContext = createContext<FaqListContextValue | null>(null);

export function useFaqListContext(): FaqListContextValue {
  const value = useContext(FaqListContext);
  if (!value) {
    throw new Error("useFaqListContext must be used inside <ModuleFaq>");
  }
  return value;
}
