export interface AuthedImageProps {
  /**
   * The media route, relative and origin-less, exactly as the API returned it —
   * e.g. `/api/v1/inventory/images/<id>/file/`.
   *
   * Passed to the configured Axios instance, so the app's base URL and auth
   * header are applied the same way they are for every other request.
   */
  src: string;
  /** Required. An image with no accessible name is furniture. */
  alt: string;
  /** Rendered edge length in pixels. The image is contained, never cropped. */
  size: number;
  /** A short label under the frame when the bytes cannot be fetched. */
  unavailableLabel?: string;
}
