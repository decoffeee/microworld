/**
 * Runtime type guards.
 *
 * These exist so call sites can narrow without `as` casts — see CLAUDE.md
 * "TypeScript": no `any`, no unexplained suppressions.
 */

/** Narrows out `null` and `undefined`. Useful as an `Array.prototype.filter` predicate. */
export function isDefined<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

/** True for a non-array, non-null object. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** True for a string with at least one non-whitespace character. */
export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * True when the value carries no meaningful content — `null`, `undefined`,
 * a blank string, an empty array, or an object with no own keys.
 *
 * Numbers and booleans are never empty: `0` and `false` are values.
 */
export function isEmpty(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  if (isRecord(value)) return Object.keys(value).length === 0;
  return false;
}
