/**
 * Image URLs.
 *
 * Every image URL in every JSON response is a **relative, origin-less path** —
 * `/api/v1/inventory/images/<id>/file/`, `/api/v1/inventory/brands/<id>/logo/`,
 * `/api/v1/company/media/<field>/`. The consumer must prefix its API origin
 * (`inventory` §9). Three routes serve raw bytes rather than the envelope, with
 * `Cache-Control: public, max-age=86400`.
 *
 * **Product images take a width** (`inventory` §7 Media files): `?w=320|640|1024`
 * returns a WebP copy that wide, or the original when it is not wider. Grids ask
 * for 640, the gallery for 1024. Every other image — brand logos, category,
 * collection and company media — already carries `?v=<version>` and takes no
 * other parameter, so `width` is applied to product images only.
 */

import { API_BASE_URL } from "./api";

/**
 * The API origin, without the `/api/v1` path segment.
 *
 * The paths in the JSON already start with `/api/v1/…`, so joining them onto a
 * base URL that also ends in `/api/v1` produces `/api/v1/api/v1/…`. This strips
 * the version prefix once, here, rather than in every caller.
 */
const API_ORIGIN = API_BASE_URL.replace(/\/api\/v\d+\/?$/, "");

/** The three widths the product image stream accepts; any other is a 400. */
export type ProductImageWidth = 320 | 640 | 1024;

/** `/api/v1/inventory/images/<id>/file/` with no query string yet. */
const PRODUCT_IMAGE_PATH = /\/inventory\/images\/[^/?]+\/file\/?$/;

/**
 * Absolute URL for a relative media path, or `null` when there is no image.
 *
 * Null is the common case and is never an error: `primary_image` is optional on a
 * product card, and every field of the company profile's `media` object can be
 * null until staff upload one. Callers render a placeholder, not an error.
 */
export function mediaUrl(
  path: string | null | undefined,
  options: { width?: ProductImageWidth } = {},
): string | null {
  if (!path) return null;

  // Already absolute — a future backend change, or a fixture pointing at a CDN.
  if (/^https?:\/\//i.test(path)) return path;

  const relative = path.startsWith("/") ? path : `/${path}`;
  const sized =
    options.width && PRODUCT_IMAGE_PATH.test(relative)
      ? `${relative}?w=${options.width}`
      : relative;

  return `${API_ORIGIN}${sized}`;
}

/**
 * Alt text for a product image.
 *
 * `alt_text` is author-supplied and frequently empty. An empty string is the
 * correct alt for a decorative duplicate of information already in the heading
 * beside it — but for a gallery's primary image it is a real accessibility
 * failure, so the product name is the fallback rather than `""`.
 */
export function imageAlt(
  altText: string | null | undefined,
  fallback: string,
): string {
  const trimmed = altText?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : fallback;
}
