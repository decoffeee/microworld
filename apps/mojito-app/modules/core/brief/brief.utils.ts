import { formatCompact, formatCount, formatScore } from "@/lib/format";

import type { StatFormat } from "./brief.types";

/**
 * The one piece of formatting that is the Brief's own.
 *
 * Everything else the board renders — counts, compact reach, signed points,
 * scores, clocks and editions — is app-level in `lib/format.ts`, and the bit
 * charts' geometry is in `lib/bit.ts`. What is left here is the stat strip's
 * rule for turning a number plus its declared format into text, which only
 * means anything against `StatFormat` and so belongs to this module.
 */

/** Renders a stat tile's value by its declared format. */
export function formatStat(value: number, format: StatFormat): string {
  switch (format) {
    case "compact":
      return formatCompact(value);
    case "count":
      return formatCount(value);
    case "percent":
      return `${formatCount(value)}%`;
    case "score":
      return formatScore(value);
    case "points":
      return formatCount(value);
  }
}
