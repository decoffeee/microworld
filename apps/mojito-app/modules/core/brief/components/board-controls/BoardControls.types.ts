import type { BriefMeta, BriefRange } from "../../brief.types";

export interface BoardControlsProps {
  meta: BriefMeta;
  range: BriefRange;
  /** Called for a served range only; inert ranges never fire it. */
  onRangeChange: (range: BriefRange) => void;
}
