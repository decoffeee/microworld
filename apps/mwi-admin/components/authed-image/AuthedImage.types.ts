import type { ProductImageWidth } from "@/lib/media";

export interface AuthedImageProps {
  /**
   * The media path **exactly as the API returned it** — root-relative, with
   * its `/api/v1` prefix and its `?v=` cache key, e.g.
   * `/api/v1/content/blog/<id>/cover/?v=3`. `toApiPath` does the rest.
   */
  src: string;
  /** Required. An image with no accessible name is furniture. */
  alt: string;
  /** Square edge length in pixels. Ignored on an axis `width`/`height` sets. */
  size?: number;
  /** Frame width — a number of pixels or any CSS width (`"100%"`). */
  width?: number | string;
  /** Frame height in pixels or any CSS height. */
  height?: number | string;
  /** `contain` (default) for products and logos; `cover` for banner previews. */
  fit?: "contain" | "cover";
  /** Ask a product image stream for a WebP copy this wide. */
  productWidth?: ProductImageWidth;
  /** A short label under the frame when the bytes cannot be fetched. */
  unavailableLabel?: string;
}
