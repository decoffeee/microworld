import type { CampaignAdmin } from "../../campaigns.types";

export interface CampaignHeaderProps {
  campaign: CampaignAdmin;
  /** A publish or unpublish is in flight. */
  isChangingPublish: boolean;
  onPublish: () => void;
  onUnpublish: () => void;
  onDelete: () => void;
}
