import type { GroupStatus } from "../../group-detail.types";

export interface GroupActionsPanelProps {
  groupId: string;
  groupStatus: GroupStatus;
  /** `user?.isSuperuser` from `useSessionUser()` — see `auth.types.ts`: the
   * staff portal never renders an administrator *control*, only this deep
   * link, and only when the flag is true. Absent, not disabled, otherwise. */
  isAdministrator: boolean;
  isMovingToUnderReview: boolean;
  isClosing: boolean;
  onLinkAnother: () => void;
  onEditGroup: () => void;
  onMoveToUnderReview: () => void;
  onCloseGroup: () => void;
}
