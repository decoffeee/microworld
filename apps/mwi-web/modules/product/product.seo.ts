/**
 * The product page's search presence: its `<head>` metadata and its schema.org
 * `Product` record. Server-only helpers for `index.tsx`.
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { absoluteUrl, authoredTitle } from "@/config/site";
import { ERROR, isApiError } from "@/lib/errors";
import { mediaUrl } from "@/lib/media";
import { getRequestQueryClient } from "@/lib/serverQueryClient";
import { productHref } from "@/modules/catalogue/catalogue.adapters";
import { fetchProductDetailOnServer } from "@/modules/catalogue/catalogue.prefetch";
import type {
  Availability,
  ProductDetailPublic,
} from "@/modules/catalogue/catalogue.types";

/**
 * The product for this request, read once (metadata and page share the
 * request's query client).
 *
 * A 404 — draft, archived, unknown — renders not-found **with a 404 status**,
 * so a crawler drops the URL. Any other failure returns `null`: the page still
 * renders, and the browser fetches the product itself (and shows the error
 * boundary if the outage is real), as it did before server rendering.
 */
export async function loadProduct(
  slug: string,
): Promise<ProductDetailPublic | null> {
  try {
    return await fetchProductDetailOnServer(
      await getRequestQueryClient(),
      slug,
    );
  } catch (thrown) {
    if (isApiError(thrown) && thrown.code === ERROR.NOT_FOUND) notFound();
    return null;
  }
}

function primaryImageUrl(product: ProductDetailPublic): string | null {
  return mediaUrl(product.primary_image?.url, { width: 1024 });
}

export function productMetadata(product: ProductDetailPublic): Metadata {
  const title = product.meta_title || product.name;
  const description =
    product.meta_description || product.short_description || undefined;
  const path = productHref(product);
  const image = primaryImageUrl(product);

  return {
    title: authoredTitle(title),
    description,
    // The first URL segment is cosmetic (`/[group]/[id]`); the canonical one is
    // the category's, which is what every card links to.
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      title,
      description,
      url: path,
      images: image
        ? [{ url: image, alt: product.primary_image?.alt_text || product.name }]
        : undefined,
    },
  };
}

const SCHEMA_AVAILABILITY: Record<Availability, string> = {
  in_stock: "https://schema.org/InStock",
  low_stock: "https://schema.org/LimitedAvailability",
  out_of_stock: "https://schema.org/OutOfStock",
};

/**
 * schema.org `Product`, so a search result can show price, stock and rating.
 * The offer is the default variant's — the price the page shows — with a live
 * campaign's deal price when there is one. NPR throughout (`lib/money.ts`).
 */
export function productJsonLd(product: ProductDetailPublic) {
  const variant =
    product.variants.find((candidate) => candidate.is_default) ??
    product.variants[0];
  const images = product.images
    .map((image) => mediaUrl(image.url, { width: 1024 }))
    .filter((url): url is string => url !== null);
  const primary = primaryImageUrl(product);

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description:
      product.short_description || product.meta_description || undefined,
    image: images.length > 0 ? images : primary ? [primary] : undefined,
    sku: variant?.sku,
    brand: { "@type": "Brand", name: product.brand.name },
    offers: variant
      ? {
          "@type": "Offer",
          url: absoluteUrl(productHref(product)),
          priceCurrency: "NPR",
          price: variant.deal?.price ?? variant.price,
          availability: SCHEMA_AVAILABILITY[variant.availability],
        }
      : undefined,
    aggregateRating:
      product.rating_count > 0 && product.rating_average
        ? {
            "@type": "AggregateRating",
            ratingValue: product.rating_average,
            reviewCount: product.rating_count,
          }
        : undefined,
  };
}

/**
 * The JSON-LD as a script body. `<` is escaped so no field — product names are
 * staff-entered text — can close the script element early.
 */
export function toJsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
