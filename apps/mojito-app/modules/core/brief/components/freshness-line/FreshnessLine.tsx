"use client";

import { COVERAGE_HREF, METHOD_HREF } from "../../brief.constants";
import { formatClock, formatCount } from "../../brief.utils";
import { MaybeLink } from "../maybe-link";

import board from "../../brief.module.css";
import type { FreshnessLineProps } from "./FreshnessLine.types";

/**
 * Always present, always small, never a badge: when the data was collected,
 * when the board was compiled, how much of it there is, and what is missing.
 *
 * It is the page's data-freshness disclosure (DESIGN.md Layer 4), and it is
 * the one place a missing source is reported — so it stays on screen in the
 * empty state too, where "3 sources missing" may be the whole explanation.
 */
export function FreshnessLine({ meta }: FreshnessLineProps) {
  return (
    <footer className={board.footer}>
      <span className={board.eyebrow}>
        Collected to {formatClock(meta.collectedTo)} · compiled{" "}
        {formatClock(meta.compiledAt)} · {formatCount(meta.items)} items ·{" "}
        {formatCount(meta.independentItems)} independent ·{" "}
        {formatCount(meta.sourcesMissing)} sources missing ·{" "}
        <MaybeLink href={COVERAGE_HREF} quiet>
          Coverage
        </MaybeLink>
      </span>
      <span className={board.eyebrow}>
        Sentiment is net share · press and social weighted equally ·{" "}
        <MaybeLink href={METHOD_HREF} quiet>
          Method
        </MaybeLink>
      </span>
    </footer>
  );
}
