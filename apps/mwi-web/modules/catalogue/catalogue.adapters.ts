/**
 * The bridge between the backend `ProductCard` DTO and what a card renders.
 *
 * `components/ProductCard.tsx` takes `{ id, group, title, description,
 * price: number, originalPrice, image, colors }`, and that shape is kept: the UI
 * does not change, the DTO is mapped into it here, once, instead of in every grid.
 *
 * 1. **Prices are decimal strings.** The card does arithmetic on numbers, so they
 *    become numbers here, for display only. A live `deal` wins: its price is the
 *    one the shopper pays, and the regular price takes the strike-through slot.
 * 2. **Image URLs are relative and origin-less**, so they go through `mediaUrl()`,
 *    at the 640 px width a grid needs.
 * 3. **`colors` comes from `swatches`** — the swatch-displayed axis values. A value
 *    whose colour staff have not set (`swatch_hex: ""`) has nothing to draw, so it
 *    is dropped.
 * 4. **Detail is addressed by `slug`, not `id`**, and the route's first segment is
 *    cosmetic, so `group` takes `category_slug`.
 */

import type { Product } from "@/components/ProductCard";
import { mediaUrl } from "@/lib/media";
import { parseDecimal, type Decimal } from "@/lib/money";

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
 * A backend card in the shape `components/ProductCard` renders, or `null` when it
 * cannot be rendered: a product with no active variant has `price: null`, and the
 * card needs a number. Callers drop the nulls (`toCardProducts`).
 */
export function toCardProduct(card: ProductCard): Product | null {
  const regular = parseDecimal(card.price);
  if (regular === null) return null;

  const dealPrice = parseDecimal(card.deal?.price);
  const compareAt = parseDecimal(card.compare_at_price);

  return {
    id: card.slug,
    group: card.category_slug || undefined,
    title: card.name,
    description: card.short_description,
    price: dealPrice ?? regular,
    // Under a deal the regular price is the strike-through; otherwise the
    // variant's own compare-at price, when it has one.
    originalPrice: dealPrice !== null ? regular : (compareAt ?? undefined),
    image: mediaUrl(card.primary_image?.url, { width: 640 }) ?? "",
    colors: (card.swatches ?? [])
      .map((swatch) => swatch.swatch_hex)
      .filter((hex) => hex !== ""),
  };
}

/** Every renderable card, in the order the API returned them. */
export function toCardProducts(cards: ProductCard[]): Product[] {
  return cards
    .map(toCardProduct)
    .filter((product): product is Product => product !== null);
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
