/**
 * @peppermint/utils — framework-agnostic helpers.
 *
 * This package imports nothing from other internal packages (see the dependency
 * direction table in CLAUDE.md). Anything React-, Mantine-, or HTTP-specific
 * belongs in @peppermint/ui, @peppermint/admin, or @peppermint/api-client instead.
 */

export { isDefined, isRecord, isNonEmptyString, isEmpty } from "./guards.js";
export { slugify, truncate, capitalize, initials } from "./string.js";
export { pick, omit, compact, groupBy, uniqueBy } from "./object.js";
export { sleep, debounce, type Debounced } from "./async.js";
export { formatRelative, type FormatRelativeOptions } from "./date.js";
