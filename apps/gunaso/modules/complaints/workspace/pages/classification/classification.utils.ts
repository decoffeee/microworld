import type { VocabularyOption } from "./classification.types";

/**
 * `{ value, label }` for a `Select`, with the Nepali name alongside the
 * English one — **vocabulary entries only**. Complaint content (the title,
 * the narrative, a typed municipality) is never bilingual in this app; only
 * the curated vocabulary carries both `nameEn` and `nameNe` fields, so only
 * this function's callers show a second language.
 */
export function vocabularySelectData(
  options: VocabularyOption[],
): Array<{ value: string; label: string }> {
  return options.map((option) => ({
    value: option.id,
    label: `${option.nameEn} · ${option.nameNe}`,
  }));
}

/**
 * Narrows a vocabulary list to the children of one parent — subcategories
 * under a category, districts under a province. Returns an empty list until
 * a parent is chosen, so the dependent `Select` starts genuinely empty
 * rather than offering every subcategory across every category; the field
 * is disabled for that same window (DESIGN.md §1.5 — disabled beats hidden,
 * with the reason stated) rather than hidden.
 */
export function childrenOf(
  options: VocabularyOption[],
  parentId: string,
): VocabularyOption[] {
  if (!parentId) return [];
  return options.filter((option) => option.parentId === parentId);
}

/**
 * "Today," for a form staff fill in Kathmandu — never the browser's own
 * midnight.
 *
 * Nepal Standard Time is UTC+05:45, and does not observe daylight saving, so
 * `Intl`'s `Asia/Kathmandu` zone is a fixed, always-correct offset rather
 * than a rule that could drift. Computing "local midnight" from
 * `new Date()` would use whatever zone the operator's browser is set to —
 * usually right, but silently wrong for anyone working remotely or with a
 * misconfigured OS clock, and there is no way to notice either case from the
 * client.
 *
 * Only the Gregorian half is computed here. There is no client-side Bikram
 * Sambat conversion in this app (see `BsDate`'s own doc comment) — a
 * browser-side implementation of a calendar whose rules are a lookup table
 * would disagree with the server on the days that matter, so the BS date is
 * always what staff typed, never derived.
 */
export function getNepalTodayAd(): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kathmandu",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  // `en-CA` formats as `YYYY-MM-DD` directly — the one locale where the
  // default format is already the ISO shape this form stores.
  return formatter.format(new Date());
}
