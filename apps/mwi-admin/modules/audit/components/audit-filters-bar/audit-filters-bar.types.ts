import type { AuditFilterState } from "../../audit.types";

export interface AuditFiltersBarProps {
  value: AuditFilterState;
  /**
   * Replaces the whole state — every control calls this with the full next
   * object, never a partial patch, so the parent (`audit.tsx`, which owns
   * `forceFilters`) never has to merge.
   */
  onChange: (next: AuditFilterState) => void;
}
