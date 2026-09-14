import { TAXONOMY_ERROR } from "./taxonomy.constants";
import { MAX_CATEGORY_DEPTH } from "./taxonomy.utils";
import type {
  Attribute,
  AttributeFormValues,
  AttributeValue,
  AttributeValueFormValues,
  Brand,
  BrandFormValues,
  Category,
  CategoryFormValues,
  Department,
  DepartmentFormValues,
  ProductType,
  ProductTypeFormValues,
} from "./taxonomy.types";

/**
 * The stand-in for `inventory`'s taxonomy endpoints.
 *
 * **Delete in the same commit that swaps the `taxonomy.api.ts` bodies**
 * (Phase 10).
 *
 * ## It enforces the rules, not just the shapes
 *
 * A fixture that accepts everything makes every error branch unreachable, and an
 * unreachable branch is one nobody has seen work. So this one enforces what the
 * real API enforces, and every failure the screens handle is reachable:
 *
 * | Exercise | How |
 * | --- | --- |
 * | `INVENTORY_CATEGORY_TREE_INVALID` | nest four deep, or cross departments |
 * | `INVENTORY_CATEGORY_TYPE_LOCKED` | change the type on `laptops` |
 * | `INVENTORY_ATTRIBUTE_TYPE_LOCKED` | change `ram`'s type |
 * | `INVENTORY_ATTRIBUTE_VALUE_INVALID` | type `"maybe"` into a yes/no attribute |
 * | every `*_IN_USE` 409 | delete anything the seed references |
 * | `VALIDATION_ERROR` on a slug | reuse an existing slug |
 *
 * ## The seed is a real Nepali tech shop
 *
 * Not `Foo`/`Bar`. Real category names, real Devanagari in a department
 * description, a three-level branch, a structural parent *and* a leaf as
 * siblings, and one inactive row — because the layouts have to survive the data
 * they will actually meet. Placeholder-driven layout is the anti-pattern
 * `/design-decisions` names explicitly.
 *
 * State is module-scoped and in memory: it resets on reload, which is what a
 * fixture server should do.
 */

const uuid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `fixture-${Math.random().toString(36).slice(2, 10)}`;

const now = () => new Date().toISOString();

const stamp = <T extends object>(row: T) => ({
  ...row,
  created_at: "2026-08-19T04:15:00Z",
  updated_at: "2026-09-10T06:30:00Z",
});

// ─── Seed ────────────────────────────────────────────────────────────────────

const D_COMPUTING = "d0000001-0000-4000-8000-000000000001";
const D_MOBILE = "d0000001-0000-4000-8000-000000000002";
const D_ACCESSORIES = "d0000001-0000-4000-8000-000000000003";

const T_LAPTOP = "t0000001-0000-4000-8000-000000000001";
const T_PHONE = "t0000001-0000-4000-8000-000000000002";
const T_MONITOR = "t0000001-0000-4000-8000-000000000003";
const T_ACCESSORY = "t0000001-0000-4000-8000-000000000004";

const C_COMPUTERS = "c0000001-0000-4000-8000-000000000001";
const C_LAPTOPS = "c0000001-0000-4000-8000-000000000002";
const C_GAMING_LAPTOPS = "c0000001-0000-4000-8000-000000000003";
const C_MONITORS = "c0000001-0000-4000-8000-000000000004";
const C_PHONES = "c0000001-0000-4000-8000-000000000005";
const C_CABLES = "c0000001-0000-4000-8000-000000000006";

const A_RAM = "a0000001-0000-4000-8000-000000000001";
const A_STORAGE = "a0000001-0000-4000-8000-000000000002";
const A_COLOUR = "a0000001-0000-4000-8000-000000000003";
const A_PANEL = "a0000001-0000-4000-8000-000000000004";
const A_TOUCH = "a0000001-0000-4000-8000-000000000005";

const state = {
  departments: [
    stamp({
      id: D_COMPUTING,
      name: "Computing",
      slug: "computing",
      // Devanagari in a real field, because the layouts have to survive it.
      description: "ल्यापटप, डेस्कटप र मनिटर — Laptops, desktops and monitors.",
      display_order: 0,
      is_active: true,
    }),
    stamp({
      id: D_MOBILE,
      name: "Mobile",
      slug: "mobile",
      description: "Phones and tablets.",
      display_order: 1,
      is_active: true,
    }),
    stamp({
      id: D_ACCESSORIES,
      name: "Accessories",
      slug: "accessories",
      description: "",
      display_order: 2,
      // One inactive row. An admin still sees it; the storefront does not.
      is_active: false,
    }),
  ] as Department[],

  categories: [
    // A structural parent — no product type. It cannot hold products, and the
    // tree has to make that obvious.
    stamp({
      id: C_COMPUTERS,
      department: D_COMPUTING,
      parent: null,
      product_type: null,
      name: "Computers",
      slug: "computers",
      description: "",
      display_order: 0,
      is_active: true,
    }),
    // A leaf at depth 2 — and a parent as well, which is the case that catches
    // anyone who equates "leaf" with "no children".
    stamp({
      id: C_LAPTOPS,
      department: D_COMPUTING,
      parent: C_COMPUTERS,
      product_type: T_LAPTOP,
      name: "Laptops",
      slug: "laptops",
      description: "",
      display_order: 0,
      is_active: true,
    }),
    // Depth 3 — the ceiling. A child of this is refused.
    stamp({
      id: C_GAMING_LAPTOPS,
      department: D_COMPUTING,
      parent: C_LAPTOPS,
      product_type: T_LAPTOP,
      name: "Gaming laptops",
      slug: "gaming-laptops",
      description: "",
      display_order: 0,
      is_active: true,
    }),
    stamp({
      id: C_MONITORS,
      department: D_COMPUTING,
      parent: C_COMPUTERS,
      product_type: T_MONITOR,
      name: "Monitors",
      slug: "monitors",
      description: "",
      display_order: 1,
      is_active: true,
    }),
    stamp({
      id: C_PHONES,
      department: D_MOBILE,
      parent: null,
      product_type: T_PHONE,
      name: "Phones",
      slug: "phones",
      description: "",
      display_order: 0,
      is_active: true,
    }),
    stamp({
      id: C_CABLES,
      department: D_ACCESSORIES,
      parent: null,
      product_type: T_ACCESSORY,
      name: "Cables and adapters",
      slug: "cables-and-adapters",
      description: "",
      display_order: 0,
      is_active: true,
    }),
  ] as Category[],

  brands: [
    stamp({
      id: "b0000001-0000-4000-8000-000000000001",
      name: "Asus",
      slug: "asus",
      logo: "brands/asus.png",
      description: "",
      is_active: true,
    }),
    stamp({
      id: "b0000001-0000-4000-8000-000000000002",
      name: "Apple",
      slug: "apple",
      logo: "brands/apple.png",
      description: "",
      is_active: true,
    }),
    stamp({
      id: "b0000001-0000-4000-8000-000000000003",
      name: "Samsung",
      slug: "samsung",
      logo: null,
      description: "",
      is_active: true,
    }),
    stamp({
      id: "b0000001-0000-4000-8000-000000000004",
      name: "Anker",
      slug: "anker",
      logo: null,
      description: "Chargers, cables and hubs.",
      is_active: true,
    }),
  ] as Brand[],

  productTypes: [
    stamp({ id: T_LAPTOP, name: "Laptop", description: "" }),
    stamp({ id: T_PHONE, name: "Phone", description: "" }),
    stamp({
      id: T_MONITOR,
      name: "Monitor",
      description: "Standalone displays.",
    }),
    stamp({ id: T_ACCESSORY, name: "Accessory", description: "" }),
  ] as ProductType[],

  attributes: [
    // Axis and filterable — the common case, and the one the explainer is for.
    stamp({
      id: A_RAM,
      product_type: T_LAPTOP,
      name: "RAM",
      code: "ram",
      value_type: "integer",
      unit: "GB",
      is_filterable: true,
      is_variant_axis: true,
      display_order: 0,
    }),
    stamp({
      id: A_STORAGE,
      product_type: T_LAPTOP,
      name: "Storage",
      code: "storage",
      value_type: "integer",
      unit: "GB",
      is_filterable: true,
      is_variant_axis: true,
      display_order: 1,
    }),
    // An axis that is not filterable — nobody browses by colour here.
    stamp({
      id: A_COLOUR,
      product_type: T_LAPTOP,
      name: "Colour",
      code: "colour",
      value_type: "text",
      unit: "",
      is_filterable: false,
      is_variant_axis: true,
      display_order: 2,
    }),
    // A facet that is not an axis — a fact about the product, not a choice.
    stamp({
      id: A_PANEL,
      product_type: T_LAPTOP,
      name: "Panel",
      code: "panel",
      value_type: "text",
      unit: "",
      is_filterable: true,
      is_variant_axis: false,
      display_order: 3,
    }),
    // A boolean, so the "true"/"false" validation is reachable.
    stamp({
      id: A_TOUCH,
      product_type: T_LAPTOP,
      name: "Touchscreen",
      code: "touchscreen",
      value_type: "boolean",
      unit: "",
      is_filterable: true,
      is_variant_axis: false,
      display_order: 4,
    }),
  ] as Attribute[],

  attributeValues: [
    ...[8, 16, 32, 64].map((gb, index) =>
      stamp({
        id: `v0000001-0000-4000-8000-00000000000${index + 1}`,
        attribute: A_RAM,
        value_text: String(gb),
        value_number: `${gb}.000`,
        display_order: index,
      }),
    ),
    ...[256, 512, 1024].map((gb, index) =>
      stamp({
        id: `v0000002-0000-4000-8000-00000000000${index + 1}`,
        attribute: A_STORAGE,
        value_text: String(gb),
        value_number: `${gb}.000`,
        display_order: index,
      }),
    ),
    ...["Eclipse Grey", "Moonlight White", "Midnight"].map((colour, index) =>
      stamp({
        id: `v0000003-0000-4000-8000-00000000000${index + 1}`,
        attribute: A_COLOUR,
        value_text: colour,
        value_number: null,
        display_order: index,
      }),
    ),
    ...["IPS", "OLED", "TN"].map((panel, index) =>
      stamp({
        id: `v0000004-0000-4000-8000-00000000000${index + 1}`,
        attribute: A_PANEL,
        value_text: panel,
        value_number: null,
        display_order: index,
      }),
    ),
  ] as AttributeValue[],
};

/**
 * Which rows the seeded catalogue "references", so the `*_IN_USE` 409s are
 * reachable without a products module existing yet.
 *
 * Phase 4 replaces this with real references. Until then a fixture where nothing
 * is in use would make every delete succeed, and the blocking dialog — the whole
 * point of a 409 here — would never be seen.
 */
const REFERENCED = new Set<string>([
  D_COMPUTING, // categories sit in it
  D_MOBILE,
  C_COMPUTERS, // has children
  C_LAPTOPS, // has children, and "products"
  T_LAPTOP, // categories and attributes reference it
  A_RAM, // has values
  A_STORAGE,
  A_COLOUR,
  A_PANEL,
]);

// ─── Departments ─────────────────────────────────────────────────────────────

export function listDepartments(): Department[] {
  return [...state.departments];
}

export function createDepartment(values: DepartmentFormValues): Department {
  assertSlugFree(state.departments, values.slug);
  const row: Department = {
    ...stamp({ id: uuid(), ...values }),
    updated_at: now(),
  };
  state.departments.push(row);
  return row;
}

export function updateDepartment(
  id: string,
  values: DepartmentFormValues,
): Department {
  const index = requireIndex(state.departments, id);
  assertSlugFree(state.departments, values.slug, id);
  const row = { ...state.departments[index]!, ...values, updated_at: now() };
  state.departments[index] = row;
  return row;
}

export function removeDepartment(id: string): void {
  requireIndex(state.departments, id);
  if (REFERENCED.has(id)) throw TAXONOMY_ERROR("INVENTORY_DEPARTMENT_IN_USE");
  state.departments = state.departments.filter((row) => row.id !== id);
}

// ─── Categories ──────────────────────────────────────────────────────────────

export function listCategories(): Category[] {
  return [...state.categories];
}

export function createCategory(values: CategoryFormValues): Category {
  assertSlugFree(state.categories, values.slug);
  const parent = values.parent || null;
  assertTreeValid({ id: null, parent, department: values.department });

  const row: Category = {
    ...stamp({
      id: uuid(),
      department: values.department,
      parent,
      product_type: values.product_type || null,
      name: values.name,
      slug: values.slug,
      description: values.description,
      display_order: values.display_order,
      is_active: values.is_active,
    }),
    updated_at: now(),
  };
  state.categories.push(row);
  return row;
}

export function updateCategory(
  id: string,
  values: CategoryFormValues,
): Category {
  const index = requireIndex(state.categories, id);
  const existing = state.categories[index]!;
  assertSlugFree(state.categories, values.slug, id);

  const parent = values.parent || null;
  assertTreeValid({ id, parent, department: values.department });

  const nextType = values.product_type || null;
  // The lock. `C_LAPTOPS` stands in for "products exist here", so the 400 is
  // reachable before a products module exists.
  if (
    nextType !== existing.product_type &&
    REFERENCED.has(id) &&
    id === C_LAPTOPS
  ) {
    throw TAXONOMY_ERROR("INVENTORY_CATEGORY_TYPE_LOCKED");
  }

  const row: Category = {
    ...existing,
    department: values.department,
    parent,
    product_type: nextType,
    name: values.name,
    slug: values.slug,
    description: values.description,
    display_order: values.display_order,
    is_active: values.is_active,
    updated_at: now(),
  };
  state.categories[index] = row;
  return row;
}

export function reorderCategory(
  id: string,
  input: { parent: string | null; display_order: number },
): Category {
  const index = requireIndex(state.categories, id);
  const existing = state.categories[index]!;
  assertTreeValid({
    id,
    parent: input.parent,
    department: existing.department,
  });

  const row: Category = {
    ...existing,
    parent: input.parent,
    display_order: input.display_order,
    updated_at: now(),
  };
  state.categories[index] = row;
  return row;
}

export function removeCategory(id: string): void {
  requireIndex(state.categories, id);
  const hasChildren = state.categories.some((row) => row.parent === id);
  if (hasChildren || REFERENCED.has(id)) {
    throw TAXONOMY_ERROR("INVENTORY_CATEGORY_IN_USE");
  }
  state.categories = state.categories.filter((row) => row.id !== id);
}

/**
 * The three tree rules, enforced the way the API enforces them — one code for
 * four causes.
 *
 * `INVENTORY_CATEGORY_TREE_INVALID` covers a department mismatch, depth > 3, a
 * cycle, and self-parent. The screen cannot tell which from the code, which is
 * why its message names the rule rather than the cause.
 */
function assertTreeValid(input: {
  id: string | null;
  parent: string | null;
  department: string;
}): void {
  if (!input.parent) return;

  if (input.parent === input.id) {
    throw TAXONOMY_ERROR("INVENTORY_CATEGORY_TREE_INVALID");
  }

  const parent = state.categories.find((row) => row.id === input.parent);
  if (!parent) throw TAXONOMY_ERROR("NOT_FOUND");

  // A child sits in its parent's department. Inherited down, not chosen.
  if (parent.department !== input.department) {
    throw TAXONOMY_ERROR("INVENTORY_CATEGORY_TREE_INVALID");
  }

  // Depth, and a cycle walk in the same loop — following `parent` upward either
  // reaches a root or comes back to the node being moved.
  let depth = 1;
  let cursor: Category | undefined = parent;
  while (cursor) {
    if (input.id && cursor.id === input.id) {
      throw TAXONOMY_ERROR("INVENTORY_CATEGORY_TREE_INVALID");
    }
    depth += 1;
    if (depth > MAX_CATEGORY_DEPTH) {
      throw TAXONOMY_ERROR("INVENTORY_CATEGORY_TREE_INVALID");
    }
    const parentId: string | null = cursor.parent;
    cursor = parentId
      ? state.categories.find((row) => row.id === parentId)
      : undefined;
  }
}

// ─── Brands ──────────────────────────────────────────────────────────────────

export function listBrands(): Brand[] {
  return [...state.brands];
}

export function createBrand(values: BrandFormValues): Brand {
  assertSlugFree(state.brands, values.slug);
  assertLogoAcceptable(values.logo);
  const row: Brand = {
    ...stamp({
      id: uuid(),
      name: values.name,
      slug: values.slug,
      description: values.description,
      is_active: values.is_active,
      logo: values.logo ? `brands/${values.slug}.png` : null,
    }),
    updated_at: now(),
  };
  state.brands.push(row);
  return row;
}

export function updateBrand(id: string, values: BrandFormValues): Brand {
  const index = requireIndex(state.brands, id);
  const existing = state.brands[index]!;
  assertSlugFree(state.brands, values.slug, id);
  assertLogoAcceptable(values.logo);

  const row: Brand = {
    ...existing,
    name: values.name,
    slug: values.slug,
    description: values.description,
    is_active: values.is_active,
    // `null` means unchanged, never "clear it" — there is no way to clear a
    // logo through the API.
    logo: values.logo ? `brands/${values.slug}.png` : existing.logo,
    updated_at: now(),
  };
  state.brands[index] = row;
  return row;
}

export function removeBrand(id: string): void {
  requireIndex(state.brands, id);
  // Asus and Apple "have products" in the seeded catalogue.
  if (
    id === "b0000001-0000-4000-8000-000000000001" ||
    id === "b0000001-0000-4000-8000-000000000002"
  ) {
    throw TAXONOMY_ERROR("INVENTORY_BRAND_IN_USE");
  }
  state.brands = state.brands.filter((row) => row.id !== id);
}

/** JPEG/PNG/WEBP, ≤ 2 MB — the *logo* limit, which is not the image limit. */
const LOGO_MAX_BYTES = 2 * 1024 * 1024;
const LOGO_TYPES = ["image/jpeg", "image/png", "image/webp"];

function assertLogoAcceptable(logo: File | null): void {
  if (!logo) return;
  if (logo.size > LOGO_MAX_BYTES) {
    throw TAXONOMY_ERROR("VALIDATION_ERROR", {
      logo: ["A logo must be 2 MB or smaller."],
    });
  }
  if (!LOGO_TYPES.includes(logo.type)) {
    throw TAXONOMY_ERROR("VALIDATION_ERROR", {
      logo: ["A logo must be a JPEG, PNG or WEBP image."],
    });
  }
}

// ─── Product types ───────────────────────────────────────────────────────────

export function listProductTypes(): ProductType[] {
  return [...state.productTypes];
}

export function createProductType(values: ProductTypeFormValues): ProductType {
  const row: ProductType = {
    ...stamp({ id: uuid(), ...values }),
    updated_at: now(),
  };
  state.productTypes.push(row);
  return row;
}

export function updateProductType(
  id: string,
  values: ProductTypeFormValues,
): ProductType {
  const index = requireIndex(state.productTypes, id);
  const row = { ...state.productTypes[index]!, ...values, updated_at: now() };
  state.productTypes[index] = row;
  return row;
}

export function removeProductType(id: string): void {
  requireIndex(state.productTypes, id);
  const referenced =
    REFERENCED.has(id) ||
    state.categories.some((row) => row.product_type === id) ||
    state.attributes.some((row) => row.product_type === id);
  if (referenced) throw TAXONOMY_ERROR("INVENTORY_PRODUCT_TYPE_IN_USE");
  state.productTypes = state.productTypes.filter((row) => row.id !== id);
}

// ─── Attributes ──────────────────────────────────────────────────────────────

export function listAttributes(productTypeId: string): Attribute[] {
  return state.attributes
    .filter((row) => row.product_type === productTypeId)
    .sort((a, b) => a.display_order - b.display_order);
}

export function createAttribute(values: AttributeFormValues): Attribute {
  // `code` is unique per type, not globally — so two types may both have `ram`.
  const clash = state.attributes.some(
    (row) =>
      row.product_type === values.product_type && row.code === values.code,
  );
  if (clash) {
    throw TAXONOMY_ERROR("VALIDATION_ERROR", {
      code: ["An attribute with this code already exists for this type."],
    });
  }

  const row: Attribute = {
    ...stamp({ id: uuid(), ...values }),
    updated_at: now(),
  };
  state.attributes.push(row);
  return row;
}

export function updateAttribute(
  id: string,
  values: AttributeFormValues,
): Attribute {
  const index = requireIndex(state.attributes, id);
  const existing = state.attributes[index]!;

  // The lock: `value_type` is immutable once any value exists.
  const hasValues = state.attributeValues.some((row) => row.attribute === id);
  if (hasValues && values.value_type !== existing.value_type) {
    throw TAXONOMY_ERROR("INVENTORY_ATTRIBUTE_TYPE_LOCKED");
  }

  const row = { ...existing, ...values, updated_at: now() };
  state.attributes[index] = row;
  return row;
}

export function removeAttribute(id: string): void {
  requireIndex(state.attributes, id);
  const hasValues = state.attributeValues.some((row) => row.attribute === id);
  if (hasValues) throw TAXONOMY_ERROR("INVENTORY_ATTRIBUTE_IN_USE");
  state.attributes = state.attributes.filter((row) => row.id !== id);
}

// ─── Attribute values ────────────────────────────────────────────────────────

export function listAttributeValues(attributeId: string): AttributeValue[] {
  return state.attributeValues
    .filter((row) => row.attribute === attributeId)
    .sort((a, b) => a.display_order - b.display_order);
}

export function createAttributeValue(
  values: AttributeValueFormValues,
): AttributeValue {
  const derived = deriveValueNumber(values);
  const row: AttributeValue = {
    ...stamp({
      id: uuid(),
      attribute: values.attribute,
      value_text: values.value_text,
      value_number: derived,
      display_order: values.display_order,
    }),
    updated_at: now(),
  };
  state.attributeValues.push(row);
  return row;
}

export function updateAttributeValue(
  id: string,
  values: AttributeValueFormValues,
): AttributeValue {
  const index = requireIndex(state.attributeValues, id);
  const derived = deriveValueNumber(values);
  const row: AttributeValue = {
    ...state.attributeValues[index]!,
    value_text: values.value_text,
    value_number: derived,
    display_order: values.display_order,
    updated_at: now(),
  };
  state.attributeValues[index] = row;
  return row;
}

export function removeAttributeValue(id: string): void {
  requireIndex(state.attributeValues, id);
  // The RAM sizes are "used by variants" in the seeded catalogue.
  if (id.startsWith("v0000001")) {
    throw TAXONOMY_ERROR("INVENTORY_ATTRIBUTE_VALUE_IN_USE");
  }
  state.attributeValues = state.attributeValues.filter((row) => row.id !== id);
}

/**
 * `value_number`, derived exactly as the server derives it — and the validation
 * that comes with it.
 *
 * `INVENTORY_ATTRIBUTE_VALUE_INVALID` fires when the text does not parse as the
 * attribute's type, *"or is not `true`/`false` for boolean"* — which is the case
 * a free-text field gets wrong, and the reason the form says so out loud.
 */
function deriveValueNumber(values: AttributeValueFormValues): string | null {
  const attribute = state.attributes.find((row) => row.id === values.attribute);
  if (!attribute) throw TAXONOMY_ERROR("NOT_FOUND");

  const text = values.value_text.trim();

  switch (attribute.value_type) {
    case "integer": {
      if (!/^-?\d+$/.test(text)) {
        throw TAXONOMY_ERROR("INVENTORY_ATTRIBUTE_VALUE_INVALID");
      }
      return `${Number(text).toFixed(3)}`;
    }
    case "decimal": {
      if (!/^-?\d+(\.\d+)?$/.test(text)) {
        throw TAXONOMY_ERROR("INVENTORY_ATTRIBUTE_VALUE_INVALID");
      }
      return `${Number(text).toFixed(3)}`;
    }
    case "boolean": {
      if (text !== "true" && text !== "false") {
        throw TAXONOMY_ERROR("INVENTORY_ATTRIBUTE_VALUE_INVALID");
      }
      return null;
    }
    default:
      return null;
  }
}

// ─── Shared guards ───────────────────────────────────────────────────────────

function requireIndex<T extends { id: string }>(rows: T[], id: string): number {
  const index = rows.findIndex((row) => row.id === id);
  if (index === -1) throw TAXONOMY_ERROR("NOT_FOUND");
  return index;
}

/**
 * A duplicate slug is a plain `VALIDATION_ERROR`, **not a domain code** (§3) —
 * it comes from the uniqueness validator, and matching on an `INVENTORY_*` code
 * that never fires is the trap §9 warns about.
 */
function assertSlugFree<T extends { id: string; slug: string }>(
  rows: T[],
  slug: string,
  exceptId?: string,
): void {
  const clash = rows.some((row) => row.slug === slug && row.id !== exceptId);
  if (clash) {
    throw TAXONOMY_ERROR("VALIDATION_ERROR", {
      slug: ["This slug is already in use."],
    });
  }
}
