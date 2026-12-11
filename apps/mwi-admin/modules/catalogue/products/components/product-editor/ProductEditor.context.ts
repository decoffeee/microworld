"use client";

import { createContext, useContext } from "react";

import type { ProductEditorContextValue } from "./ProductEditor.types";

export const ProductEditorContext =
  createContext<ProductEditorContextValue | null>(null);

/** The editor's non-form state. Throws outside `<ProductEditor>`. */
export function useProductEditor(): ProductEditorContextValue {
  const value = useContext(ProductEditorContext);
  if (!value) {
    throw new Error("useProductEditor must be used inside <ProductEditor>.");
  }
  return value;
}
