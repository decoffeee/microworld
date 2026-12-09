export interface MediaSlotProps {
  label: string;
  /** What the image is for and its shape, e.g. "Home card · about 16:10". */
  description?: string;
  /** The current image's URL exactly as the API returned it, or `null`. */
  url: string | null;
  /** Upload the chosen file — the caller owns the request (one file per PATCH). */
  onUpload: (file: File) => void;
  /** Remove the image (sends `null`). Omit where the API cannot clear it. */
  onRemove?: () => void;
  /** An upload or removal for this slot is in flight. */
  pending?: boolean;
  /** A server message for this field. */
  error?: string;
  disabled?: boolean;
  /** Preview frame. Default 160 × 100. */
  previewWidth?: number | string;
  previewHeight?: number | string;
  /** `cover` for storefront banners and cards, which crop; `contain` for logos. */
  fit?: "contain" | "cover";
  /**
   * The background the image is *for* — a logo meant for a dark header is
   * checked against a dark ground even in light mode.
   */
  ground?: "paper" | "ink";
  /** Server limit. Default 5 MB. */
  maxBytes?: number;
}
