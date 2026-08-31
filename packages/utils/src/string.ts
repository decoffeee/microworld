/** String helpers shared across packages and apps. */

/**
 * Converts arbitrary text to a URL-safe, lowercase, hyphen-separated slug.
 * Diacritics are stripped rather than dropped, so "Crème Brûlée" → "creme-brulee".
 */
export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/gu, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Shortens `value` to at most `max` characters, appending `suffix` when cut.
 * The suffix counts toward `max`, so the result never exceeds it.
 */
export function truncate(value: string, max: number, suffix = "…"): string {
  if (value.length <= max) return value;
  if (max <= suffix.length) return value.slice(0, max);
  return value.slice(0, max - suffix.length).trimEnd() + suffix;
}

/** Uppercases the first character, leaving the rest untouched. */
export function capitalize(value: string): string {
  if (value.length === 0) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * Builds initials from a display name — "Ada Lovelace" → "AL".
 * Falls back to the first `count` characters when the name is a single word.
 */
export function initials(name: string, count = 2): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  if (words.length === 1) return (words[0] ?? "").slice(0, count).toUpperCase();
  return words
    .slice(0, count)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();
}
