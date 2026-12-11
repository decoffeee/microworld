import type { CampaignAdmin } from "../../campaigns.types";

export interface CampaignDetailsFormProps {
  campaign: CampaignAdmin;
  /**
   * An overlap refusal on a window move — the page highlights the deal rows
   * the sentences name; the dialog itself is raised here.
   */
  onOverlap?: (sentences: string[]) => void;
}
