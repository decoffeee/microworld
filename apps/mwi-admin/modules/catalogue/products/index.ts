/**
 * The products module's public surface.
 *
 * `listProducts`/`getProduct`, `useProduct`, `productKeys` and the
 * row/detail/variant types are exported for other modules to consume rather
 * than re-implement. Names unchanged across the 1.16.1 update.
 */

export { ModuleProducts } from "./products";
export { ModuleProductNew } from "./pages/new";
export { ModuleProductEdit } from "./pages/edit";

export { listProducts, getProduct } from "./products.api";
export { useProduct } from "./products.hooks";
export { productKeys } from "./products.keys";

export type {
  Image,
  ProductAdminDetail,
  ProductAdminOrdering,
  ProductAdminRow,
  ProductAttributeLink,
  ProductStatus,
  RelatedLink,
  RelatedProductRef,
  RelatedRelation,
  SpecificationRow,
  VariantAdmin,
  VariantCoordinate,
  Availability,
} from "./products.types";

export type { ProductListFilters } from "./products.api";
