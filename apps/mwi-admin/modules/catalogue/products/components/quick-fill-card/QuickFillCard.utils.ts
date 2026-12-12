import { z } from "zod";

import { slugify } from "@/lib/slug";
import {
  flattenTree,
  type Attribute,
  type AttributeValue,
  type Brand,
  type CategoryNode,
  type Department,
  type ProductType,
} from "@/modules/catalogue/taxonomy";

import {
  IMAGE_MAX_BYTES,
  SKU_PATTERN,
  VIDEO_URL_MAX,
  VIDEO_URL_PATTERN,
} from "../../products.constants";
import type {
  ImageDraft,
  ProductEditorValues,
  SpecGroupFormValue,
  VariantDraft,
} from "../../products.types";
import {
  blankVariant,
  combinationKey,
  suggestSku,
} from "../product-editor/ProductEditor.utils";
import type {
  DownloadOutcome,
  FillAttribute,
  FillCatalogue,
  FillCategory,
  FillImage,
  FillPlan,
  FillProductType,
} from "./QuickFillCard.types";

// ─── The catalogue ───────────────────────────────────────────────────────────

export interface CatalogueSources {
  brands: Brand[];
  tree: CategoryNode[];
  departments: Department[];
  productTypes: ProductType[];
  attributes: Attribute[];
  values: AttributeValue[];
}

function categoryPath(
  node: CategoryNode,
  byId: Map<string, CategoryNode>,
  departmentName: string,
): string {
  const names = [node.name];
  let parent = node.parent ? byId.get(node.parent) : undefined;
  // The API caps the tree at 3; the bound only stops a bad row from looping.
  for (let depth = 0; parent && depth < 5; depth += 1) {
    names.unshift(parent.name);
    parent = parent.parent ? byId.get(parent.parent) : undefined;
  }
  return [departmentName, ...names].filter(Boolean).join(" > ");
}

function toFillType(
  type: ProductType,
  attributes: Attribute[],
  values: AttributeValue[],
): FillProductType {
  const own = attributes
    .filter((attribute) => attribute.product_type === type.id)
    .sort((a, b) => a.display_order - b.display_order);
  const withValues = (attribute: Attribute): FillAttribute => ({
    attribute,
    values: values
      .filter((value) => value.attribute === attribute.id)
      .sort((a, b) => a.display_order - b.display_order),
  });
  return {
    id: type.id,
    name: type.name,
    axes: own.filter((row) => row.is_variant_axis).map(withValues),
    facets: own.filter((row) => !row.is_variant_axis).map(withValues),
  };
}

/** Active brands, active leaf categories, and the types those leaves use. */
export function buildCatalogue(sources: CatalogueSources): FillCatalogue {
  const flat = flattenTree(sources.tree);
  const byId = new Map(flat.map((node) => [node.id, node]));
  const departmentName = (id: string) =>
    sources.departments.find((row) => row.id === id)?.name ?? "";

  const categories = flat.flatMap((node): FillCategory[] =>
    node.product_type && node.is_active
      ? [
          {
            id: node.id,
            name: node.name,
            path: categoryPath(node, byId, departmentName(node.department)),
            productTypeId: node.product_type,
          },
        ]
      : [],
  );
  const used = new Set(categories.map((row) => row.productTypeId));

  return {
    brands: sources.brands.filter((brand) => brand.is_active),
    categories,
    productTypes: sources.productTypes
      .filter((type) => used.has(type.id))
      .map((type) => toFillType(type, sources.attributes, sources.values)),
  };
}

// ─── The prompt ──────────────────────────────────────────────────────────────

/**
 * The prompt the operator pastes into Claude.
 *
 * It carries the shop's own vocabulary — every brand, every category a
 * product can be filed under, and each product type's option and filter
 * values — so the answer names things this catalogue already has and the
 * paste can match them by name. What Claude cannot find it is told to leave
 * empty: an empty field is a visible gap, an invented one is a wrong listing.
 */

const INTRO = `You are filling in a product listing for an electronics shop in Nepal.
Research the product named on the last line (PRODUCT:) on the web — the manufacturer's own pages first, then reputable retailers and reviews — and answer with ONE JSON object in exactly the FORMAT below, inside a single \`\`\`json code block, with nothing before or after it.

Facts only. When you cannot confirm something, leave it empty ("", null or []) — never guess a spec, a price or a value.`;

const RULES = `RULES
- name: the full name as the manufacturer writes it, model and generation/year included.
- brand: one name from BRANDS, copied exactly. If the real brand is not listed, write its real name.
- category: one path from CATEGORIES, copied exactly. Its [type] decides which options and filters apply.
- short_description: one sentence, under 160 characters, shown on the product card.
- description: plain text, 2–4 short paragraphs separated by a blank line. No markdown, no bullet characters, no emoji, no prices.
- tags: up to 12 lowercase search words or short phrases, each under 30 characters.
- release_year: the year it launched, or null. warranty_months: the manufacturer's standard warranty in months, or null. warranty_note: "" unless a Nepal-specific warranty detail is confirmed.
- video_url: the official https YouTube link for this exact product, or "".
- meta_title: under 70 characters. meta_description: under 160 characters.
- variants: one entry per configuration actually sold. "options" uses the option names and values listed for the category's type in PRODUCT TYPES, copied exactly (if the real value is not listed, write it as the manufacturer does). A type with no options gets exactly one variant with "options": {}.
  - price / compare_at_price: the current retail price in Nepal, in NPR, as a plain number — only from a Nepali retailer or the brand's Nepal site. Never convert from another currency; use null if not found. compare_at_price only when a higher regular price is shown next to a sale price.
  - sku: the manufacturer's part number for that configuration, or "". barcode: the EAN/UPC, or "". weight_grams: a number, or null.
- specifications: every spec the manufacturer publishes, grouped (Display, Processor, Memory, Storage, Graphics, Camera, Battery, Connectivity, Ports, Audio, Dimensions & weight, In the box, …). Put units in the value ("14 in", "1.5 kg"). Group names under 100 characters, labels under 150, values under 500.
- filters: for the category's type, the filter values that describe the whole product, using the names and values listed in PRODUCT TYPES.
- images: 3 to 8 DIRECT links to image files — the link must open as the bare image (.png, .jpg, .jpeg or .webp), not a web page, a thumbnail or a data: URL. Order them best first; the first becomes the main image.
  - Prefer official product shots on a transparent background (PNG), then on plain white. Front/hero view first, then other angles and details.
  - The exact model and colour only. No watermarks, no collages, no screenshots, no photos of people unless nothing else exists. The largest size available, under 5 MB.
  - Prefer links on the manufacturer's own media/press CDN or a store CDN (e.g. cdn.shopify.com) — sites that let other sites load their images.
  - alt: a short description of what the image shows.`;

const FORMAT = `FORMAT
\`\`\`json
{
  "name": "",
  "brand": "",
  "category": "",
  "short_description": "",
  "description": "",
  "tags": [],
  "release_year": null,
  "warranty_months": null,
  "warranty_note": "",
  "video_url": "",
  "meta_title": "",
  "meta_description": "",
  "variants": [
    {
      "options": { "<option name>": "<value>" },
      "name_suffix": "",
      "sku": "",
      "price": null,
      "compare_at_price": null,
      "barcode": "",
      "weight_grams": null
    }
  ],
  "specifications": [
    { "group": "Display", "rows": [{ "label": "Size", "value": "14 in" }] }
  ],
  "filters": { "<filter name>": ["<value>"] },
  "images": [{ "url": "https://…/product-front.png", "alt": "" }]
}
\`\`\``;

function valueList(name: string, unit: string, values: string[]): string {
  const label = unit ? `${name} (${unit})` : name;
  return `    ${label}: ${values.length > 0 ? values.join(" | ") : "(no values yet)"}`;
}

function describeType(type: FillProductType): string {
  const lines = [type.name];
  lines.push(
    type.axes.length > 0
      ? "  Options (a variant is chosen by these):"
      : "  Options: none — one variant only.",
  );
  for (const { attribute, values } of type.axes) {
    lines.push(
      valueList(
        attribute.name,
        attribute.unit,
        values.map((value) => value.value_text),
      ),
    );
  }
  if (type.facets.length > 0) lines.push("  Filters:");
  for (const { attribute, values } of type.facets) {
    lines.push(
      valueList(
        attribute.name,
        attribute.unit,
        values.map((value) => value.value_text),
      ),
    );
  }
  return lines.join("\n");
}

export function buildPrompt(
  catalogue: FillCatalogue,
  productName: string,
): string {
  const typeName = (id: string) =>
    catalogue.productTypes.find((type) => type.id === id)?.name ?? "";

  const brands = catalogue.brands.map((brand) => brand.name).join(", ");
  const categories = catalogue.categories
    .map(
      (category) => `- ${category.path} [${typeName(category.productTypeId)}]`,
    )
    .join("\n");
  const types = catalogue.productTypes.map(describeType).join("\n\n");

  return [
    INTRO,
    `BRANDS\n${brands || "(none yet)"}`,
    `CATEGORIES\n${categories}`,
    `PRODUCT TYPES\n${types}`,
    RULES,
    FORMAT,
    `PRODUCT: ${productName.trim()}`,
  ].join("\n\n");
}

// ─── Reading the answer ──────────────────────────────────────────────────────
//
// Every field is lenient: a field Claude got wrong becomes empty instead of
// refusing the whole paste, and a bad entry in a list is dropped on its own.

const text = z
  .unknown()
  .optional()
  .transform((value) =>
    typeof value === "string" || typeof value === "number"
      ? String(value).trim()
      : "",
  );

/** `"Rs. 2,89,999"`, `289999` and `"289999.00"` all read as 289999. */
function toNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const match = value.replace(/,/g, "").match(/\d+(\.\d+)?/);
  return match ? Number(match[0]) : null;
}

const amount = z.unknown().optional().transform(toNumber);

function toStrings(value: unknown): string[] {
  const list = Array.isArray(value) ? value : [value];
  return list
    .filter(
      (entry) =>
        typeof entry === "string" ||
        typeof entry === "number" ||
        typeof entry === "boolean",
    )
    .map((entry) => String(entry).trim())
    .filter(Boolean);
}

function lenientArray<T extends z.ZodType>(item: T) {
  return z
    .unknown()
    .optional()
    .transform((value) => (Array.isArray(value) ? value : []))
    .transform((entries) =>
      entries.flatMap((entry) => {
        const parsed = item.safeParse(entry);
        return parsed.success ? [parsed.data as z.output<T>] : [];
      }),
    );
}

const stringRecord = z
  .unknown()
  .optional()
  .transform((value): Record<string, string[]> =>
    typeof value === "object" && value !== null && !Array.isArray(value)
      ? Object.fromEntries(
          Object.entries(value).map(([key, entry]) => [
            key.trim(),
            toStrings(entry),
          ]),
        )
      : {},
  );

const VariantSchema = z.object({
  options: stringRecord,
  name_suffix: text,
  sku: text,
  price: amount,
  compare_at_price: amount,
  barcode: text,
  weight_grams: amount,
});

const SpecGroupSchema = z.object({
  group: text,
  rows: lenientArray(z.object({ label: text, value: text })),
});

const ImageSchema = z.union([
  z.string().transform((url) => ({ url, alt: "" })),
  z.object({ url: z.string(), alt: text }),
]);

const FillSchema = z.object({
  name: text,
  brand: text,
  category: text,
  short_description: text,
  description: text,
  tags: lenientArray(z.string()),
  release_year: amount,
  warranty_months: amount,
  warranty_note: text,
  video_url: text,
  meta_title: text,
  meta_description: text,
  variants: lenientArray(VariantSchema),
  specifications: lenientArray(SpecGroupSchema),
  filters: stringRecord,
  images: lenientArray(ImageSchema),
});

export type FillPayload = z.output<typeof FillSchema>;

export type ParseResult =
  { ok: true; payload: FillPayload } | { ok: false; message: string };

/** The JSON object in an answer — inside a code fence if there is one. */
function extractJson(raw: string): string | null {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced?.[1] ?? raw;
  const start = body.indexOf("{");
  if (start < 0) return null;
  // No closing brace: an answer cut off mid-way. Hand the rest to
  // `JSON.parse`, so it is reported as broken rather than as missing.
  const end = body.lastIndexOf("}");
  return end > start ? body.slice(start, end + 1) : body.slice(start);
}

export function parseFill(raw: string): ParseResult {
  const json = extractJson(raw);
  if (json === null) {
    return {
      ok: false,
      message:
        "No JSON was found. Paste Claude's whole answer — its copy button copies all of it.",
    };
  }
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return {
      ok: false,
      message:
        "The JSON in that answer is broken, possibly cut off. Ask Claude to send the JSON again, then paste it here.",
    };
  }
  const parsed = FillSchema.safeParse(data);
  if (!parsed.success || !hasContent(parsed.data)) {
    return {
      ok: false,
      message:
        "That answer has nothing to fill in. Check that the last line of the prompt names the product.",
    };
  }
  return { ok: true, payload: parsed.data };
}

function hasContent(payload: FillPayload): boolean {
  return Boolean(
    payload.name ||
    payload.description ||
    payload.variants.length > 0 ||
    payload.specifications.length > 0 ||
    payload.images.length > 0,
  );
}

// ─── Matching names to the catalogue ─────────────────────────────────────────

/** `"16 GB"`, `"16GB"` and `"16-gb"` are one value. */
function norm(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]/g, "");
}

function matchBrand(name: string, brands: Brand[]): Brand | undefined {
  const wanted = norm(name);
  if (!wanted) return undefined;
  return brands.find(
    (brand) => norm(brand.name) === wanted || norm(brand.slug) === wanted,
  );
}

/** By full path; failing that, by the last segment if only one leaf has that name. */
function matchCategory(
  raw: string,
  categories: FillCategory[],
): FillCategory | undefined {
  const cleaned = raw.replace(/\[[^\]]*\]\s*$/, "");
  const wanted = norm(cleaned);
  if (!wanted) return undefined;
  const byPath = categories.find((row) => norm(row.path) === wanted);
  if (byPath) return byPath;
  const leaf = norm(cleaned.split(/>|›|\//).pop() ?? "");
  const byName = categories.filter((row) => norm(row.name) === leaf);
  return byName.length === 1 ? byName[0] : undefined;
}

function findAttribute(
  name: string,
  attributes: FillAttribute[],
): FillAttribute | undefined {
  const wanted = norm(name.replace(/\([^)]*\)\s*$/, ""));
  return attributes.find(
    ({ attribute }) =>
      norm(attribute.name) === wanted || norm(attribute.code) === wanted,
  );
}

function findValue(
  raw: string,
  { attribute, values }: FillAttribute,
): AttributeValue | undefined {
  const wanted = norm(raw);
  return values.find(
    (value) =>
      norm(value.value_text) === wanted ||
      norm(`${value.value_text}${attribute.unit}`) === wanted,
  );
}

// ─── Planning the fill ───────────────────────────────────────────────────────

type TextField =
  | "short_description"
  | "description"
  | "warranty_note"
  | "meta_title"
  | "meta_description";

const TEXT_FIELDS: TextField[] = [
  "short_description",
  "description",
  "warranty_note",
  "meta_title",
  "meta_description",
];

function cleanTags(tags: string[]): string[] {
  const cleaned = tags
    .map((tag) => tag.trim().toLowerCase())
    .filter((tag) => tag.length > 0 && tag.length <= 30);
  return [...new Set(cleaned)].slice(0, 20);
}

function wholeIn(value: number | null, min: number, max: number) {
  return value !== null &&
    Number.isInteger(value) &&
    value >= min &&
    value <= max
    ? value
    : null;
}

/**
 * Name, slug, words, years and links. A never-saved product's slug follows
 * the name the same way `DetailsCard` does; a saved one's is an address and
 * is never touched.
 */
function planDetails(
  current: ProductEditorValues,
  payload: FillPayload,
  isSaved: boolean,
  notes: string[],
): Partial<ProductEditorValues> {
  const patch: Partial<ProductEditorValues> = {};
  if (payload.name) {
    patch.name = payload.name;
    const followsName =
      current.slug === "" || current.slug === slugify(current.name);
    if (!isSaved && followsName) patch.slug = slugify(payload.name);
  }
  for (const field of TEXT_FIELDS) {
    if (payload[field]) patch[field] = payload[field];
  }
  const tags = cleanTags(payload.tags);
  if (tags.length > 0) patch.tags = tags;
  const year = wholeIn(payload.release_year, 1990, 2100);
  if (year !== null) patch.release_year = year;
  const warranty = wholeIn(payload.warranty_months, 0, 240);
  if (warranty !== null) patch.warranty_months = warranty;
  if (payload.video_url) {
    if (
      VIDEO_URL_PATTERN.test(payload.video_url) &&
      payload.video_url.length <= VIDEO_URL_MAX
    ) {
      patch.video_url = payload.video_url;
    } else {
      notes.push(
        "The video link was not an https:// link, so it was left out.",
      );
    }
  }
  return patch;
}

/**
 * Brand and category, by name. A saved product keeps its category — moving
 * it can be refused (`categoryMoveBlocked`) and drops its filters, which is
 * a decision for the Organisation card, not a side effect of a paste.
 */
function planOrganisation(
  current: ProductEditorValues,
  payload: FillPayload,
  catalogue: FillCatalogue,
  isSaved: boolean,
  notes: string[],
): { patch: Partial<ProductEditorValues>; productTypeId: string | null } {
  const patch: Partial<ProductEditorValues> = {};
  const brand = matchBrand(payload.brand, catalogue.brands);
  if (brand) patch.brand = brand.id;
  else if (payload.brand) {
    notes.push(
      `The brand “${payload.brand}” is not in the catalogue. Add it under Taxonomy › Brands, then choose it in Organisation.`,
    );
  }

  const suggested = matchCategory(payload.category, catalogue.categories);
  if (!suggested && payload.category) {
    notes.push(
      `The category “${payload.category}” matched none of yours. Choose one in Organisation, then paste again to fill the variants and filters.`,
    );
  } else if (suggested && isSaved && current.category !== suggested.id) {
    notes.push(
      `The saved category was kept. Claude suggested “${suggested.path}”.`,
    );
  } else if (suggested) {
    patch.category = suggested.id;
  }

  const categoryId = patch.category ?? current.category;
  const productTypeId =
    catalogue.categories.find((row) => row.id === categoryId)?.productTypeId ??
    null;
  if (productTypeId === null && !payload.category) {
    notes.push(
      "Choose a category in Organisation, then paste again to fill the variants and filters.",
    );
  }
  return { patch, productTypeId };
}

function cleanSku(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "-")
    .replace(/[^A-Z0-9._-]/g, "")
    .slice(0, 40);
}

function uniqueSku(sku: string, taken: Set<string>): string {
  let candidate = sku;
  for (let n = 2; candidate && taken.has(candidate); n += 1) {
    candidate = `${sku}-${n}`;
  }
  if (candidate) taken.add(candidate);
  return candidate;
}

function matchOptions(
  options: Record<string, string[]>,
  axes: FillAttribute[],
  notes: string[],
): Record<string, string> {
  const axisValues: Record<string, string> = {};
  for (const [name, raws] of Object.entries(options)) {
    const axis = findAttribute(name, axes);
    const raw = raws[0] ?? "";
    if (!axis) {
      notes.push(
        `“${name}” is not an option of this product type, so it was left out.`,
      );
      continue;
    }
    const value = findValue(raw, axis);
    if (value) axisValues[axis.attribute.id] = value.id;
    else {
      notes.push(
        `${axis.attribute.name} “${raw}” is not a value yet. Add it under Taxonomy, then pick it in the variant row.`,
      );
    }
  }
  return axisValues;
}

type PayloadVariant = FillPayload["variants"][number];

function toVariantDraft(
  entry: PayloadVariant,
  axisValues: Record<string, string>,
  axes: FillAttribute[],
  productName: string,
  isFirst: boolean,
  skus: Set<string>,
): VariantDraft {
  const labels = axes
    .map(
      (axis) =>
        axis.values.find((value) => value.id === axisValues[axis.attribute.id])
          ?.value_text ?? "",
    )
    .filter(Boolean);
  const price = entry.price !== null && entry.price > 0 ? entry.price : "";
  const compare =
    price !== "" &&
    entry.compare_at_price !== null &&
    entry.compare_at_price > price
      ? entry.compare_at_price
      : "";
  const sku = cleanSku(entry.sku);
  return {
    ...blankVariant(isFirst),
    sku: uniqueSku(
      SKU_PATTERN.test(sku) ? sku : suggestSku(productName, labels),
      skus,
    ),
    name_suffix: entry.name_suffix,
    axisValues,
    price,
    compare_at_price: compare,
    barcode: entry.barcode.replace(/\s+/g, ""),
    weight_grams:
      entry.weight_grams !== null && entry.weight_grams > 0
        ? Math.round(entry.weight_grams)
        : null,
  };
}

/**
 * Variant rows, only while the form has no saved ones — a saved variant
 * replaced here would be deleted on Save, and its stock ledger with it.
 */
function planVariants(
  current: ProductEditorValues,
  payload: FillPayload,
  type: FillProductType | null,
  productName: string,
  notes: string[],
): VariantDraft[] | null {
  if (payload.variants.length === 0) return null;
  if (current.variants.some((row) => row.id !== null)) {
    notes.push(
      "The variants were left as they are, because this product already has saved ones.",
    );
    return null;
  }
  if (!type) return null;

  const axisIds = type.axes.map((axis) => axis.attribute.id);
  const entries =
    axisIds.length === 0 ? payload.variants.slice(0, 1) : payload.variants;
  if (entries.length < payload.variants.length) {
    notes.push(
      `${type.name} has no options, so only the first variant's price and SKU were used.`,
    );
  }

  const drafts: VariantDraft[] = [];
  const combos = new Set<string>();
  const skus = new Set<string>();
  for (const entry of entries) {
    const axisValues = matchOptions(entry.options, type.axes, notes);
    const complete = axisIds.every((id) => axisValues[id]);
    const combo = combinationKey(axisValues, axisIds);
    if (complete && combos.has(combo)) continue;
    if (complete) combos.add(combo);
    drafts.push(
      toVariantDraft(
        entry,
        axisValues,
        type.axes,
        productName,
        drafts.length === 0,
        skus,
      ),
    );
  }
  if (drafts.some((row) => row.price === "")) {
    notes.push(
      "Claude found no Nepal price for some variants. Enter those prices before you publish.",
    );
  }
  return drafts;
}

/** Groups merged by name; blank rows and repeated labels dropped. */
function planSpecifications(payload: FillPayload): SpecGroupFormValue[] | null {
  const groups = new Map<string, SpecGroupFormValue>();
  for (const entry of payload.specifications) {
    const name = (entry.group || "General").slice(0, 100);
    const group = groups.get(norm(name)) ?? { name, rows: [] };
    for (const row of entry.rows) {
      const label = row.label.slice(0, 150);
      const value = row.value.slice(0, 500);
      const repeated = group.rows.some(
        (kept) => kept.label.trim().toLowerCase() === label.toLowerCase(),
      );
      if (label && value && !repeated) group.rows.push({ label, value });
    }
    if (group.rows.length > 0) groups.set(norm(name), group);
  }
  return groups.size > 0 ? [...groups.values()] : null;
}

function planFilters(
  current: Record<string, string[]>,
  payload: FillPayload,
  type: FillProductType | null,
  notes: string[],
): Record<string, string[]> | null {
  if (!type) return null;
  const next = { ...current };
  let changed = false;
  for (const [name, raws] of Object.entries(payload.filters)) {
    const facet = findAttribute(name, type.facets);
    if (!facet) {
      // An option named as a filter is already on the variants — not an error.
      if (!findAttribute(name, type.axes)) {
        notes.push(
          `“${name}” is not a filter of ${type.name}, so it was left out.`,
        );
      }
      continue;
    }
    const ids: string[] = [];
    for (const raw of raws) {
      const value = findValue(raw, facet);
      if (value) ids.push(value.id);
      else {
        notes.push(
          `${facet.attribute.name} “${raw}” is not a value yet. Add it under Taxonomy, then pick it in Filters.`,
        );
      }
    }
    if (ids.length > 0) {
      next[facet.attribute.id] = [...new Set(ids)];
      changed = true;
    }
  }
  return changed ? next : null;
}

const MAX_IMAGES = 10;

function planImages(payload: FillPayload, notes: string[]): FillImage[] {
  const seen = new Set<string>();
  let skipped = 0;
  const images: FillImage[] = [];
  for (const image of payload.images) {
    const url = image.url.trim();
    if (!url.startsWith("https://")) skipped += 1;
    else if (!seen.has(url)) {
      seen.add(url);
      images.push({ url, alt: image.alt.slice(0, 200) });
    }
  }
  if (skipped > 0) {
    notes.push(
      `${skipped === 1 ? "One image link was" : `${skipped} image links were`} not https:// and left out.`,
    );
  }
  return images.slice(0, MAX_IMAGES);
}

function filledSections(
  patch: Partial<ProductEditorValues>,
  counts: { variants: number; specs: number; filters: boolean },
): string[] {
  const filled: string[] = [];
  if (patch.name || patch.description || patch.short_description) {
    filled.push("Details");
  }
  if (patch.brand || patch.category || patch.tags) filled.push("Organisation");
  if (counts.variants > 0) {
    filled.push(`Variants (${counts.variants})`);
  }
  if (counts.specs > 0) filled.push(`Specifications (${counts.specs} rows)`);
  if (counts.filters) filled.push("Filters");
  if (patch.meta_title || patch.meta_description) filled.push("Search listing");
  if (patch.release_year || patch.warranty_months) filled.push("Warranty");
  return filled;
}

/**
 * What a paste does to the form. Text overwrites; brand, category, option and
 * filter values are matched to the catalogue by name, and whatever does not
 * match becomes a note rather than a guess. Images are only listed here —
 * downloading them is the card's job.
 */
export function planFill(
  current: ProductEditorValues,
  payload: FillPayload,
  catalogue: FillCatalogue,
  isSaved: boolean,
): FillPlan {
  const notes: string[] = [];
  const details = planDetails(current, payload, isSaved, notes);
  const organisation = planOrganisation(
    current,
    payload,
    catalogue,
    isSaved,
    notes,
  );
  const type =
    catalogue.productTypes.find(
      (row) => row.id === organisation.productTypeId,
    ) ?? null;
  const name = details.name ?? current.name;
  const variants = planVariants(current, payload, type, name, notes);
  const groups = planSpecifications(payload);
  const facetValues = planFilters(current.facetValues, payload, type, notes);
  const images = planImages(payload, notes);

  const patch = { ...details, ...organisation.patch };
  return {
    values: {
      ...current,
      ...patch,
      variants: variants ?? current.variants,
      groups: groups ?? current.groups,
      facetValues: facetValues ?? current.facetValues,
    },
    images,
    filled: filledSections(patch, {
      variants: variants?.length ?? 0,
      specs: (groups ?? []).reduce((sum, group) => sum + group.rows.length, 0),
      filters: facetValues !== null,
    }),
    notes: [...new Set(notes)],
  };
}

// ─── Images ──────────────────────────────────────────────────────────────────

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_EDGE = 3000;
const DOWNLOAD_TIMEOUT_MS = 20_000;

function extensionOf(type: string): string {
  if (type === "image/jpeg") return "jpg";
  return type.replace("image/", "") || "png";
}

/**
 * Anything the browser can decode but the backend will not take (AVIF, GIF,
 * an oversized PNG) is redrawn as WebP — which keeps transparency — at most
 * `MAX_EDGE` on its long side.
 */
async function reencode(blob: Blob, baseName: string): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob);
  } catch {
    throw new Error("It is not an image this browser can read.");
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const out = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.9),
  );
  if (!out || out.size > IMAGE_MAX_BYTES) {
    throw new Error("The image is too large to upload, even resized.");
  }
  return new File([out], `${baseName}.${extensionOf(out.type)}`, {
    type: out.type,
  });
}

/**
 * Downloads an image straight from the browser. That only works where the
 * image's host allows other sites to read it (CORS); anything else is
 * reported, with its link, for the operator to save and drop in by hand.
 */
export async function downloadImage(
  url: string,
  baseName: string,
): Promise<File> {
  let response: Response;
  try {
    response = await fetch(url, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
    });
  } catch {
    throw new Error(
      "Its site does not let other sites download it, or it timed out.",
    );
  }
  if (!response.ok) throw new Error(`The link answered ${response.status}.`);
  return toUploadableImage(await response.blob(), baseName);
}

/**
 * An image the backend will take: a JPEG, PNG or WEBP within the size limit
 * goes as it is (a dropped file keeps its own name); anything else the
 * browser can decode is redrawn as WEBP. Shared by the paste download and
 * the Media card's drop, so both send only what `inventory` accepts.
 */
export async function toUploadableImage(
  blob: Blob,
  baseName: string,
): Promise<File> {
  if (ACCEPTED_TYPES.includes(blob.type) && blob.size <= IMAGE_MAX_BYTES) {
    if (blob instanceof File) return blob;
    return new File([blob], `${baseName}.${extensionOf(blob.type)}`, {
      type: blob.type,
    });
  }
  return reencode(blob, baseName);
}

/** A downloaded file as a staged tile — the same shape `MediaCard` makes on drop. */
export function stagedImage(key: string, file: File, alt: string): ImageDraft {
  return {
    key,
    id: null,
    url: "",
    previewUrl: URL.createObjectURL(file),
    fileName: file.name,
    alt_text: alt,
    is_primary: false,
    variantKey: null,
    removed: false,
  };
}

/** Appends tiles; the first becomes primary only when no kept image already is. */
export function appendStaged(
  images: ImageDraft[],
  staged: ImageDraft[],
): ImageDraft[] {
  const hasPrimary = images.some((image) => !image.removed && image.is_primary);
  const added = staged.map((image, index) => ({
    ...image,
    is_primary: !hasPrimary && index === 0,
  }));
  return [...images, ...added];
}

/** Every image at once, in the answer's order; never rejects. */
export async function downloadAll(
  images: FillImage[],
  baseName: string,
): Promise<DownloadOutcome> {
  const settled = await Promise.allSettled(
    images.map((image, index) =>
      downloadImage(image.url, `${baseName}-${index + 1}`),
    ),
  );
  const outcome: DownloadOutcome = { files: [], failed: [] };
  settled.forEach((result, index) => {
    const image = images[index]!;
    if (result.status === "fulfilled") {
      outcome.files.push({ file: result.value, image });
    } else {
      outcome.failed.push({
        url: image.url,
        reason:
          result.reason instanceof Error
            ? result.reason.message
            : "It could not be downloaded.",
      });
    }
  });
  return outcome;
}
