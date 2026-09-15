/**
 * The products module's public surface.
 *
 * `orders` (Wave 6, `docs/requirements/mwi-admin.md` §"Build sequence")
 * consumes this directly: its variant picker searches
 * `GET /products/?q=` then reads `GET /products/<id>/` for the variant list,
 * so `listProducts`/`getProduct` and the row/detail/variant types are
 * exported rather than re-implemented there.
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
