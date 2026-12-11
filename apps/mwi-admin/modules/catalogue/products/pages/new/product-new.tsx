"use client";

import { ProductEditor } from "../../components/product-editor";

/**
 * `/catalogue/products/new` — the product editor, empty.
 *
 * The same page as `/catalogue/products/[id]`: everything can be filled in
 * before anything is saved, and the first Save creates the draft with all of
 * it. Nothing exists on the server until then, so abandoning the page leaves
 * no half-made product behind.
 */
export function ModuleProductNew() {
  return <ProductEditor initialProduct={null} />;
}

export default ModuleProductNew;
