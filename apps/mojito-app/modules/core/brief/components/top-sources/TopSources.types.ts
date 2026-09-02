import type { BriefMeta, SourceRow } from "../../brief.types";

export interface TopSourcesProps {
  sources: SourceRow[];
  /** For the independent-originals line under the table. */
  meta: BriefMeta;
}
