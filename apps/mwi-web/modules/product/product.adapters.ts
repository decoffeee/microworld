/**
 * `ProductDetailPublic` → `PropProductData`, the shape the product page already
 * renders. The page's components do not change; this is the only place that knows
 * both shapes.
 *
 * Everything shown is the **default variant's** (`is_default`): the page has no
 * variant picker, so price, SKU, stock and deal always describe that variant.
 */

import { exploreScopeHref } from "@/config/navigation";
import { mediaUrl } from "@/lib/media";
import { formatNpr, type Decimal } from "@/lib/money";
import {
  galleryFor,
  groupSpecifications,
  pickDefaultVariant,
  type NavDepartment,
  type ProductDetailPublic,
  type VariantPublic,
} from "@/modules/catalogue";

import type { PropProductData } from "./types";

/** The symbol the product page already prints before every amount. */
const CURRENCY = "रु";

/** `4,38,000` — en-IN grouping, no symbol (the page prints `CURRENCY` itself). */
function amount(value: Decimal | null | undefined): string {
  return formatNpr(value, { withSymbol: false });
}

/**
 * Department → category chain, from the cached navigation, for a category slug.
 * Empty when navigation has not loaded or the category is not in it.
 */
export function breadcrumbsFor(
  categorySlug: string,
  departments: NavDepartment[] | undefined,
): PropProductData["breadcrumbs"] {
  for (const department of departments ?? []) {
    const byId = new Map(department.categories.map((c) => [c.id, c]));
    const leaf = department.categories.find((c) => c.slug === categorySlug);
    if (!leaf) continue;

    const chain = [leaf];
    let parent = leaf.parent ? byId.get(leaf.parent) : undefined;
    while (parent && !chain.includes(parent)) {
      chain.unshift(parent);
      parent = parent.parent ? byId.get(parent.parent) : undefined;
    }

    return [
      {
        label: department.name,
        href: exploreScopeHref({ department: department.slug }),
      },
      ...chain.map((category) => ({
        label: category.name,
        href: exploreScopeHref({ category: category.slug }),
      })),
    ];
  }
  return [];
}

/** Distinct swatch values across every variant, in display order. */
function colourOptions(variants: VariantPublic[]) {
  const seen = new Map<string, { name: string; hex: string }>();
  for (const variant of variants) {
    for (const coordinate of variant.coordinates ?? []) {
      if (coordinate.display_as !== "swatch" || !coordinate.swatch_hex)
        continue;
      const key = `${coordinate.code}:${coordinate.value}`;
      if (!seen.has(key)) {
        seen.set(key, { name: coordinate.value, hex: coordinate.swatch_hex });
      }
    }
  }
  return [...seen.values()];
}

/** Product-level attributes as `label: value unit`. */
function specHighlights(detail: ProductDetailPublic) {
  return (detail.attributes ?? []).map((attribute) => ({
    label: attribute.attribute,
    value: attribute.unit
      ? `${attribute.value} ${attribute.unit}`
      : attribute.value,
  }));
}

/** The spec sheet flattened group by group, each group in `display_order`. */
function specifications(detail: ProductDetailPublic) {
  return groupSpecifications(detail.specifications ?? []).flatMap(
    (group) => group.rows,
  );
}

export function toProductData(
  detail: ProductDetailPublic,
  departments: NavDepartment[] | undefined,
): PropProductData {
  const variant = pickDefaultVariant(detail.variants ?? []);
  const deal = variant?.deal ?? null;

  // Under a deal the regular price is the strike-through; otherwise the
  // variant's compare-at price, when it has one.
  const strike = deal ? variant?.price : variant?.compare_at_price;

  return {
    id: detail.id,
    productCode: variant?.sku ?? "",
    offerCode: deal?.code || undefined,
    brand: detail.brand?.name ?? detail.brand_name,
    brandLogo: mediaUrl(detail.brand?.logo_url) ?? "",
    breadcrumbs: breadcrumbsFor(detail.category_slug, departments),
    shortName: detail.name,
    fullName: detail.short_description || detail.name,
    images: galleryFor(detail.images ?? [], variant?.id ?? null)
      .map((image) => mediaUrl(image.url, { width: 1024 }))
      .filter((url): url is string => url !== null),
    colorOptions: colourOptions(detail.variants ?? []),
    // "—" when there is no active variant: never NaN, and the page shows the
    // out-of-stock state below.
    price: amount(deal?.price ?? variant?.price),
    mrp: strike ? amount(strike) : "",
    dealEndsAt: deal?.ends_at,
    currency: CURRENCY,
    inStock: variant ? variant.availability !== "out_of_stock" : false,
    // No backend field (D7): kept as the page had it.
    freeShipping: true,
    rating: detail.rating_average ?? 0,
    reviewCount: detail.rating_count ?? 0,
    // No backend source, and not rendered anywhere on the page.
    ratingAudience: "",
    ratingEmojis: [],
    ratingBreakdown: [],
    // `""` falls back to the hero reel on the page, as before.
    videoUrl: detail.video_url ?? "",
    specHighlights: specHighlights(detail),
    specifications: specifications(detail),
    // Prices are VAT-inclusive by contract.
    vatInclusive: true,
  };
}
