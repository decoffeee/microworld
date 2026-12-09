/**
 * The campaigns module's public surface.
 *
 * `overview` (campaigns that are live / ending soon) and the command palette
 * (search by name or code) consume `listCampaigns` directly — it takes
 * `{ page, pageSize, filters: { state?, q? } }` and answers `{ rows, total }`,
 * so a count is `listCampaigns({ pageSize: 1, filters: { state: "live" } })`.
 * `campaignDisplayState` turns a row into the word shown (Paused is a `draft`
 * with `first_published_at`).
 */

export { ModuleCampaigns } from "./campaigns";
export { ModuleCampaignView } from "./pages/view";

export { listCampaigns, getCampaign } from "./campaigns.api";
export { useCampaign } from "./campaigns.hooks";
export { campaignKeys } from "./campaigns.keys";
export { campaignDisplayState } from "./campaigns.utils";
export { CAMPAIGN_STATE_TONES } from "./campaigns.constants";

export type {
  CampaignAdmin,
  CampaignDisplayState,
  CampaignItem,
  CampaignListFilters,
  CampaignState,
} from "./campaigns.types";
