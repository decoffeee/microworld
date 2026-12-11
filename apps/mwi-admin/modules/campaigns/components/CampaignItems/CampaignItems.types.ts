import type { CampaignAdmin } from "../../campaigns.types";

export interface CampaignItemsProps {
  campaign: CampaignAdmin;
  /**
   * SKUs named by the last overlap refusal — those rows are marked, because
   * the server's sentences are prose and the row is where the fix happens.
   */
  highlightSkus: string[];
  /** Raised when an add refuses on overlap, with the server's sentences. */
  onOverlap: (sentences: string[]) => void;
}
