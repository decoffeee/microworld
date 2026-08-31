import type { GroupEvent } from "../../group-detail.types";

export interface HistoryTableProps {
  /** Native order — oldest first, exactly as the API returns it. Never
   * sorted here; see `AppendOnlyTrail`'s own rule on this. */
  events: GroupEvent[];
}
