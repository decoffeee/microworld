/**
 * The taxonomy module's public surface.
 *
 * Phase 4 consumes a good deal of this: the product form needs brands, leaf
 * categories, product types, and a type's variant-axis attributes with their
 * values. Those are exported here rather than re-fetched there, so there is one
 * query key per list and one place the axis rule lives.
 */

export { ModuleTaxonomy } from "./taxonomy";

export {
  useAttributes,
  useAttributeValues,
  useBrands,
  useCategoryTree,
  useDepartments,
  useProductTypes,
} from "./taxonomy.hooks";

// The product editor's quick fill reads every type's attributes at once —
// `useQueries` over these, under the keys below.
export { listAttributes, listAttributeValues } from "./taxonomy.api";

export {
  attributeKeys,
  attributeValueKeys,
  brandKeys,
  categoryKeys,
  departmentKeys,
  productTypeKeys,
} from "./taxonomy.keys";

export {
  buildCategoryTree,
  depthUnder,
  flattenTree,
  isLeaf,
  MAX_CATEGORY_DEPTH,
} from "./taxonomy.utils";

export {
  AXIS_EXPLAINER,
  FILTERABLE_EXPLAINER,
  taxonomyErrorCode,
  taxonomyErrorDetails,
  taxonomyRefusalFor,
  VALUE_TYPE_LABELS,
} from "./taxonomy.constants";

export type { TaxonomyErrorCode } from "./taxonomy.constants";

export type {
  Attribute,
  AttributeFormValues,
  AttributeValue,
  AttributeValueFormValues,
  AttributeValueType,
  Brand,
  BrandFormValues,
  Category,
  CategoryFormValues,
  CategoryNode,
  Department,
  DepartmentFormValues,
  ProductType,
  ProductTypeFormValues,
} from "./taxonomy.types";
