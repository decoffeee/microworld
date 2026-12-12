/** The editorial state of a windowed, publishable record (hero slide, collection). */
export type LiveStateValue =
  "draft" | "scheduled" | "starting" | "live" | "not_shown" | "ended";

export interface LiveStateInput {
  is_published: boolean;
  /** Server-computed: published and inside the window. Never recomputed here. */
  is_live: boolean;
  shows_from?: string | null;
  shows_until?: string | null;
  /**
   * Whether the storefront actually shows it — a hero slide's `is_visible`, or a
   * collection's `visible_item_count > 0`. `undefined` when the resource has no
   * such notion.
   */
  visible?: boolean;
}

export interface LiveStateProps {
  record: LiveStateInput;
  /** Tooltip for "Not shown" — why the storefront hides a live record. */
  notShownReason?: string;
}
