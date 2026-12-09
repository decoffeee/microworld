/**
 * The shared catalogue layer.
 *
 * Not a screen — a module the four catalogue surfaces (`home`, `explore`,
 * `featured`, `product`) all read from, because all four hit **one** endpoint and
 * render **one** shape. Keeping it in one place is what lets a home rail and the
 * explore grid share a cache entry instead of spending the 120/min/IP budget twice
 * on the same question.
 */

export * from "./catalogue.types";

export {
  fetchNavigation,
  fetchBrands,
  fetchProducts,
  fetchProductDetail,
  fetchAutocomplete,
  fetchBestsellers,
  recordProductView,
  productQueryParams,
  AUTOCOMPLETE_MIN_CHARS,
  EMPTY_AUTOCOMPLETE,
} from "./catalogue.api";

export {
  useNavigation,
  useBrands,
  useProducts,
  useProductsWithFacets,
  useProductDetail,
  useAutocomplete,
  useBestsellers,
  useRecordProductView,
  useDepartmentBrands,
} from "./catalogue.hooks";

export { catalogueKeys, normaliseQuery } from "./catalogue.keys";

export {
  buildCategoryTree,
  buildNavigation,
  deriveVariantAxes,
  resolveVariant,
  pickDefaultVariant,
  selectionForVariant,
  galleryFor,
  groupSpecifications,
  type VariantAxis,
  type SpecGroup,
} from "./catalogue.utils";

export {
  toProductCardView,
  toProductCardViews,
  toCardProduct,
  toCardProducts,
  productHref,
  isPurchasable,
  AVAILABILITY_LABEL,
  type ProductCardView,
} from "./catalogue.adapters";
