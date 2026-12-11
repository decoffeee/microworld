import { z } from "zod";

import { SLUG_PATTERN, slugify } from "@/lib/slug";

import {
  SKU_PATTERN,
  VIDEO_URL_MAX,
  VIDEO_URL_PATTERN,
} from "../../products.constants";
import type { SaveOutcome } from "../../products.save";
import type {
  EditorSection,
  ImageDraft,
  ProductAdminDetail,
  ProductEditorValues,
  RelatedDraft,
  VariantDraft,
} from "../../products.types";
import {
  attributeLinksToFacetValues,
  coordinatesToAxisValues,
  findDuplicateSpec,
  isBlankVariant,
  specRowsToGroups,
} from "../../products.utils";

// ─── Values ──────────────────────────────────────────────────────────────────

let keyCounter = 0;

/** A key for a row the server has not seen. Never sent anywhere. */
export function newKey(prefix: string): string {
  keyCounter += 1;
  return `${prefix}-new-${keyCounter}`;
}

export function emptyEditorValues(): ProductEditorValues {
  return {
    name: "",
    slug: "",
    brand: "",
    category: "",
    short_description: "",
    description: "",
    is_featured: false,
    release_year: null,
    warranty_months: null,
    warranty_note: "",
    tags: [],
    meta_title: "",
    meta_description: "",
    video_url: "",
    variants: [],
    groups: [],
    facetValues: {},
    images: [],
    related: [],
  };
}

export function blankVariant(isFirst: boolean): VariantDraft {
  return {
    key: newKey("variant"),
    id: null,
    sku: "",
    name_suffix: "",
    axisValues: {},
    price: "",
    compare_at_price: "",
    cost_price: "",
    low_stock_threshold: 5,
    is_default: isFirst,
    is_active: true,
    barcode: "",
    weight_grams: null,
    opening_stock: "",
    stock_cached: 0,
    removed: false,
  };
}

/** The saved record → the form. Saved rows are keyed by their own id. */
export function toEditorValues(
  product: ProductAdminDetail,
): ProductEditorValues {
  const variants: VariantDraft[] = product.variants.map((variant) => ({
    key: variant.id,
    id: variant.id,
    sku: variant.sku,
    name_suffix: variant.name_suffix,
    axisValues: coordinatesToAxisValues(variant.coordinates),
    price: Number(variant.price),
    compare_at_price: variant.compare_at_price
      ? Number(variant.compare_at_price)
      : "",
    cost_price: variant.cost_price ? Number(variant.cost_price) : "",
    low_stock_threshold: variant.low_stock_threshold,
    is_default: variant.is_default,
    is_active: variant.is_active,
    barcode: variant.barcode,
    weight_grams: variant.weight_grams,
    opening_stock: "",
    stock_cached: variant.stock_cached,
    removed: false,
  }));

  const images: ImageDraft[] = [...product.images]
    .sort((a, b) => a.display_order - b.display_order)
    .map((image) => ({
      key: image.id,
      id: image.id,
      url: image.url,
      previewUrl: "",
      fileName: "",
      alt_text: image.alt_text,
      is_primary: image.is_primary,
      variantKey: image.variant,
      removed: false,
    }));

  const related: RelatedDraft[] = product.related.map((link) => ({
    key: link.link_id,
    link_id: link.link_id,
    product_id: link.product_id,
    name: link.name,
    relation: link.relation,
    removed: false,
  }));

  return {
    name: product.name,
    slug: product.slug,
    brand: product.brand,
    category: product.category,
    short_description: product.short_description,
    description: product.description,
    is_featured: product.is_featured,
    release_year: product.release_year,
    warranty_months: product.warranty_months,
    warranty_note: product.warranty_note,
    tags: product.tags,
    meta_title: product.meta_title,
    meta_description: product.meta_description,
    video_url: product.video_url,
    variants,
    groups: specRowsToGroups(product.specifications),
    facetValues: attributeLinksToFacetValues(product.attribute_links),
    images,
    related,
  };
}

// ─── After a save ────────────────────────────────────────────────────────────

/** The server's rows, with every row that kept unsaved edits put back over them. */
function mergeRows<T extends { key: string }>(
  server: T[],
  drafts: T[],
  failedKeys: string[],
): T[] {
  const kept = drafts.filter((draft) => failedKeys.includes(draft.key));
  const serverKeys = new Set(server.map((row) => row.key));
  return [
    ...server.map((row) => kept.find((draft) => draft.key === row.key) ?? row),
    ...kept.filter((draft) => !serverKeys.has(draft.key)),
  ];
}

/**
 * What the form holds after a save: the re-read record, plus whatever the run
 * could not land. The form's dirty baseline becomes `server`, so exactly the
 * refused work is still "unsaved" — and still on screen, as the operator left it.
 */
export function mergeUnsaved(
  server: ProductEditorValues,
  values: ProductEditorValues,
  outcome: SaveOutcome,
): ProductEditorValues {
  // A staged image bound to a variant created in this run now points at a row
  // keyed by its server id.
  const images = values.images.map((image) => ({
    ...image,
    variantKey:
      image.variantKey === null
        ? null
        : (outcome.createdVariantIds[image.variantKey] ?? image.variantKey),
  }));
  return {
    ...server,
    variants: mergeRows(
      server.variants,
      values.variants,
      outcome.failedKeys.variants,
    ),
    groups: outcome.failures.specifications ? values.groups : server.groups,
    facetValues: outcome.failures.filters
      ? values.facetValues
      : server.facetValues,
    images: mergeRows(server.images, images, outcome.failedKeys.images),
    related: mergeRows(
      server.related,
      values.related,
      outcome.failedKeys.related,
    ),
  };
}

// ─── Inputs ──────────────────────────────────────────────────────────────────

/** A cleared Mantine `NumberInput` emits `""`; an optional number field holds `null`. */
export function numberOrNull(value: number | string): number | null {
  return typeof value === "number" ? value : null;
}

/** The same, for the money and stock fields whose empty state is `""`. */
export function numberOrBlank(value: number | string): number | "" {
  return typeof value === "number" ? value : "";
}

// ─── Variants ────────────────────────────────────────────────────────────────

/** The rows a save and a validation actually consider. */
export function liveVariants(variants: VariantDraft[]): VariantDraft[] {
  return variants.filter(
    (variant) => !variant.removed && !isBlankVariant(variant),
  );
}

/** One string per axis combination, in the type's own axis order. */
export function combinationKey(
  axisValues: Record<string, string>,
  axisIds: string[],
): string {
  return axisIds.map((id) => axisValues[id] ?? "").join("|");
}

/** Every combination of the picked values — the generator's cartesian product. */
export function combinationsOf(
  picked: Record<string, string[]>,
  axisIds: string[],
): Record<string, string>[] {
  let combos: Record<string, string>[] = [{}];
  for (const axisId of axisIds) {
    const values = picked[axisId] ?? [];
    if (values.length === 0) return [];
    combos = combos.flatMap((combo) =>
      values.map((value) => ({ ...combo, [axisId]: value })),
    );
  }
  return combos;
}

/**
 * A starting SKU from the product name and the row's option labels —
 * `ASUS-ROG-G14-16GB-1TB`. A suggestion in an editable box, cut to something a
 * shelf label can carry; uniqueness across the shop is the server's to judge.
 */
export function suggestSku(productName: string, labels: string[]): string {
  const stem = slugify(productName).split("-").slice(0, 4).join("-");
  const tail = labels.map((label) => slugify(label)).filter(Boolean);
  return [stem, ...tail].filter(Boolean).join("-").toUpperCase().slice(0, 40);
}

/** `"<name> — image 3"`, what a staged image is described as when left blank. */
export function defaultAltText(productName: string, position: number): string {
  const name = productName.trim() || "Product";
  return `${name} — image ${position}`;
}

// ─── Validation ──────────────────────────────────────────────────────────────

/**
 * What the schema cannot know at mount.
 *
 * `FormWrapper` captures `validation` once, but the axes a variant must carry
 * depend on the category the operator picks on this very page. The schema
 * therefore reads them through a getter the editor keeps current.
 */
export interface EditorRuntime {
  /** The variant-axis attribute ids of the chosen category's product type. */
  axisIds: string[];
  /** Its non-axis attribute ids — the filters the product itself can carry. */
  facetIds: string[];
  /** False while a chosen category's attributes are still loading. */
  attributesReady: boolean;
  /** A saved product moving to another product type while variants carry coordinates. */
  categoryMoveBlocked: boolean;
}

type Issue = (path: (string | number)[], message: string) => void;

function checkVariants(
  values: ProductEditorValues,
  axisIds: string[],
  issue: Issue,
) {
  const skus = new Map<string, number>();
  const combos = new Map<string, number>();

  values.variants.forEach((variant, index) => {
    if (variant.removed || isBlankVariant(variant)) return;
    const at = (field: string) => ["variants", index, field];

    const sku = variant.sku.trim().toUpperCase();
    if (sku === "") issue(at("sku"), "Give the variant a SKU.");
    else if (!SKU_PATTERN.test(sku)) {
      issue(at("sku"), "Letters, numbers, dots, hyphens and underscores only.");
    } else if (skus.has(sku)) {
      issue(at("sku"), "Another row already uses this SKU.");
    } else skus.set(sku, index);

    if (variant.price === "" || variant.price <= 0) {
      issue(at("price"), "Enter a price above zero.");
    } else if (
      variant.compare_at_price !== "" &&
      variant.compare_at_price <= variant.price
    ) {
      issue(at("compare_at_price"), "Must be above the price.");
    }

    // The axis-completeness guard. The server accepts a variant missing an
    // axis and never reports it (`inventory` §9), and such a variant breaks
    // the storefront's picker — so this rule is the only thing in its way.
    let complete = true;
    for (const axisId of axisIds) {
      if (!variant.axisValues[axisId]) {
        complete = false;
        issue(["variants", index, "axisValues", axisId], "Choose one.");
      }
    }
    if (complete) {
      const combo = combinationKey(variant.axisValues, axisIds);
      if (combos.has(combo)) {
        issue(
          at("sku"),
          axisIds.length > 0
            ? "Another row has the same options."
            : "This product type has no options, so it can have one variant only.",
        );
      } else combos.set(combo, index);
    }
  });
}

function checkSpecifications(values: ProductEditorValues, issue: Issue) {
  values.groups.forEach((group, groupIndex) => {
    if (group.name.trim() === "") {
      issue(["groups", groupIndex, "name"], "Name the group.");
    }
    group.rows.forEach((row, rowIndex) => {
      const at = (field: string) => [
        "groups",
        groupIndex,
        "rows",
        rowIndex,
        field,
      ];
      if (row.label.trim() === "") issue(at("label"), "Add a label.");
      if (row.value.trim() === "") issue(at("value"), "Add a value.");
    });
  });
  const duplicate = findDuplicateSpec(values.groups);
  if (duplicate) {
    issue(
      ["groups", duplicate.groupIndex, "rows", duplicate.rowIndex, "label"],
      "This group already has that label.",
    );
  }
}

/**
 * The page's two schemas. The record's own fields are plain Zod; everything
 * that spans rows (unique SKUs, complete and distinct option sets, repeated
 * spec labels) is a `superRefine` pathed at the exact input it concerns, so a
 * refusal lands on a field and not on the page.
 */
export function buildEditorSchemas(getRuntime: () => EditorRuntime) {
  const record = z.object({
    name: z.string().trim().min(1, "Give the product a name."),
    slug: z
      .string()
      .trim()
      .min(1, "Give the product a slug.")
      .regex(SLUG_PATTERN, "Lowercase letters, numbers and hyphens only."),
    brand: z.string().min(1, "Choose a brand."),
    category: z.string().min(1, "Choose a category."),
    release_year: z
      .number()
      .int()
      .min(1990, "Enter a year between 1990 and 2100.")
      .max(2100, "Enter a year between 1990 and 2100.")
      .nullable(),
    warranty_months: z.number().int().min(0).nullable(),
    tags: z
      .array(z.string().max(30, "Each tag must be 30 characters or fewer."))
      .max(20, "Up to 20 tags."),
    video_url: z
      .string()
      .trim()
      .max(VIDEO_URL_MAX, `At most ${VIDEO_URL_MAX} characters.`)
      .regex(VIDEO_URL_PATTERN, "Use an https:// link, or leave it empty."),
  });

  const acrossRows = z
    .custom<ProductEditorValues>(
      (value) => typeof value === "object" && value !== null,
    )
    .superRefine((values, ctx) => {
      const runtime = getRuntime();
      const issue: Issue = (path, message) =>
        ctx.addIssue({ code: "custom", path, message });

      if (values.category && !runtime.attributesReady) {
        issue(
          ["category"],
          "This category's options are still loading — try again in a moment.",
        );
        return;
      }
      if (runtime.categoryMoveBlocked) {
        issue(
          ["category"],
          "This category is a different product type. Put the category back, remove the variants and save — then move the product.",
        );
      }
      checkVariants(values, runtime.axisIds, issue);
      checkSpecifications(values, issue);
    });

  return [record, acrossRows];
}

// ─── The bridge ──────────────────────────────────────────────────────────────

export interface EditorSaveResult {
  ok: boolean;
  message?: string;
}

type SaveHandler = (values: ProductEditorValues) => Promise<EditorSaveResult>;

const INITIAL_RUNTIME: EditorRuntime = {
  axisIds: [],
  facetIds: [],
  attributesReady: true,
  categoryMoveBlocked: false,
};

/**
 * The two things `FormWrapper` must be handed at mount that only its children
 * can supply.
 *
 * `FormWrapper` takes `validation` and `finalSubmitFn` as props, from outside;
 * but what a valid variant is depends on the category chosen *inside* the
 * form, and the save has to rebase the form instance, which also only exists
 * inside. So the outside gets stable functions that forward to whatever the
 * inside last registered. One of these is made per editor mount.
 */
export function createEditorBridge() {
  let runtime = INITIAL_RUNTIME;
  let handler: SaveHandler | null = null;

  return {
    schemas: buildEditorSchemas(() => runtime),
    getRuntime: () => runtime,
    setRuntime: (next: EditorRuntime) => {
      runtime = next;
    },
    registerSave: (next: SaveHandler) => {
      handler = next;
    },
    save: (values: ProductEditorValues): Promise<EditorSaveResult> =>
      handler
        ? handler(values)
        : Promise.resolve({ ok: false, message: "The editor is not ready." }),
  };
}

export type EditorBridge = ReturnType<typeof createEditorBridge>;

// ─── Where an error lives ────────────────────────────────────────────────────

const FIELD_SECTIONS: Record<string, EditorSection> = {
  variants: "variants",
  groups: "specifications",
  facetValues: "filters",
  images: "media",
  related: "related",
};

/** The card a form-error path belongs to — `variants.2.sku` → `variants`. */
export function sectionOfPath(path: string): EditorSection {
  const root = path.split(".")[0] ?? "";
  return FIELD_SECTIONS[root] ?? "details";
}

/** Every card on the page — the save sections plus the three that share "details". */
export type EditorAnchor =
  EditorSection | "fill" | "status" | "organisation" | "listing" | "warranty";

const FIELD_ANCHORS: Record<string, EditorAnchor> = {
  brand: "organisation",
  category: "organisation",
  tags: "organisation",
  slug: "listing",
  release_year: "warranty",
  warranty_months: "warranty",
};

/** The card whose input a form-error path points at. */
export function anchorOfPath(path: string): EditorAnchor {
  const root = path.split(".")[0] ?? "";
  return FIELD_ANCHORS[root] ?? sectionOfPath(path);
}

/** The DOM id each card carries, so a blocker or a refused save can bring it into view. */
export function anchorId(anchor: EditorAnchor): string {
  return `product-editor-${anchor}`;
}

export function scrollToAnchor(anchor: EditorAnchor) {
  document.getElementById(anchorId(anchor))?.scrollIntoView({ block: "start" });
}

// ─── Publish readiness ───────────────────────────────────────────────────────

/**
 * What publishing still needs, read from **the form** rather than the saved
 * record — so the checklist ticks as the operator works, before any save.
 */
export function readinessOf(values: ProductEditorValues): {
  hasActiveVariant: boolean;
  hasImage: boolean;
} {
  return {
    hasActiveVariant: liveVariants(values.variants).some(
      (variant) => variant.is_active,
    ),
    hasImage: values.images.some((image) => !image.removed),
  };
}
