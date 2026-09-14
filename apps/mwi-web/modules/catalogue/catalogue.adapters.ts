/**
 * The bridge between the backend `ProductCard` DTO and what a card renders.
 *
 * `components/ProductCard.tsx` currently takes `{ id, title, description,
 * price: number, originalPrice, image, colors }` — a fixture shape. The DTO differs
 * in four ways that each matter, and this is where each is dealt with once instead
 * of in every grid:
 *
 * 1. **Prices are decimal strings, not numbers.** They stay strings here. Nothing
 *    in the app parses one except to format it for display.
 * 2. **Image URLs are relative and origin-less**, so they go through `mediaUrl()`.
 * 3. **`colors` has no backend source at all.** There is no colour field. Colour
 *    exists only if the admin modelled it as a variant-axis attribute, in which
 *    case it arrives generically through `coordinates` on the detail page — never on
 *    a card. The swatch row is deleted rather than fed a guess.
 * 4. **Detail is addressed by `slug`, not `id`**, and the route's first segment is
 *    cosmetic, so it takes `category_slug`.
 */

import { mediaUrl } from "@/lib/media";
import type { Decimal } from "@/lib/money";

import type { Availability, ProductCard } from "./catalogue.types";

/** What a card actually needs. No `colors`: there is no source for it. */
export interface ProductCardView {
  id: string;
  slug: string;
  href: string;
  title: string;
  description: string;
  brandName: string;
  /** Decimal string, or null when the product has no active variant. */
  price: Decimal | null;
  /** The static strike-through. No schedule behind it — never imply a deadline. */
  compareAtPrice: Decimal | null;
  /** Absolute URL, or null. Null is normal; render a placeholder, not an error. */
  imageUrl: string | null;
  imageAlt: string;
  availability: Availability;
  isFeatured: boolean;
}

/**
 * The product detail route.
 *
 * `/[group]/[id]` is the existing shape and is kept. `group` is **cosmetic** — the
 * API addresses detail by slug alone — so it carries `category_slug` purely so the
 * URL reads like a place. The second segment is the slug, which is what actually
 * resolves.
 *
 * `category_slug` can be empty in principle; `product` keeps the URL well-formed
 * rather than emitting `//slug`.
 */
export function productHref(
  product: Pick<ProductCard, "slug" | "category_slug">,
) {
  const group = product.category_slug || "product";
  return `/${encodeURIComponent(group)}/${encodeURIComponent(product.slug)}`;
}

export function toProductCardView(product: ProductCard): ProductCardView {
  return {
    id: product.id,
    slug: product.slug,
    href: productHref(product),
    title: product.name,
    description: product.short_description,
    brandName: product.brand_name,
    price: product.price ?? null,
    compareAtPrice: product.compare_at_price ?? null,
    imageUrl: mediaUrl(product.primary_image?.url),
    // Falls back to the product name rather than "": a gallery's or grid's image
    // is not decorative, and an empty alt on it is a real accessibility failure.
    imageAlt: product.primary_image?.alt_text?.trim() || product.name,
    availability: product.availability,
    isFeatured: product.is_featured,
  };
}

export function toProductCardViews(products: ProductCard[]): ProductCardView[] {
  return products.map(toProductCardView);
}

/**
 * Shopper-facing wording for each availability value.
 *
 * `low_stock` is named honestly instead of being folded into "In stock": it is the
 * one value that changes a shopper's behaviour, and it is also what makes
 * `?in_stock=true` returning a `low_stock` product legible rather than confusing.
 */
export const AVAILABILITY_LABEL: Record<Availability, string> = {
  in_stock: "In stock",
  low_stock: "Only a few left",
  out_of_stock: "Out of stock",
};

export function isPurchasable(availability: Availability): boolean {
  return availability !== "out_of_stock";
}
