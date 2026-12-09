/**
 * The product page's data: `GET /inventory/public/products/<slug>/` through the
 * catalogue layer, mapped into `PropProductData` by `toProductData`.
 */

export { fetchProductDetail, useProductDetail } from "@/modules/catalogue";
export { toProductData } from "./product.adapters";
