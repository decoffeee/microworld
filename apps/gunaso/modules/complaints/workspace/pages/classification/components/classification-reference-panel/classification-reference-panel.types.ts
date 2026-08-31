import type { ClassificationRevisionEntry } from "../../classification.types";

export interface ClassificationReferencePanelProps {
  complaintId: string;
  /** The complainant's account, frozen at registration — truncated here on purpose. */
  narrative: string;
  /** Newest first. Empty on a first assignment. */
  revisions: ClassificationRevisionEntry[];
}
