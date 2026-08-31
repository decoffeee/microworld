export interface BookmarkButtonProps {
  /** Stable identity of the thing being bookmarked — usually a route or module name. */
  id: string;
  /** Human-readable name, passed back to `onToggle` so a consumer can build a list. */
  label: string;
  /**
   * Controlled state. Omit to let the button own its own on/off state — useful
   * before an app has somewhere to persist bookmarks.
   */
  bookmarked?: boolean;
  /** Initial state when uncontrolled. Defaults to `false`. */
  defaultBookmarked?: boolean;
  onToggle?: (next: { id: string; label: string; bookmarked: boolean }) => void;
  addTooltip?: string;
  removeTooltip?: string;
}
