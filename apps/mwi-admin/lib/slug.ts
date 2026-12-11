/**
 * Slugs — the one implementation, shared by every form that has one.
 *
 * `inventory` and `content` both take a client-supplied slug matching
 * `^[a-z0-9]+(-[a-z0-9]+)*$` (accepted in any case, stored lower-case).
 */

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const SLUG_HINT =
  "Lower-case letters, numbers and single hyphens — it becomes part of the address.";

/**
 * A suggested slug from a name.
 *
 * Devanagari is stripped rather than transliterated: a romanisation this
 * function invented would be wrong often enough to be worse than an empty
 * suggestion, and the operator knows the romanisation they want.
 */
export function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      // Drop combining marks, so "é" becomes "e" rather than disappearing.
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
  );
}
