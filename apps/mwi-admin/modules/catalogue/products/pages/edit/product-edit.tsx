"use client";

import { useParams } from "next/navigation";

import {
  ProductEditFailure,
  ProductEditLoading,
  ProductEditNotFound,
} from "../../components/product-edit-states";
import { ProductEditor } from "../../components/product-editor";
import { productsHttpStatus } from "../../products.constants";
import { useProduct } from "../../products.hooks";

/**
 * `/catalogue/products/[id]` — the product editor, on a saved product.
 *
 * This file only gets the record on screen; `ProductEditor` is the page.
 *
 * The load states are shown **only while there is no record yet**. Once the
 * editor is up, a background refetch that fails must not swap it for an error
 * screen — that would throw away whatever the operator had typed.
 */
export function ModuleProductEdit() {
  const { id } = useParams<{ id: string }>();
  const { data: product, error, isError, refetch } = useProduct(id);

  if (!product) {
    if (!isError) return <ProductEditLoading />;
    if (productsHttpStatus(error) === 404) return <ProductEditNotFound />;
    return <ProductEditFailure onRetry={() => void refetch()} />;
  }

  // Keyed by id: the editor reads its starting values once, at mount.
  return <ProductEditor key={product.id} initialProduct={product} />;
}

export default ModuleProductEdit;
