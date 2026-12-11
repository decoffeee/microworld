import type { Metadata } from "next";

import { Hydrate } from "@/components/Hydrate";

import { ProductView } from "./ProductView";
import {
  loadProduct,
  productJsonLd,
  productMetadata,
  toJsonLdScript,
} from "./product.seo";
import type { ModuleProductProps } from "./types";

export async function generateMetadata({
  params,
}: ModuleProductProps): Promise<Metadata> {
  const { id } = await params;
  const product = await loadProduct(id);
  return product ? productMetadata(product) : {};
}

/**
 * The product page, server-rendered with the product (and the nav from the
 * layout). An unknown slug is a real 404 from here.
 *
 * The JSON-LD goes through `dangerouslySetInnerHTML` because a script's body
 * cannot be set any other way in React; it is our own `JSON.stringify` output
 * with `<` escaped (`toJsonLdScript`), never HTML.
 */
export async function ModuleProduct({ params }: ModuleProductProps) {
  const { id } = await params;
  const product = await loadProduct(id);

  return (
    <>
      {product && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: toJsonLdScript(productJsonLd(product)),
          }}
        />
      )}
      <Hydrate>
        <ProductView />
      </Hydrate>
    </>
  );
}
