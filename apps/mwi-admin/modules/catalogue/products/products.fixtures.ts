import { DEFAULT_PAGE_SIZE } from "@/lib/pagination";

import { PRODUCTS_ERROR } from "./products.constants";
import type {
  Image,
  ProductAdminDetail,
  ProductAdminRow,
  ProductAttributeLink,
  ProductBasicsFormValues,
  ProductNewFormValues,
  ProductStatus,
  RelatedFormValues,
  RelatedProductRef,
  SpecificationRow,
  VariantAdmin,
  VariantCoordinate,
} from "./products.types";
import type { ProductListFilters } from "./products.api";

/**
 * The stand-in for `inventory`'s product endpoints — same contract as
 * `taxonomy.fixtures.ts`: enforce the rules, not just the shapes, so every
 * error branch the screens handle is reachable. **Delete in the same commit
 * that swaps the `products.api.ts` bodies** (Phase 10).
 *
 * ## The seed shares IDs with `taxonomy.fixtures.ts` — by literal, not by import
 *
 * Taxonomy's fixture state is module-scoped and exports no constants, so this
 * file repeats the UUIDs it needs (brands, the leaf categories, the Laptop
 * type and its attributes/values) as literals rather than importing across
 * module internals. If taxonomy's seed ever changes those ids, this file's
 * seed drifts with it — acceptable for a fixtures-only phase that Phase 10
 * deletes outright.
 *
 * | Exercise                                | How |
 * | --- | --- |
 * | `INVENTORY_PRODUCT_CATEGORY_INVALID` | file a product under a structural category, or move a leaf's type |
 * | `INVENTORY_PRODUCT_PUBLISH_BLOCKED` | publish the Zenbook draft (no variant, no image) |
 * | `INVENTORY_PRODUCT_PUBLISH_BLOCKED` (image) | delete the Odyssey monitor's only image once published |
 * | `INVENTORY_PRODUCT_DELETE_BLOCKED` | delete the published Zephyrus, or the Odyssey (seeded with a stock movement) |
 * | `INVENTORY_VARIANT_DELETE_BLOCKED` | delete the Zephyrus's 16/512 variant (seeded with a stock movement) |
 * | `INVENTORY_VARIANT_COORDINATES_INVALID` / `_TAKEN` | omit an axis, or repeat 16/512/Eclipse Grey |
 * | `INVENTORY_PRODUCT_SPEC_DUPLICATE` | repeat a group+label on the Zephyrus |
 * | `INVENTORY_RELATED_SELF_LINK` / `_DUPLICATE` | link the Zephyrus to itself, or to the Zenbook twice |
 */

const uuid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `fixture-${Math.random().toString(36).slice(2, 10)}`;

const now = () => new Date().toISOString();

// ─── Shared taxonomy ids (see the module docblock) ───────────────────────────

const T_LAPTOP = "t0000001-0000-4000-8000-000000000001";
const T_MONITOR = "t0000001-0000-4000-8000-000000000003";

const C_LAPTOPS = "c0000001-0000-4000-8000-000000000002";
const C_GAMING_LAPTOPS = "c0000001-0000-4000-8000-000000000003";
const C_MONITORS = "c0000001-0000-4000-8000-000000000004";

const B_ASUS = "b0000001-0000-4000-8000-000000000001";
const B_SAMSUNG = "b0000001-0000-4000-8000-000000000003";

const A_RAM = "a0000001-0000-4000-8000-000000000001";
const A_STORAGE = "a0000001-0000-4000-8000-000000000002";
const A_COLOUR = "a0000001-0000-4000-8000-000000000003";
const A_PANEL = "a0000001-0000-4000-8000-000000000004";
const A_TOUCH = "a0000001-0000-4000-8000-000000000005";

interface AttributeDef {
  id: string;
  productType: string;
  name: string;
  isAxis: boolean;
}

const ATTRIBUTE_DEFS: AttributeDef[] = [
  { id: A_RAM, productType: T_LAPTOP, name: "RAM", isAxis: true },
  { id: A_STORAGE, productType: T_LAPTOP, name: "Storage", isAxis: true },
  { id: A_COLOUR, productType: T_LAPTOP, name: "Colour", isAxis: true },
  { id: A_PANEL, productType: T_LAPTOP, name: "Panel", isAxis: false },
  { id: A_TOUCH, productType: T_LAPTOP, name: "Touchscreen", isAxis: false },
  // T_MONITOR declares no attributes at all — the "one variant only" case.
];

interface ValueDef {
  id: string;
  attribute: string;
  text: string;
}

const RAM_16 = "v0000001-0000-4000-8000-000000000002";
const RAM_32 = "v0000001-0000-4000-8000-000000000003";
const STORAGE_512 = "v0000002-0000-4000-8000-000000000002";
const STORAGE_1024 = "v0000002-0000-4000-8000-000000000003";
const COLOUR_ECLIPSE = "v0000003-0000-4000-8000-000000000001";
const COLOUR_MIDNIGHT = "v0000003-0000-4000-8000-000000000003";
const PANEL_IPS = "v0000004-0000-4000-8000-000000000001";

const VALUE_DEFS: ValueDef[] = [
  { id: "v0000001-0000-4000-8000-000000000001", attribute: A_RAM, text: "8" },
  { id: RAM_16, attribute: A_RAM, text: "16" },
  { id: RAM_32, attribute: A_RAM, text: "32" },
  { id: "v0000001-0000-4000-8000-000000000004", attribute: A_RAM, text: "64" },
  {
    id: "v0000002-0000-4000-8000-000000000001",
    attribute: A_STORAGE,
    text: "256",
  },
  { id: STORAGE_512, attribute: A_STORAGE, text: "512" },
  { id: STORAGE_1024, attribute: A_STORAGE, text: "1024" },
  { id: COLOUR_ECLIPSE, attribute: A_COLOUR, text: "Eclipse Grey" },
  {
    id: "v0000003-0000-4000-8000-000000000002",
    attribute: A_COLOUR,
    text: "Moonlight White",
  },
  { id: COLOUR_MIDNIGHT, attribute: A_COLOUR, text: "Midnight" },
  { id: PANEL_IPS, attribute: A_PANEL, text: "IPS" },
  {
    id: "v0000004-0000-4000-8000-000000000002",
    attribute: A_PANEL,
    text: "OLED",
  },
  {
    id: "v0000004-0000-4000-8000-000000000003",
    attribute: A_PANEL,
    text: "TN",
  },
];

const CATEGORY_INFO: Record<
  string,
  { name: string; productType: string | null }
> = {
  [C_LAPTOPS]: { name: "Laptops", productType: T_LAPTOP },
  [C_GAMING_LAPTOPS]: { name: "Gaming laptops", productType: T_LAPTOP },
  [C_MONITORS]: { name: "Monitors", productType: T_MONITOR },
  // The structural parent — present so a product filed under it is refused.
  "c0000001-0000-4000-8000-000000000001": {
    name: "Computers",
    productType: null,
  },
};

const BRAND_NAMES: Record<string, string> = {
  [B_ASUS]: "Asus",
  [B_SAMSUNG]: "Samsung",
};

// ─── Internal storage row ────────────────────────────────────────────────────

type ProductRow = Omit<ProductAdminDetail, "variant_count" | "related">;

interface RelatedLinkRow {
  id: string;
  from_product: string;
  to_product: string;
  relation: RelatedFormValues["relation"];
}

const P_ZEPHYRUS = "p0000001-0000-4000-8000-000000000001";
const P_ZENBOOK = "p0000001-0000-4000-8000-000000000002";
const P_ODYSSEY = "p0000001-0000-4000-8000-000000000003";

const V_ZEPHYRUS_16_512 = "va000001-0000-4000-8000-000000000001";
const V_ZEPHYRUS_32_1024 = "va000001-0000-4000-8000-000000000002";
const V_ODYSSEY_DEFAULT = "va000001-0000-4000-8000-000000000003";

/** Variants that "have a stock movement" in the seeded catalogue — see the module docblock. */
const REFERENCED_VARIANTS = new Set<string>([
  V_ZEPHYRUS_16_512,
  V_ODYSSEY_DEFAULT,
]);

const stampImage = (row: Omit<Image, "url">): Image => ({
  ...row,
  url: `/inventory/images/${row.id}/file/`,
});

const products: ProductRow[] = [
  {
    id: P_ZEPHYRUS,
    name: "ASUS ROG Zephyrus G14 (2024)",
    slug: "asus-rog-zephyrus-g14-2024",
    brand: B_ASUS,
    brand_name: "Asus",
    category: C_GAMING_LAPTOPS,
    category_name: "Gaming laptops",
    product_type: T_LAPTOP,
    status: "published",
    is_featured: true,
    short_description: "A compact 14-inch gaming laptop with a 2024 refresh.",
    description:
      "एसस रोग जेफिरस — ठूलो प्रदर्शन, सानो शरीर। A Ryzen 9 and RTX combination built for travel as much as for frame rates.",
    tags: ["gaming", "laptop", "asus", "ryzen"],
    warranty_months: 24,
    warranty_note: "Parts and labour, excludes battery wear.",
    release_year: 2024,
    published_at: "2026-08-20T05:00:00Z",
    meta_title: "ASUS ROG Zephyrus G14 (2024) — Microworld",
    meta_description:
      "A 14-inch Ryzen 9 gaming laptop with RTX graphics, in stock now.",
    created_at: "2026-08-19T04:15:00Z",
    updated_at: "2026-09-10T06:30:00Z",
    variants: [
      {
        id: V_ZEPHYRUS_16_512,
        sku: "ZEPH-G14-16-512-GRY",
        name_suffix: "16GB / 512GB / Eclipse Grey",
        price: "289999.00",
        compare_at_price: "309999.00",
        cost_price: "230000.00",
        stock_cached: 12,
        low_stock_threshold: 3,
        availability: "in_stock",
        is_default: true,
        is_active: true,
        barcode: "8801643000011",
        weight_grams: 1650,
        coordinates: coordinatesFor([RAM_16, STORAGE_512, COLOUR_ECLIPSE]),
        created_at: "2026-08-19T04:15:00Z",
        updated_at: "2026-09-10T06:30:00Z",
      },
      {
        id: V_ZEPHYRUS_32_1024,
        sku: "ZEPH-G14-32-1024-MDN",
        name_suffix: "32GB / 1TB / Midnight",
        price: "349999.00",
        compare_at_price: null,
        cost_price: "290000.00",
        stock_cached: 2,
        low_stock_threshold: 3,
        availability: "low_stock",
        is_default: false,
        is_active: true,
        barcode: "8801643000028",
        weight_grams: 1650,
        coordinates: coordinatesFor([RAM_32, STORAGE_1024, COLOUR_MIDNIGHT]),
        created_at: "2026-08-19T04:15:00Z",
        updated_at: "2026-09-10T06:30:00Z",
      },
    ],
    images: [
      stampImage({
        id: "im000001-0000-4000-8000-000000000001",
        variant: null,
        alt_text:
          "The Zephyrus G14 closed, Eclipse Grey lid under studio light.",
        display_order: 0,
        is_primary: true,
      }),
      stampImage({
        id: "im000001-0000-4000-8000-000000000002",
        variant: V_ZEPHYRUS_16_512,
        alt_text: "The Zephyrus G14 open, keyboard and display lit.",
        display_order: 1,
        is_primary: false,
      }),
    ],
    specifications: [
      {
        group: "Performance",
        label: "Processor",
        value: "AMD Ryzen 9 8945HS",
        display_order: 0,
      },
      {
        group: "Performance",
        label: "Graphics",
        value: "NVIDIA RTX 4070 8GB",
        display_order: 1,
      },
      {
        group: "Display",
        label: "Panel",
        value: '14" QHD+ 120Hz',
        display_order: 2,
      },
    ],
    attribute_links: [
      {
        attribute_id: A_PANEL,
        attribute_name: "Panel",
        value_id: PANEL_IPS,
        value: "IPS",
      },
    ],
  },
  {
    id: P_ZENBOOK,
    name: "ASUS Zenbook 14",
    slug: "asus-zenbook-14",
    brand: B_ASUS,
    brand_name: "Asus",
    category: C_LAPTOPS,
    category_name: "Laptops",
    product_type: T_LAPTOP,
    status: "draft",
    is_featured: false,
    short_description: "",
    description: "",
    tags: [],
    warranty_months: null,
    warranty_note: "",
    release_year: null,
    published_at: null,
    meta_title: "",
    meta_description: "",
    created_at: "2026-09-01T09:00:00Z",
    updated_at: "2026-09-01T09:00:00Z",
    variants: [],
    images: [],
    specifications: [],
    attribute_links: [],
  },
  {
    id: P_ODYSSEY,
    name: "Samsung Odyssey G7 Monitor",
    slug: "samsung-odyssey-g7-monitor",
    brand: B_SAMSUNG,
    brand_name: "Samsung",
    category: C_MONITORS,
    category_name: "Monitors",
    product_type: T_MONITOR,
    status: "draft",
    is_featured: false,
    short_description: "A 27-inch curved 240Hz gaming monitor.",
    description: "",
    tags: ["monitor", "gaming"],
    warranty_months: 12,
    warranty_note: "",
    release_year: 2023,
    published_at: null,
    meta_title: "",
    meta_description: "",
    created_at: "2026-09-05T09:00:00Z",
    updated_at: "2026-09-05T09:00:00Z",
    variants: [
      {
        id: V_ODYSSEY_DEFAULT,
        sku: "ODY-G7-27",
        name_suffix: "",
        price: "129999.00",
        compare_at_price: null,
        cost_price: null,
        stock_cached: 5,
        low_stock_threshold: 2,
        availability: "in_stock",
        is_default: true,
        is_active: true,
        barcode: "",
        weight_grams: 6800,
        // The monitor type declares no axes — an empty set is legal.
        coordinates: [],
        created_at: "2026-09-05T09:00:00Z",
        updated_at: "2026-09-05T09:00:00Z",
      },
    ],
    images: [],
    specifications: [],
    attribute_links: [],
  },
];

const relatedLinks: RelatedLinkRow[] = [
  {
    id: "rl000001-0000-4000-8000-000000000001",
    from_product: P_ZEPHYRUS,
    to_product: P_ZENBOOK,
    relation: "similar",
  },
];

function coordinatesFor(valueIds: string[]): VariantCoordinate[] {
  return valueIds.map((valueId) => {
    const value = VALUE_DEFS.find((row) => row.id === valueId)!;
    const attribute = ATTRIBUTE_DEFS.find((row) => row.id === value.attribute)!;
    return {
      attribute_id: attribute.id,
      attribute_name: attribute.name,
      value_id: value.id,
      value: value.text,
    };
  });
}

// ─── Hydration ───────────────────────────────────────────────────────────

function relatedFor(productId: string): RelatedProductRef[] {
  return relatedLinks
    .filter((link) => link.from_product === productId)
    .map((link) => {
      const target = products.find((row) => row.id === link.to_product);
      return {
        link_id: link.id,
        product_id: link.to_product,
        name: target?.name ?? "Deleted product",
        slug: target?.slug ?? "",
        relation: link.relation,
      };
    });
}

function toDetail(row: ProductRow): ProductAdminDetail {
  return {
    ...row,
    variant_count: row.variants.length,
    related: relatedFor(row.id),
  };
}

function toRow(row: ProductRow): ProductAdminRow {
  const {
    id,
    name,
    slug,
    brand,
    brand_name,
    category,
    category_name,
    status,
    is_featured,
    created_at,
    updated_at,
    variants,
  } = row;
  return {
    id,
    name,
    slug,
    brand,
    brand_name,
    category,
    category_name,
    status,
    is_featured,
    variant_count: variants.length,
    created_at,
    updated_at,
  };
}

function requireProduct(id: string): ProductRow {
  const row = products.find((product) => product.id === id);
  if (!row) throw PRODUCTS_ERROR("NOT_FOUND");
  return row;
}

function requireProductByVariant(variantId: string): {
  product: ProductRow;
  variant: VariantAdmin;
} {
  for (const product of products) {
    const variant = product.variants.find((row) => row.id === variantId);
    if (variant) return { product, variant };
  }
  throw PRODUCTS_ERROR("NOT_FOUND");
}

function requireProductByImage(imageId: string): {
  product: ProductRow;
  image: Image;
} {
  for (const product of products) {
    const image = product.images.find((row) => row.id === imageId);
    if (image) return { product, image };
  }
  throw PRODUCTS_ERROR("NOT_FOUND");
}

function requireLeafCategory(categoryId: string): {
  name: string;
  productType: string;
} {
  const info = CATEGORY_INFO[categoryId];
  if (!info || info.productType === null) {
    throw PRODUCTS_ERROR("INVENTORY_PRODUCT_CATEGORY_INVALID");
  }
  return { name: info.name, productType: info.productType };
}

function assertSlugFree(slug: string, exceptId?: string): void {
  const clash = products.some(
    (row) => row.slug === slug && row.id !== exceptId,
  );
  if (clash) {
    throw PRODUCTS_ERROR("VALIDATION_ERROR", {
      slug: ["This slug is already in use."],
    });
  }
}

// ─── Products ────────────────────────────────────────────────────────────

export async function listProducts(input: {
  page?: number;
  filters?: Record<string, unknown>;
}): Promise<{ rows: ProductAdminRow[]; total: number }> {
  const filters = (input.filters ?? {}) as ProductListFilters & {
    page_size?: number;
  };
  let rows = products.map(toRow);

  if (filters.status)
    rows = rows.filter((row) => row.status === filters.status);
  if (filters.brand) rows = rows.filter((row) => row.brand === filters.brand);
  if (filters.category) {
    rows = rows.filter((row) =>
      matchesCategory(row.category, String(filters.category)),
    );
  }
  // `true`/`1` only. §3: any other value — **including `false`** — deactivates
  // the filter rather than inverting it, which is why this is a membership test
  // and not a boolean coercion.
  if (filters.featured === "true" || filters.featured === "1") {
    rows = rows.filter((row) => row.is_featured);
  }
  if (filters.q) {
    const q = String(filters.q).toLowerCase();
    rows = rows.filter((row) => {
      const nameMatch = row.name.toLowerCase().includes(q);
      const product = requireProduct(row.id);
      const skuMatch = product.variants.some((variant) =>
        variant.sku.toLowerCase().includes(q),
      );
      return nameMatch || skuMatch;
    });
  }

  const pageSize = filters.page_size ?? DEFAULT_PAGE_SIZE;
  const page = input.page ?? 1;
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  // DRF paginator behaviour: an out-of-range page 404s (`inventory` §9).
  // `products.api.ts` is the layer that turns this back into an empty page.
  if (page > 1 && page > totalPages) throw PRODUCTS_ERROR("NOT_FOUND");

  const start = (page - 1) * pageSize;
  return { rows: rows.slice(start, start + pageSize), total: rows.length };
}

/** `?category=` includes descendants — the seed's only nesting is Computers → Laptops → Gaming laptops. */
function matchesCategory(rowCategory: string, filterCategory: string): boolean {
  if (rowCategory === filterCategory) return true;
  if (filterCategory === "c0000001-0000-4000-8000-000000000001") {
    return rowCategory === C_LAPTOPS || rowCategory === C_GAMING_LAPTOPS;
  }
  if (filterCategory === C_LAPTOPS) return rowCategory === C_GAMING_LAPTOPS;
  return false;
}

export async function getProduct(id: string): Promise<ProductAdminDetail> {
  return toDetail(requireProduct(id));
}

export async function createProduct(
  values: ProductNewFormValues,
): Promise<ProductAdminDetail> {
  assertSlugFree(values.slug);
  const leaf = requireLeafCategory(values.category);

  const row: ProductRow = {
    id: uuid(),
    name: values.name,
    slug: values.slug,
    brand: values.brand,
    brand_name: BRAND_NAMES[values.brand] ?? "",
    category: values.category,
    category_name: leaf.name,
    product_type: leaf.productType,
    status: "draft",
    is_featured: false,
    short_description: "",
    description: "",
    tags: [],
    warranty_months: null,
    warranty_note: "",
    release_year: null,
    published_at: null,
    meta_title: "",
    meta_description: "",
    created_at: now(),
    updated_at: now(),
    variants: [],
    images: [],
    specifications: [],
    attribute_links: [],
  };
  products.push(row);
  return toDetail(row);
}

export async function updateProduct(
  id: string,
  values: ProductBasicsFormValues,
): Promise<ProductAdminDetail> {
  const row = requireProduct(id);
  assertSlugFree(values.slug, id);
  assertTagsValid(values.tags);
  assertReleaseYearValid(values.release_year);

  let productType = row.product_type;
  let categoryName = row.category_name;
  if (values.category !== row.category) {
    const leaf = requireLeafCategory(values.category);
    const hasCoordinated = row.variants.some((v) => v.coordinates.length > 0);
    if (leaf.productType !== row.product_type && hasCoordinated) {
      throw PRODUCTS_ERROR("INVENTORY_PRODUCT_CATEGORY_INVALID");
    }
    productType = leaf.productType;
    categoryName = leaf.name;
  }

  Object.assign(row, {
    name: values.name,
    slug: values.slug,
    brand: values.brand,
    brand_name: BRAND_NAMES[values.brand] ?? row.brand_name,
    category: values.category,
    category_name: categoryName,
    product_type: productType,
    short_description: values.short_description,
    description: values.description,
    is_featured: values.is_featured,
    release_year: values.release_year,
    warranty_months: values.warranty_months,
    warranty_note: values.warranty_note,
    tags: values.tags,
    meta_title: values.meta_title,
    meta_description: values.meta_description,
    updated_at: now(),
  });
  return toDetail(row);
}

function assertTagsValid(tags: string[]): void {
  if (tags.length > 20) {
    throw PRODUCTS_ERROR("VALIDATION_ERROR", {
      tags: ["Up to 20 tags."],
    });
  }
  if (tags.some((tag) => tag.length > 30)) {
    throw PRODUCTS_ERROR("VALIDATION_ERROR", {
      tags: ["Each tag must be 30 characters or fewer."],
    });
  }
}

function assertReleaseYearValid(year: number | null): void {
  if (year !== null && (year < 1990 || year > 2100)) {
    throw PRODUCTS_ERROR("VALIDATION_ERROR", {
      release_year: ["Enter a year between 1990 and 2100."],
    });
  }
}

export async function removeProduct(id: string): Promise<void> {
  const row = requireProduct(id);
  if (row.status !== "draft")
    throw PRODUCTS_ERROR("INVENTORY_PRODUCT_DELETE_BLOCKED");
  if (row.variants.some((v) => REFERENCED_VARIANTS.has(v.id))) {
    throw PRODUCTS_ERROR("INVENTORY_PRODUCT_DELETE_BLOCKED");
  }
  const index = products.findIndex((product) => product.id === id);
  products.splice(index, 1);
  for (const link of [...relatedLinks]) {
    if (link.from_product === id || link.to_product === id) {
      relatedLinks.splice(relatedLinks.indexOf(link), 1);
    }
  }
}

export async function publishProduct(id: string): Promise<ProductAdminDetail> {
  const row = requireProduct(id);
  if (row.status === "published")
    throw PRODUCTS_ERROR("INVENTORY_PRODUCT_STATUS_INVALID");

  const blockers: string[] = [];
  if (!row.variants.some((v) => v.is_active)) blockers.push("1 active variant");
  if (row.images.length === 0) blockers.push("1 image");
  if (blockers.length > 0) {
    throw PRODUCTS_ERROR("INVENTORY_PRODUCT_PUBLISH_BLOCKED", { blockers });
  }

  row.status = "published" as ProductStatus;
  row.published_at = row.published_at ?? now();
  row.updated_at = now();
  return toDetail(row);
}

export async function archiveProduct(id: string): Promise<ProductAdminDetail> {
  const row = requireProduct(id);
  if (row.status !== "published")
    throw PRODUCTS_ERROR("INVENTORY_PRODUCT_STATUS_INVALID");
  row.status = "archived" as ProductStatus;
  row.updated_at = now();
  return toDetail(row);
}

// ─── Specifications ──────────────────────────────────────────────────────

export async function replaceSpecifications(
  id: string,
  rows: SpecificationRow[],
): Promise<SpecificationRow[]> {
  const row = requireProduct(id);
  const seen = new Set<string>();
  for (const spec of rows) {
    const key = `${spec.group.trim().toLowerCase()}:${spec.label.trim().toLowerCase()}`;
    if (seen.has(key)) throw PRODUCTS_ERROR("INVENTORY_PRODUCT_SPEC_DUPLICATE");
    seen.add(key);
  }
  row.specifications = rows;
  row.updated_at = now();
  return row.specifications;
}

// ─── Attributes ──────────────────────────────────────────────────────────

export async function replaceAttributes(
  id: string,
  attributeValueIds: string[],
): Promise<ProductAttributeLink[]> {
  const row = requireProduct(id);
  const links: ProductAttributeLink[] = attributeValueIds.map((valueId) => {
    const value = VALUE_DEFS.find((v) => v.id === valueId);
    if (!value) throw PRODUCTS_ERROR("INVENTORY_VARIANT_COORDINATES_INVALID");
    const attribute = ATTRIBUTE_DEFS.find((a) => a.id === value.attribute);
    if (
      !attribute ||
      attribute.productType !== row.product_type ||
      attribute.isAxis
    ) {
      // Wrong type, or — the case the tab prevents by construction — an axis
      // attribute sent here (`inventory` §7).
      throw PRODUCTS_ERROR("INVENTORY_VARIANT_COORDINATES_INVALID");
    }
    return {
      attribute_id: attribute.id,
      attribute_name: attribute.name,
      value_id: value.id,
      value: value.text,
    };
  });
  row.attribute_links = links;
  row.updated_at = now();
  return row.attribute_links;
}

// ─── Variants ────────────────────────────────────────────────────────────

export interface VariantWriteInput {
  sku: string;
  name_suffix: string;
  attribute_value_ids: string[];
  price: string;
  compare_at_price: string | null;
  cost_price: string | null;
  low_stock_threshold: number;
  is_default: boolean;
  is_active: boolean;
  barcode: string;
  weight_grams: number | null;
}

function buildCoordinates(
  productType: string,
  attributeValueIds: string[],
): VariantCoordinate[] {
  const seenAxis = new Set<string>();
  const coordinates: VariantCoordinate[] = [];
  for (const valueId of attributeValueIds) {
    const value = VALUE_DEFS.find((v) => v.id === valueId);
    const attribute = value
      ? ATTRIBUTE_DEFS.find((a) => a.id === value.attribute)
      : undefined;
    if (
      !value ||
      !attribute ||
      attribute.productType !== productType ||
      !attribute.isAxis
    ) {
      throw PRODUCTS_ERROR("INVENTORY_VARIANT_COORDINATES_INVALID");
    }
    if (seenAxis.has(attribute.id)) {
      throw PRODUCTS_ERROR("INVENTORY_VARIANT_COORDINATES_INVALID");
    }
    seenAxis.add(attribute.id);
    coordinates.push({
      attribute_id: attribute.id,
      attribute_name: attribute.name,
      value_id: value.id,
      value: value.text,
    });
  }
  return coordinates;
}

function assertCombinationFree(
  product: ProductRow,
  coordinates: VariantCoordinate[],
  exceptVariantId?: string,
): void {
  const key = [...coordinates]
    .map((c) => c.value_id)
    .sort()
    .join(",");
  const clash = product.variants.some(
    (variant) =>
      variant.id !== exceptVariantId &&
      [...variant.coordinates]
        .map((c) => c.value_id)
        .sort()
        .join(",") === key,
  );
  if (clash) throw PRODUCTS_ERROR("INVENTORY_VARIANT_COORDINATES_TAKEN");
}

function assertSkuFree(sku: string, exceptId?: string): void {
  const upper = sku.toUpperCase();
  for (const product of products) {
    const clash = product.variants.some(
      (variant) => variant.id !== exceptId && variant.sku === upper,
    );
    if (clash) {
      throw PRODUCTS_ERROR("VALIDATION_ERROR", {
        sku: ["This SKU is already in use."],
      });
    }
  }
}

function deriveAvailability(
  stock: number,
  threshold: number,
): VariantAdmin["availability"] {
  if (stock <= 0) return "out_of_stock";
  if (stock <= threshold) return "low_stock";
  return "in_stock";
}

export async function createVariant(
  productId: string,
  input: VariantWriteInput,
): Promise<VariantAdmin> {
  const product = requireProduct(productId);
  const sku = input.sku.toUpperCase();
  assertSkuFree(sku);
  const coordinates = buildCoordinates(
    product.product_type,
    input.attribute_value_ids,
  );
  assertCombinationFree(product, coordinates);

  const isFirst = product.variants.length === 0;
  if (isFirst || input.is_default) demoteDefaults(product);

  const variant: VariantAdmin = {
    id: uuid(),
    sku,
    name_suffix: input.name_suffix,
    price: input.price,
    compare_at_price: input.compare_at_price,
    cost_price: input.cost_price,
    stock_cached: 0,
    low_stock_threshold: input.low_stock_threshold,
    availability: deriveAvailability(0, input.low_stock_threshold),
    // The first variant is always the default (`inventory` §7).
    is_default: isFirst || input.is_default,
    is_active: input.is_active,
    barcode: input.barcode,
    weight_grams: input.weight_grams,
    coordinates,
    created_at: now(),
    updated_at: now(),
  };
  product.variants.push(variant);
  product.updated_at = now();
  return variant;
}

export async function updateVariant(
  id: string,
  input: VariantWriteInput,
): Promise<VariantAdmin> {
  const { product, variant } = requireProductByVariant(id);
  const sku = input.sku.toUpperCase();
  assertSkuFree(sku, id);
  const coordinates = buildCoordinates(
    product.product_type,
    input.attribute_value_ids,
  );
  assertCombinationFree(product, coordinates, id);

  if (input.is_default && !variant.is_default) demoteDefaults(product);
  // The first/only variant can never be un-defaulted from here — the form
  // disables the switch, and the fixture backs that up.
  const isSoleVariant = product.variants.length === 1;
  const isDefault = isSoleVariant || input.is_default || variant.is_default;

  Object.assign(variant, {
    sku,
    name_suffix: input.name_suffix,
    price: input.price,
    compare_at_price: input.compare_at_price,
    cost_price: input.cost_price,
    low_stock_threshold: input.low_stock_threshold,
    availability: deriveAvailability(
      variant.stock_cached,
      input.low_stock_threshold,
    ),
    is_default: isDefault,
    is_active: input.is_active,
    barcode: input.barcode,
    weight_grams: input.weight_grams,
    coordinates,
    updated_at: now(),
  });
  product.updated_at = now();
  return variant;
}

function demoteDefaults(product: ProductRow): void {
  for (const variant of product.variants) variant.is_default = false;
}

export async function removeVariant(id: string): Promise<void> {
  const { product, variant } = requireProductByVariant(id);
  if (REFERENCED_VARIANTS.has(id)) {
    throw PRODUCTS_ERROR("INVENTORY_VARIANT_DELETE_BLOCKED");
  }
  product.variants = product.variants.filter((row) => row.id !== variant.id);
  product.updated_at = now();
}

export async function setVariantActive(
  id: string,
  isActive: boolean,
): Promise<VariantAdmin> {
  const { product, variant } = requireProductByVariant(id);
  variant.is_active = isActive;
  variant.updated_at = now();
  product.updated_at = now();
  return variant;
}

// ─── Images ──────────────────────────────────────────────────────────────

const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export interface ImageUploadFixtureInput {
  file: File;
  alt_text: string;
  variant?: string | null;
  display_order?: number;
  is_primary?: boolean;
}

export async function uploadImage(
  productId: string,
  input: ImageUploadFixtureInput,
): Promise<Image> {
  const product = requireProduct(productId);
  if (input.file.size > IMAGE_MAX_BYTES) {
    throw PRODUCTS_ERROR("VALIDATION_ERROR", {
      image: ["Images must be 5 MB or smaller."],
    });
  }
  if (!IMAGE_TYPES.includes(input.file.type)) {
    throw PRODUCTS_ERROR("VALIDATION_ERROR", {
      image: ["Images must be JPEG, PNG or WEBP."],
    });
  }
  if (!input.alt_text.trim()) {
    throw PRODUCTS_ERROR("VALIDATION_ERROR", {
      alt_text: ["Alt text is required."],
    });
  }
  if (input.variant && !product.variants.some((v) => v.id === input.variant)) {
    throw PRODUCTS_ERROR("INVENTORY_IMAGE_VARIANT_MISMATCH");
  }

  const isFirst = product.images.length === 0;
  if (isFirst || input.is_primary) {
    for (const image of product.images) image.is_primary = false;
  }

  const image = stampImage({
    id: uuid(),
    variant: input.variant ?? null,
    alt_text: input.alt_text,
    display_order: product.images.length,
    is_primary: isFirst || Boolean(input.is_primary),
  });
  product.images.push(image);
  product.updated_at = now();
  return image;
}

export async function updateImage(
  id: string,
  values: { alt_text?: string; display_order?: number; is_primary?: boolean },
): Promise<Image> {
  const { product, image } = requireProductByImage(id);
  if (values.is_primary) {
    for (const row of product.images) row.is_primary = row.id === id;
  }
  if (values.alt_text !== undefined) image.alt_text = values.alt_text;
  if (values.display_order !== undefined)
    image.display_order = values.display_order;
  product.updated_at = now();
  return image;
}

export async function removeImage(id: string): Promise<void> {
  const { product, image } = requireProductByImage(id);
  if (product.status === "published" && product.images.length === 1) {
    throw PRODUCTS_ERROR("INVENTORY_PRODUCT_PUBLISH_BLOCKED", {
      reason: "last_image",
    });
  }
  product.images = product.images.filter((row) => row.id !== id);
  if (image.is_primary && product.images.length > 0) {
    const survivor = [...product.images].sort(
      (a, b) => a.display_order - b.display_order,
    )[0]!;
    survivor.is_primary = true;
  }
  product.updated_at = now();
}

// ─── Related ─────────────────────────────────────────────────────────────

export async function createRelated(
  productId: string,
  values: RelatedFormValues,
): Promise<RelatedProductRef> {
  const product = requireProduct(productId);
  if (values.to_product === productId)
    throw PRODUCTS_ERROR("INVENTORY_RELATED_SELF_LINK");
  const target = requireProduct(values.to_product);
  const duplicate = relatedLinks.some(
    (link) =>
      link.from_product === productId && link.to_product === values.to_product,
  );
  if (duplicate) throw PRODUCTS_ERROR("INVENTORY_RELATED_DUPLICATE");

  const link: RelatedLinkRow = {
    id: uuid(),
    from_product: productId,
    to_product: values.to_product,
    relation: values.relation,
  };
  relatedLinks.push(link);
  product.updated_at = now();
  return {
    link_id: link.id,
    product_id: target.id,
    name: target.name,
    slug: target.slug,
    relation: link.relation,
  };
}

export async function removeRelated(linkId: string): Promise<void> {
  const index = relatedLinks.findIndex((link) => link.id === linkId);
  if (index === -1) throw PRODUCTS_ERROR("NOT_FOUND");
  relatedLinks.splice(index, 1);
}
