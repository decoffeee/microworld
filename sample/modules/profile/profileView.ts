import type { SectionReadMap, SectionSegment } from "@/lib/profiles";

/**
 * Any section record, as the generic list and form handle them.
 *
 * The thirteen section types are plain interfaces with no index signature —
 * deliberately, per CLAUDE.md: a domain entity must not grow one just to
 * satisfy a consumer. So generic field access goes through `fieldValue` and its
 * single contained cast, rather than thirteen bespoke components or thirteen
 * widened types.
 */
export type SectionRecord = SectionReadMap[SectionSegment];

/**
 * Read one field off a section record by name.
 *
 * The cast is the price of driving thirteen shapes from one table. It is safe
 * in the direction that matters — reading an absent key yields `undefined`,
 * which every caller already handles — and it lives here alone so no component
 * is tempted to widen a domain type instead.
 */
export function fieldValue(row: SectionRecord, name: string): unknown {
  return (row as unknown as Record<string, unknown>)[name];
}

/** The `id` every section record carries. */
export function recordId(row: SectionRecord): string {
  return String(fieldValue(row, "id") ?? "");
}

/**
 * Render a field for display. Handles the shapes the backend actually returns:
 * `""` for a blank enum, `null` for an absent date, a string for a Decimal, and
 * booleans for the switch fields.
 */
export function displayValue(
  value: unknown,
  labels?: Record<string, string>,
): string {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  const text = String(value);
  return labels?.[text] ?? text;
}
