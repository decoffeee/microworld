/**
 * Catalogue fixtures. **Deleted in Phase 8**, along with every `FIXTURES_ENABLED`
 * branch in `catalogue.api.ts` and the old `DUMMY_PRODUCTS` arrays in
 * `modules/home/api/products.ts` and `modules/explore/api/products.ts`.
 *
 * These are shaped to exercise the awkward states, not to look good in a
 * screenshot:
 *
 * - a product with **no price** (no active variant) — `price: null` on a card,
 * - a product whose default-variant price sits **outside** a filtered range,
 * - a `low_stock` and an `out_of_stock` product, so both badges get rendered,
 * - a product with **no `primary_image`**, so the placeholder path is real,
 * - variants with an **incomplete axis**, which the contract permits and the picker
 *   must survive,
 * - a variant-scoped image, so the gallery's filtering is actually tested.
 */

import type { Paginated } from "@/lib/envelope";
import { fixtureDelay, fixtureError } from "@/lib/mode";
import { ERROR } from "@/lib/errors";

import { productQueryParams } from "./catalogue.api";
import type {
  BrandPublic,
  Facets,
  NavDepartment,
  ProductCard,
  ProductDetailPublic,
  ProductQuery,
} from "./catalogue.types";

/* -------------------------------------------------------------------------- */
/* Navigation                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Note the shape: `categories` is **flat**, with `parent` doing the nesting, which
 * is exactly what the endpoint returns. A fixture that returned a pre-built tree
 * would let a bug in `buildCategoryTree` ship unnoticed.
 */
const NAVIGATION: NavDepartment[] = [
  {
    id: "dep-computing",
    name: "Computing",
    slug: "computing",
    display_order: 0,
    categories: [
      {
        id: "cat-laptops",
        name: "Laptops",
        slug: "laptops",
        parent: null,
        display_order: 0,
      },
      {
        id: "cat-gaming-laptops",
        name: "Gaming Laptops",
        slug: "gaming-laptops",
        parent: "cat-laptops",
        display_order: 0,
      },
      {
        id: "cat-ultrabooks",
        name: "Ultrabooks",
        slug: "ultrabooks",
        parent: "cat-laptops",
        display_order: 1,
      },
      {
        id: "cat-desktops",
        name: "Desktops",
        slug: "desktops",
        parent: null,
        display_order: 1,
      },
      {
        id: "cat-monitors",
        name: "Monitors",
        slug: "monitors",
        parent: null,
        display_order: 2,
      },
      // An active child whose parent is NOT in this list — the orphan case
      // `buildCategoryTree` has to promote to a root rather than drop.
      {
        id: "cat-orphan",
        name: "Refurbished",
        slug: "refurbished",
        parent: "cat-deactivated",
        display_order: 3,
      },
    ],
  },
  {
    id: "dep-mobile",
    name: "Mobile",
    slug: "mobile",
    display_order: 1,
    categories: [
      {
        id: "cat-phones",
        name: "Phones",
        slug: "phones",
        parent: null,
        display_order: 0,
      },
      {
        id: "cat-tablets",
        name: "Tablets",
        slug: "tablets",
        parent: null,
        display_order: 1,
      },
    ],
  },
  {
    id: "dep-accessories",
    name: "Accessories",
    slug: "accessories",
    display_order: 2,
    categories: [
      {
        id: "cat-keyboards",
        name: "Keyboards",
        slug: "keyboards",
        parent: null,
        display_order: 0,
      },
      {
        id: "cat-audio",
        name: "Headphones & Audio",
        slug: "audio",
        parent: null,
        display_order: 1,
      },
    ],
  },
];

const BRANDS: BrandPublic[] = [
  {
    id: "brand-apple",
    name: "Apple",
    slug: "apple",
    logo_url: "/api/v1/inventory/brands/brand-apple/logo/",
  },
  {
    id: "brand-asus",
    name: "ASUS",
    slug: "asus",
    logo_url: "/api/v1/inventory/brands/brand-asus/logo/",
  },
  { id: "brand-lenovo", name: "Lenovo", slug: "lenovo", logo_url: null },
  { id: "brand-dell", name: "Dell", slug: "dell", logo_url: null },
  { id: "brand-samsung", name: "Samsung", slug: "samsung", logo_url: null },
];

/* -------------------------------------------------------------------------- */
/* Products                                                                   */
/* -------------------------------------------------------------------------- */

function image(id: string, alt: string) {
  return { url: `/api/v1/inventory/images/${id}/file/`, alt_text: alt };
}

const PRODUCTS: ProductCard[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    name: "MacBook Air M3",
    slug: "macbook-air-m3",
    brand_name: "Apple",
    category_slug: "ultrabooks",
    short_description: "13-inch, M3, all-day battery.",
    is_featured: true,
    price: "215000.00",
    compare_at_price: "229000.00",
    availability: "in_stock",
    primary_image: image("img-mba", "MacBook Air M3 front view"),
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    name: "ASUS ROG Strix G16",
    slug: "asus-rog-strix-g16",
    brand_name: "ASUS",
    category_slug: "gaming-laptops",
    short_description: "RTX 4070, 240Hz, i9-14900HX.",
    is_featured: true,
    price: "329000.00",
    compare_at_price: null,
    availability: "low_stock",
    primary_image: image("img-rog", "ASUS ROG Strix G16 open on a desk"),
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    name: "Lenovo ThinkPad X1 Carbon",
    slug: "lenovo-thinkpad-x1-carbon",
    brand_name: "Lenovo",
    category_slug: "ultrabooks",
    short_description: "14-inch business ultrabook, 1.09kg.",
    is_featured: false,
    price: "248000.00",
    compare_at_price: "265000.00",
    availability: "out_of_stock",
    primary_image: image("img-x1", "ThinkPad X1 Carbon lid closed"),
  },
  {
    // No active variant, so no price. The card must render without one.
    id: "44444444-4444-4444-8444-444444444444",
    name: "Dell UltraSharp U2723QE",
    slug: "dell-ultrasharp-u2723qe",
    brand_name: "Dell",
    category_slug: "monitors",
    short_description: "27-inch 4K IPS Black, USB-C hub.",
    is_featured: false,
    price: null,
    compare_at_price: null,
    availability: "out_of_stock",
    primary_image: image("img-u27", "Dell UltraSharp on a stand"),
  },
  {
    // No image at all — the placeholder path, which is normal and not an error.
    id: "55555555-5555-4555-8555-555555555555",
    name: "Samsung Galaxy Tab S9",
    slug: "samsung-galaxy-tab-s9",
    brand_name: "Samsung",
    category_slug: "tablets",
    short_description: "11-inch AMOLED, S Pen included.",
    is_featured: false,
    price: "89000.00",
    compare_at_price: "95000.00",
    availability: "in_stock",
    primary_image: null,
  },
  {
    id: "66666666-6666-4666-8666-666666666666",
    name: "Keychron K2 Pro",
    slug: "keychron-k2-pro",
    brand_name: "Keychron",
    category_slug: "keyboards",
    short_description: "75% hot-swappable mechanical, QMK.",
    is_featured: true,
    price: "18500.00",
    compare_at_price: "21000.00",
    availability: "in_stock",
    primary_image: image("img-k2", "Keychron K2 Pro from above"),
  },
];

const FACETS: Facets = {
  brands: [
    { id: "brand-apple", name: "Apple", slug: "apple", product_count: 1 },
    { id: "brand-asus", name: "ASUS", slug: "asus", product_count: 1 },
    { id: "brand-lenovo", name: "Lenovo", slug: "lenovo", product_count: 1 },
    { id: "brand-dell", name: "Dell", slug: "dell", product_count: 1 },
    { id: "brand-samsung", name: "Samsung", slug: "samsung", product_count: 1 },
  ],
  price: { min: "18500.00", max: "329000.00" },
  /**
   * Populated only for a category-scoped query below — mirroring the contract,
   * where attribute facets compute **only** when `?category=` scopes the listing to
   * a type-bound category. An unscoped or search-only listing gets `[]` here, and
   * the panel has to say why rather than render nothing.
   */
  attributes: [
    {
      attribute_id: "attr-ram",
      name: "RAM",
      code: "ram",
      value_type: "integer",
      unit: "GB",
      values: [
        {
          id: "val-ram-16",
          value_text: "16",
          value_number: 16,
          product_count: 2,
        },
        {
          id: "val-ram-32",
          value_text: "32",
          value_number: 32,
          product_count: 1,
        },
      ],
    },
    {
      attribute_id: "attr-storage",
      name: "Storage",
      code: "storage",
      value_type: "integer",
      unit: "GB",
      values: [
        {
          id: "val-st-512",
          value_text: "512",
          value_number: 512,
          product_count: 2,
        },
        {
          id: "val-st-1024",
          value_text: "1024",
          value_number: 1024,
          product_count: 1,
        },
      ],
    },
  ],
};

const DEFAULT_PAGE_SIZE = 20;

export async function fetchNavigation(): Promise<NavDepartment[]> {
  return fixtureDelay(NAVIGATION);
}

export async function fetchBrands(): Promise<BrandPublic[]> {
  return fixtureDelay(BRANDS);
}

/**
 * Applies the filters the real endpoint applies, so the explore page's URL state
 * actually drives something while the backend is unreachable.
 *
 * `price_min`/`price_max` are matched against the **card's** price here, which is
 * the default variant's. The real API matches against *any* variant, which is why a
 * filtered result can legitimately display an out-of-range price — so this fixture
 * is deliberately the *stricter* of the two and cannot reproduce that surprise.
 * Open question #10 tracks it; it is not reproducible client-side.
 */
export async function fetchProducts(
  query: ProductQuery = {},
): Promise<Paginated<ProductCard>> {
  // Exercises the same param building the live path uses, so a bug there surfaces
  // in fixtures mode too rather than only after cutover.
  productQueryParams(query);

  if (
    query.ordering &&
    !["newest", "price_asc", "price_desc", "featured", "name"].includes(
      query.ordering,
    )
  ) {
    fixtureError(ERROR.VALIDATION_ERROR, "Invalid input.", {
      details: { ordering: ["Not a valid ordering."] },
    });
  }

  let rows = [...PRODUCTS];

  if (query.category) {
    rows = rows.filter((row) => row.category_slug === query.category);
  }
  if (query.brands && query.brands.length > 0) {
    const wanted = new Set(query.brands.map((slug) => slug.toLowerCase()));
    rows = rows.filter((row) => wanted.has(row.brand_name.toLowerCase()));
  }
  if (query.featured) {
    rows = rows.filter((row) => row.is_featured);
  }
  if (query.in_stock) {
    // Includes low_stock, exactly as the real filter does.
    rows = rows.filter((row) => row.availability !== "out_of_stock");
  }
  if (query.price_min) {
    const min = Number(query.price_min);
    rows = rows.filter((row) => row.price !== null && Number(row.price) >= min);
  }
  if (query.price_max) {
    const max = Number(query.price_max);
    rows = rows.filter((row) => row.price !== null && Number(row.price) <= max);
  }
  if (query.q) {
    const term = query.q.toLowerCase();
    rows = rows.filter(
      (row) =>
        row.name.toLowerCase().includes(term) ||
        row.brand_name.toLowerCase().includes(term) ||
        row.category_slug.includes(term),
    );
  }

  const ordering = query.ordering ?? "newest";
  const price = (row: ProductCard) =>
    row.price === null ? Infinity : Number(row.price);
  if (ordering === "price_asc") rows.sort((a, b) => price(a) - price(b));
  if (ordering === "price_desc") rows.sort((a, b) => price(b) - price(a));
  if (ordering === "name") rows.sort((a, b) => a.name.localeCompare(b.name));
  if (ordering === "featured") {
    rows.sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
  }

  const pageSize = Math.min(query.page_size ?? DEFAULT_PAGE_SIZE, 100);
  const page = query.page ?? 1;
  const start = (page - 1) * pageSize;
  const slice = rows.slice(start, start + pageSize);

  return fixtureDelay<Paginated<ProductCard>>({
    rows: slice,
    meta: {
      count: rows.length,
      page,
      page_size: pageSize,
      next: start + pageSize < rows.length ? "next" : null,
      previous: page > 1 ? "previous" : null,
      ...(query.include_facets
        ? {
            facets: {
              ...FACETS,
              // Attribute facets only when category-scoped — the contract's rule,
              // reproduced so the panel's empty-vs-unavailable distinction is real.
              attributes: query.category ? FACETS.attributes : [],
            },
          }
        : {}),
    },
  });
}

/**
 * The detail fixture, with the two states the picker must survive:
 * an incomplete axis, and a variant-scoped image.
 */
export async function fetchProductDetail(
  slug: string,
): Promise<ProductDetailPublic> {
  const card = PRODUCTS.find((product) => product.slug === slug);
  if (!card) {
    // A draft or archived product looks exactly like this. It is a not-found,
    // not an error screen.
    fixtureError(ERROR.NOT_FOUND, "Not found.", { status: 404 });
  }

  return fixtureDelay<ProductDetailPublic>({
    ...card,
    brand: {
      id: "brand-apple",
      name: card.brand_name,
      slug: card.brand_name.toLowerCase(),
      logo_url: `/api/v1/inventory/brands/brand-${card.brand_name.toLowerCase()}/logo/`,
    },
    description:
      "The long-form description. Plain text from the admin editor — no markup, " +
      "because the field carries none.",
    tags: ["laptop", "portable", "m3"],
    warranty_months: 12,
    warranty_note: "International warranty, serviced locally in Kathmandu.",
    release_year: 2026,
    meta_title: card.name,
    meta_description: card.short_description,
    variants: [
      {
        id: "var-16-512",
        sku: "MBA-M3-16-512",
        name_suffix: "16GB / 512GB",
        price: card.price ?? "215000.00",
        compare_at_price: card.compare_at_price,
        availability: "in_stock",
        coordinates: [
          { attribute: "RAM", code: "ram", value: "16" },
          { attribute: "Storage", code: "storage", value: "512" },
        ],
      },
      {
        id: "var-32-1024",
        sku: "MBA-M3-32-1024",
        name_suffix: "32GB / 1TB",
        price: "289000.00",
        compare_at_price: null,
        availability: "low_stock",
        coordinates: [
          { attribute: "RAM", code: "ram", value: "32" },
          { attribute: "Storage", code: "storage", value: "1024" },
        ],
      },
      {
        // Axis coverage is NOT enforced server-side: this variant omits `storage`
        // entirely. A selection of ram=16 alone therefore matches two variants and
        // must not silently resolve to either.
        id: "var-16-only",
        sku: "MBA-M3-16",
        name_suffix: "16GB",
        price: "205000.00",
        compare_at_price: null,
        availability: "in_stock",
        coordinates: [{ attribute: "RAM", code: "ram", value: "16" }],
      },
    ],
    images: [
      {
        id: "img-mba",
        variant: null,
        url: "/api/v1/inventory/images/img-mba/file/",
        alt_text: `${card.name} front view`,
        display_order: 0,
        is_primary: true,
      },
      {
        // Variant-scoped: must not appear while another variant is selected.
        id: "img-mba-32",
        variant: "var-32-1024",
        url: "/api/v1/inventory/images/img-mba-32/file/",
        alt_text: `${card.name} in space grey`,
        display_order: 1,
        is_primary: false,
      },
      {
        id: "img-mba-side",
        variant: null,
        url: "/api/v1/inventory/images/img-mba-side/file/",
        alt_text: "",
        display_order: 2,
        is_primary: false,
      },
    ],
    specifications: [
      {
        group: "Display",
        label: "Size",
        value: "13.6-inch Liquid Retina",
        display_order: 0,
      },
      {
        group: "Display",
        label: "Resolution",
        value: "2560 x 1664",
        display_order: 1,
      },
      {
        group: "Performance",
        label: "Chip",
        value: "Apple M3, 8-core CPU",
        display_order: 2,
      },
      {
        group: "Performance",
        label: "Neural Engine",
        value: "16-core",
        display_order: 3,
      },
      // An ungrouped row — `group` is free text and may be empty.
      {
        group: "",
        label: "In the box",
        value: "35W adapter, USB-C cable",
        display_order: 4,
      },
    ],
    attributes: [
      {
        attribute: "Screen size",
        code: "screen_size",
        unit: "in",
        value: "13.6",
      },
      { attribute: "Weight", code: "weight", unit: "kg", value: "1.24" },
    ],
    related: [
      {
        product_id: "66666666-6666-4666-8666-666666666666",
        name: "Keychron K2 Pro",
        slug: "keychron-k2-pro",
        brand_name: "Keychron",
        relation: "accessory",
      },
      {
        product_id: "33333333-3333-4333-8333-333333333333",
        name: "Lenovo ThinkPad X1 Carbon",
        slug: "lenovo-thinkpad-x1-carbon",
        brand_name: "Lenovo",
        relation: "similar",
      },
    ],
  });
}

/** Bare name strings, max 10 — no ids and no slugs, as the contract specifies. */
export async function fetchAutocomplete(term: string): Promise<string[]> {
  const lowered = term.toLowerCase();
  return fixtureDelay(
    PRODUCTS.filter((product) => product.name.toLowerCase().includes(lowered))
      .map((product) => product.name)
      .slice(0, 10),
    120,
  );
}
