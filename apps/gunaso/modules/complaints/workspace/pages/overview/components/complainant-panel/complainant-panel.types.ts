import type { ComplainantIdentity } from "../../../../workspace.types";

export interface ComplainantPanelProps {
  identity: ComplainantIdentity;
  complaintId: string;
  /**
   * Present only for `isSuperuser` — see the module doc on why this is an
   * absence, not a `disabled` control.
   */
  isAdministrator: boolean;
}

export interface IdentityRevealNoteProps {
  identity: ComplainantIdentity;
  complaintId: string;
  isAdministrator: boolean;
}
