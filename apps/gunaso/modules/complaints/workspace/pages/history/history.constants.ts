import type { HistoryFilter } from "./history.types";

/**
 * The filter chip row, in the wireframe's reading order.
 *
 * `"everything"` first and always present — it is the default view, not one
 * choice among equals.
 */
export const HISTORY_FILTERS: Array<{ value: HistoryFilter; label: string }> = [
  { value: "everything", label: "Everything" },
  { value: "registry", label: "Registry" },
  { value: "classification", label: "Classification" },
  { value: "duplicates", label: "Duplicates" },
  { value: "communications", label: "Communications" },
  { value: "attachments", label: "Attachments" },
  { value: "forwarding", label: "Forwarding" },
  { value: "notifications", label: "Notifications" },
];

/** The chip label shown as `TrailEntry.source` — same copy as the filter. */
export const SOURCE_LABEL: Record<string, string> = Object.fromEntries(
  HISTORY_FILTERS.filter((f) => f.value !== "everything").map((f) => [
    f.value,
    f.label,
  ]),
);
