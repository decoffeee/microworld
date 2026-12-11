import { getApiErrorMessage } from "@/lib/api";
import { fieldMessages } from "@/lib/types";

import * as api from "./products.api";
import {
  IMAGE_LAST_ON_PUBLISHED_NOTE,
  VARIANT_DELETE_PUBLISHED_NOTE,
  productsErrorCode,
  productsErrorDetails,
  productsRefusalFor,
  relatedWriteMessage,
  variantWriteMessage,
} from "./products.constants";
import type {
  EditorSection,
  ImageDraft,
  ProductBasicsFormValues,
  ProductEditorValues,
  RelatedDraft,
  VariantDraft,
} from "./products.types";
import { isBlankVariant } from "./products.utils";

/**
 * The editor's one Save, turned into the calls the backend actually has.
 *
 * ## Why this file exists
 *
 * `inventory` has no "save a product whole": the record, its variants, its
 * specification sheet, its filters, its images and its related links are six
 * endpoints with four verbs between them. The page still has one Save, so
 * this is where one becomes many — and where the answer "which of them
 * landed?" is worked out, because a run can land partly and the page must be
 * able to say exactly what it kept.
 *
 * ## The order, and why it is this one
 *
 * 1. **The record.** A new product has no id until this returns, and a
 *    refused category leaves every later section describing a product type
 *    the server does not agree it has. So a failure here **stops the run**.
 * 2. **Variants** — deletes, then updates, then creates. A struck-out row
 *    frees its option combination before a new row claims it.
 * 3. **Specifications**, 4. **Filters** — one wholesale `PUT` each.
 * 5. **Images** — uploads, then metadata, then deletes. A published product
 *    may not pass through zero images, so the replacement goes up before the
 *    original comes down. Uploads run after variants because a staged image
 *    can be bound to a variant created thirty lines earlier.
 * 6. **Related** — deletes, then creates.
 *
 * Sections 2–6 are independent: one failing does not stop the next, and
 * inside a collection one row failing does not stop the next row.
 *
 * ## What it does not do
 *
 * It notifies nothing and touches no cache or form. It returns a
 * `SaveOutcome`; `ProductEditor` re-reads the product and rebases the form on
 * it — saved work stops being dirty, refused work keeps the operator's edits.
 */

export interface SaveInput {
  /** `null` on `/new` until the first run creates the record. */
  productId: string | null;
  /** The form as it was last read from the server — what "changed" is measured against. */
  baseline: ProductEditorValues;
  values: ProductEditorValues;
  /**
   * The variant-axis and filter attributes of the product type the chosen
   * category carries. A category change leaves values keyed by the old type's
   * attributes in the form; only these ids ever reach the wire.
   */
  axisIds: string[];
  facetIds: string[];
  /** The staged images' files, by `ImageDraft.key`. */
  fileFor: (key: string) => File | undefined;
  /** The description a staged image gets when its own is left blank. */
  altTextFor: (position: number) => string;
}

export interface SaveOutcome {
  /** Set once the record exists — also when later sections then failed. */
  productId: string | null;
  /** True when the run began by creating the product. */
  created: boolean;
  /** One sentence per card that kept unsaved work. Empty means everything landed. */
  failures: Partial<Record<EditorSection, string>>;
  /** Server messages for the record's own fields — `slug`, `name`, … */
  fieldErrors: Record<string, string>;
  /** Rows that kept their edits, by draft key. */
  failedKeys: { variants: string[]; images: string[]; related: string[] };
  /** Draft key → the id the server gave a row created in this run. */
  createdVariantIds: Record<string, string>;
  /** True when an opening stock was recorded — the stock screens are stale. */
  stockChanged: boolean;
  categoryChanged: boolean;
}

const BASICS_FIELDS = [
  "name",
  "slug",
  "brand",
  "category",
  "short_description",
  "description",
  "is_featured",
  "release_year",
  "warranty_months",
  "warranty_note",
  "tags",
  "meta_title",
  "meta_description",
  "video_url",
] as const satisfies readonly (keyof ProductBasicsFormValues)[];

/** The record's own fields, and nothing a collection card owns. */
function basicsOf(values: ProductEditorValues): ProductBasicsFormValues {
  return {
    name: values.name.trim(),
    slug: values.slug.trim(),
    brand: values.brand,
    category: values.category,
    short_description: values.short_description,
    description: values.description,
    is_featured: values.is_featured,
    release_year: values.release_year,
    warranty_months: values.warranty_months,
    warranty_note: values.warranty_note,
    tags: values.tags,
    meta_title: values.meta_title,
    meta_description: values.meta_description,
    video_url: values.video_url.trim(),
  };
}

/** Plain-data equality. Every value compared here is JSON by construction. */
function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Collects the per-row sentences of one card into the one line it shows. */
class Refusals {
  private readonly lines: string[] = [];
  readonly keys: string[] = [];

  add(key: string, line: string) {
    this.keys.push(key);
    this.lines.push(line);
  }

  note(line: string) {
    this.lines.push(line);
  }

  get text(): string | undefined {
    return this.lines.length > 0 ? this.lines.join(" ") : undefined;
  }
}

// ─── 1. The record ───────────────────────────────────────────────────────────

function recordFieldErrors(error: unknown): Record<string, string> {
  const details = productsErrorDetails(error);
  const errors: Record<string, string> = {};
  for (const field of BASICS_FIELDS) {
    const messages = fieldMessages(details, field);
    if (messages) errors[field] = messages.join(" ");
  }
  if (productsErrorCode(error) === "INVENTORY_PRODUCT_CATEGORY_INVALID") {
    errors.category = productsRefusalFor(error);
  }
  return errors;
}

function recordMessage(error: unknown, fieldErrors: Record<string, string>) {
  const named = Object.values(fieldErrors);
  if (named.length > 0) return named.join(" ");
  return getApiErrorMessage(error);
}

// ─── 2. Variants ─────────────────────────────────────────────────────────────

function variantMessage(error: unknown, removing: boolean): string {
  const code = productsErrorCode(error);
  if (removing && code === "INVENTORY_VARIANT_DELETE_BLOCKED") {
    return "has stock history and can't be deleted — undo the removal and switch it off instead.";
  }
  if (removing && code === "INVENTORY_PRODUCT_PUBLISH_BLOCKED") {
    return VARIANT_DELETE_PUBLISHED_NOTE;
  }
  return variantWriteMessage(error) ?? getApiErrorMessage(error);
}

/** The fields a variant `PATCH` carries — the draft minus what only the page uses. */
function writable(variant: VariantDraft) {
  return {
    sku: variant.sku.trim().toUpperCase(),
    name_suffix: variant.name_suffix,
    axisValues: variant.axisValues,
    price: variant.price,
    compare_at_price: variant.compare_at_price,
    cost_price: variant.cost_price,
    low_stock_threshold: variant.low_stock_threshold,
    is_default: variant.is_default,
    is_active: variant.is_active,
    barcode: variant.barcode,
    weight_grams: variant.weight_grams,
  };
}

interface VariantRun {
  refusals: Refusals;
  createdIds: Record<string, string>;
  deletedIds: string[];
  stockChanged: boolean;
}

async function saveVariants(
  productId: string,
  input: SaveInput,
): Promise<VariantRun> {
  const run: VariantRun = {
    refusals: new Refusals(),
    createdIds: {},
    deletedIds: [],
    stockChanged: false,
  };
  const before = new Map(input.baseline.variants.map((row) => [row.key, row]));
  const label = (variant: VariantDraft) =>
    variant.sku.trim() || "A new variant";

  for (const variant of input.values.variants) {
    if (!variant.removed || !variant.id) continue;
    try {
      await api.removeVariant(variant.id);
      run.deletedIds.push(variant.id);
    } catch (error) {
      run.refusals.add(
        variant.key,
        `${label(variant)}: ${variantMessage(error, true)}`,
      );
    }
  }

  // The row taking the default flag goes first: the server demotes the old
  // default itself, so by the time that row's own patch says "not default" it
  // already is not — and the product is never without one in between.
  const updates = [...input.values.variants].sort(
    (a, b) => Number(b.is_default) - Number(a.is_default),
  );
  for (const variant of updates) {
    if (variant.removed || !variant.id) continue;
    const saved = before.get(variant.key);
    if (saved && same(writable(saved), writable(variant))) continue;
    try {
      await api.updateVariant(variant.id, variant);
    } catch (error) {
      run.refusals.add(
        variant.key,
        `${label(variant)}: ${variantMessage(error, false)}`,
      );
    }
  }

  for (const variant of input.values.variants) {
    if (variant.removed || variant.id || isBlankVariant(variant)) continue;
    let createdId: string;
    try {
      createdId = (await api.createVariant(productId, variant)).id;
      run.createdIds[variant.key] = createdId;
    } catch (error) {
      run.refusals.add(
        variant.key,
        `${label(variant)}: ${variantMessage(error, false)}`,
      );
      continue;
    }
    if (
      typeof variant.opening_stock === "number" &&
      variant.opening_stock > 0
    ) {
      try {
        await api.recordOpeningStock(createdId, variant.opening_stock);
        run.stockChanged = true;
      } catch {
        // The variant itself is saved, so the row is not marked as failed —
        // only the stock is missing, and the ledger is where it is put right.
        run.refusals.note(
          `${label(variant)} was saved, but its opening stock was not recorded — add it from the stock ledger.`,
        );
      }
    }
  }

  return run;
}

// ─── 5. Images ───────────────────────────────────────────────────────────────

function imageMessage(error: unknown, removing: boolean): string {
  const code = productsErrorCode(error);
  if (removing && code === "INVENTORY_PRODUCT_PUBLISH_BLOCKED") {
    return IMAGE_LAST_ON_PUBLISHED_NOTE;
  }
  if (code === "INVENTORY_IMAGE_VARIANT_MISMATCH") {
    return productsRefusalFor(error);
  }
  const file = fieldMessages(productsErrorDetails(error), "image");
  return file ? file.join(" ") : getApiErrorMessage(error);
}

async function saveImages(
  productId: string,
  input: SaveInput,
  variants: VariantRun,
): Promise<Refusals> {
  const refusals = new Refusals();
  const before = new Map(input.baseline.images.map((row) => [row.key, row]));
  const beforeOrder = input.baseline.images.map((row) => row.key);

  // Images bound to a variant deleted a moment ago went with it — the server
  // removed them, so there is nothing left to patch or delete.
  const gone = (image: ImageDraft) =>
    image.variantKey !== null && variants.deletedIds.includes(image.variantKey);
  const kept = input.values.images.filter(
    (image) => !image.removed && !gone(image),
  );
  const label = (image: ImageDraft, position: number) =>
    image.fileName || `Image ${position}`;

  for (const [index, image] of kept.entries()) {
    if (image.id) continue;
    const file = input.fileFor(image.key);
    if (!file) {
      refusals.add(
        image.key,
        `${label(image, index + 1)}: choose the file again.`,
      );
      continue;
    }
    // A staged image can name a variant created in this same run. A variant
    // that failed to save has no id, and the image goes up unbound.
    const boundTo = image.variantKey
      ? input.values.variants.find((row) => row.key === image.variantKey)
      : undefined;
    const variantId = boundTo
      ? (boundTo.id ?? variants.createdIds[boundTo.key] ?? null)
      : null;
    try {
      await api.uploadImage(productId, {
        file,
        alt_text: image.alt_text.trim() || input.altTextFor(index + 1),
        variant: variantId,
        display_order: index,
        is_primary: image.is_primary,
      });
    } catch (error) {
      refusals.add(
        image.key,
        `${label(image, index + 1)}: ${imageMessage(error, false)}`,
      );
    }
  }

  for (const [index, image] of kept.entries()) {
    if (!image.id) continue;
    const saved = before.get(image.key);
    const moved = beforeOrder.indexOf(image.key) !== index;
    const changed =
      !saved ||
      saved.alt_text !== image.alt_text ||
      saved.is_primary !== image.is_primary;
    if (!moved && !changed) continue;
    try {
      await api.updateImage(image.id, {
        alt_text: image.alt_text.trim() || input.altTextFor(index + 1),
        display_order: index,
        // Only ever promoted: the server demotes the old primary itself, and
        // sending `false` to the current one would leave the product with none.
        ...(image.is_primary ? { is_primary: true } : {}),
      });
    } catch (error) {
      refusals.add(
        image.key,
        `${label(image, index + 1)}: ${imageMessage(error, false)}`,
      );
    }
  }

  for (const image of input.values.images) {
    if (!image.removed || !image.id || gone(image)) continue;
    try {
      await api.removeImage(image.id);
    } catch (error) {
      refusals.add(image.key, imageMessage(error, true));
    }
  }

  return refusals;
}

// ─── 6. Related ──────────────────────────────────────────────────────────────

async function saveRelated(
  productId: string,
  related: RelatedDraft[],
): Promise<Refusals> {
  const refusals = new Refusals();
  for (const link of related) {
    if (!link.removed || !link.link_id) continue;
    try {
      await api.removeRelated(link.link_id);
    } catch (error) {
      refusals.add(link.key, `${link.name}: ${getApiErrorMessage(error)}`);
    }
  }
  for (const link of related) {
    if (link.removed || link.link_id) continue;
    try {
      await api.createRelated(productId, {
        to_product: link.product_id,
        relation: link.relation,
      });
    } catch (error) {
      refusals.add(
        link.key,
        `${link.name}: ${relatedWriteMessage(error) ?? getApiErrorMessage(error)}`,
      );
    }
  }
  return refusals;
}

// ─── The run ─────────────────────────────────────────────────────────────────

function pick<T>(source: Record<string, T>, ids: string[]): Record<string, T> {
  const picked: Record<string, T> = {};
  for (const id of ids) {
    const value = source[id];
    if (value !== undefined) picked[id] = value;
  }
  return picked;
}

/** The form's values, with every attribute of another product type dropped. */
function forCurrentType(
  values: ProductEditorValues,
  input: SaveInput,
): ProductEditorValues {
  return {
    ...values,
    variants: values.variants.map((variant) => ({
      ...variant,
      axisValues: pick(variant.axisValues, input.axisIds),
    })),
    facetValues: pick(values.facetValues, input.facetIds),
  };
}

export async function saveProduct(raw: SaveInput): Promise<SaveOutcome> {
  const input: SaveInput = {
    ...raw,
    values: forCurrentType(raw.values, raw),
    baseline: forCurrentType(raw.baseline, raw),
  };
  const { baseline, values } = input;
  const outcome: SaveOutcome = {
    productId: input.productId,
    created: false,
    failures: {},
    fieldErrors: {},
    failedKeys: { variants: [], images: [], related: [] },
    createdVariantIds: {},
    stockChanged: false,
    categoryChanged: false,
  };

  const basics = basicsOf(values);
  try {
    if (outcome.productId === null) {
      outcome.productId = (await api.createProduct(basics)).id;
      outcome.created = true;
    } else if (!same(basics, basicsOf(baseline))) {
      await api.updateProduct(outcome.productId, basics);
      outcome.categoryChanged = basics.category !== baseline.category;
    }
  } catch (error) {
    outcome.fieldErrors = recordFieldErrors(error);
    outcome.failures.details = recordMessage(error, outcome.fieldErrors);
    return outcome;
  }
  const productId = outcome.productId;

  const variants = await saveVariants(productId, input);
  outcome.createdVariantIds = variants.createdIds;
  outcome.stockChanged = variants.stockChanged;
  outcome.failedKeys.variants = variants.refusals.keys;
  if (variants.refusals.text)
    outcome.failures.variants = variants.refusals.text;

  if (!same(values.groups, baseline.groups)) {
    try {
      await api.replaceSpecifications(productId, values.groups);
    } catch (error) {
      outcome.failures.specifications =
        productsErrorCode(error) === "INVENTORY_PRODUCT_SPEC_DUPLICATE"
          ? productsRefusalFor(error)
          : getApiErrorMessage(error);
    }
  }

  // A type-changing category move already dropped the old links server-side,
  // so the comparison is against what the form now holds, whatever it was.
  if (
    outcome.categoryChanged ||
    !same(values.facetValues, baseline.facetValues)
  ) {
    try {
      await api.replaceAttributes(productId, values.facetValues);
    } catch (error) {
      outcome.failures.filters =
        productsErrorCode(error) === "INVENTORY_VARIANT_COORDINATES_INVALID"
          ? "One of these values belongs to a different product type. Re-pick the filters."
          : getApiErrorMessage(error);
    }
  }

  const images = await saveImages(productId, input, variants);
  outcome.failedKeys.images = images.keys;
  if (images.text) outcome.failures.media = images.text;

  const related = await saveRelated(productId, values.related);
  outcome.failedKeys.related = related.keys;
  if (related.text) outcome.failures.related = related.text;

  return outcome;
}
