import type { VariantOption } from "@/components";

import type {
  CampaignAdmin,
  CampaignItem,
  CampaignItemServerErrors,
} from "../../campaigns.types";

export interface CampaignItemModalProps {
  campaign: CampaignAdmin;
  /** Given → edit that deal's price. Omitted → add a deal. */
  item?: CampaignItem;
  /** Variant ids already in the campaign — hidden from the picker. */
  excludeIds: string[];
  onClose: () => void;
  /** An overlap refusal — the page highlights the rows the sentences name. */
  onOverlap: (sentences: string[]) => void;
}

export interface CampaignItemFieldsProps {
  campaign: CampaignAdmin;
  item?: CampaignItem;
  excludeIds: string[];
  /** The variant just chosen in the picker (add only). */
  picked: VariantOption | null;
  onPick: (option: VariantOption | null) => void;
  serverErrors: CampaignItemServerErrors;
  onCancel: () => void;
}
