import type { CampaignAdmin } from "../../campaigns.types";

export interface DeleteCampaignConfirmInput {
  campaign: Pick<CampaignAdmin, "name" | "item_count">;
  /** Resolve to close the dialog and move on; a rejection leaves it to the caller. */
  onConfirm: () => Promise<unknown>;
}
