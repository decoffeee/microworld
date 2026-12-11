/**
 * Media URLs, as the API hands them out, turned into something the app's
 * Axios instance can fetch.
 *
 * ## Why this exists
 *
 * Every `*_url` / `media` path the API returns is **root-relative and already
 * carries the `/api/v1` prefix** — `/api/v1/content/blog/<id>/cover/?v=…`
 * (`_conventions.md`, core 1.31). The app's client has `NEXT_PUBLIC_API_URL`
 * (which ends in `/api/v1`) as its `baseURL`, so passing the path through
 * unchanged requests `…/api/v1/api/v1/…` and 404s. That bug shipped in the
 * company profile and the brands tab; this function is the one fix.
 *
 * ## What it keeps
 *
 * The query string. `?v=` is the server's cache key — it changes when the file
 * does — so dropping it would serve a stale image for a day, and adding a second
 * one is noise. Product image streams also take `?w=320|640|1024` (WebP
 * copies); the caller asks for one with `width`, and it is only ever added to
 * those streams, because the other media routes refuse unknown parameters.
 */

const API_PREFIX = "/api/v1";

/** The widths the product image stream serves (`inventory` 1.16 → `?w=`). */
export type ProductImageWidth = 320 | 640 | 1024;

const PRODUCT_IMAGE_STREAM = /\/inventory\/images\/[^/]+\/file\/?/;

export function toApiPath(
  url: string,
  options: { width?: ProductImageWidth } = {},
): string {
  const path =
    url === API_PREFIX || url.startsWith(`${API_PREFIX}/`)
      ? url.slice(API_PREFIX.length)
      : url;

  if (!options.width || !PRODUCT_IMAGE_STREAM.test(path)) return path;

  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}w=${options.width}`;
}
