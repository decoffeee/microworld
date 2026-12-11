import type { StatusToneMap } from "@peppermint/admin";

import type { ApiErrorDetails } from "@/lib/types";

import type { CampaignDisplayState, CampaignState } from "./campaigns.types";

/**
 * The campaigns module's words, tones and error codes.
 */

export const CAMPAIGNS_HEADING = "Campaigns";
export const CAMPAIGNS_LEAD =
  "Time-boxed deals: a deal price per variant, shown on the storefront with a countdown and an offer code.";

/** Server limits, from the contract. */
export const CAMPAIGN_ITEMS_PAGE_SIZE = 100;
export const CAMPAIGN_SEARCH_MAX = 100;
export const CAMPAIGN_MAX_DAYS = 90;
export const CAMPAIGN_CODE_PATTERN = /^[A-Z0-9]+(-[A-Z0-9]+)*$/;

/** Every `?state=` value the server accepts — anything else is a 400. */
export const CAMPAIGN_STATES: readonly CampaignState[] = [
  "draft",
  "scheduled",
  "live",
  "ended",
];

// ─── State tones — ink = needs your attention, gray = settled ───────────────

export const CAMPAIGN_STATE_TONES: StatusToneMap<CampaignDisplayState> = {
  draft: {
    label: "Draft",
    color: "ink",
    description: "Never published. Shoppers pay the regular price.",
  },
  paused: {
    label: "Paused",
    color: "ink",
    description:
      "Published once, now unpublished. Shoppers pay the regular price.",
  },
  scheduled: {
    label: "Scheduled",
    color: "gray",
    description: "Published, waiting for its start time.",
  },
  live: {
    label: "Live",
    color: "gray",
    description: "Shoppers are paying the deal prices right now.",
  },
  ended: {
    label: "Ended",
    color: "gray",
    description: "Past its end time. Shoppers pay the regular price.",
  },
};

// ─── Copy ────────────────────────────────────────────────────────────────

export const CODE_HELPER = "Shoppers see this as the offer code.";
export const WINDOW_DESCRIPTION =
  "Nepal time. Ends exclusive — to end at Sunday midnight, choose Monday 00:00. At most 90 days.";

export const CODE_LOCKED_NOTE =
  "The code is locked: this campaign has been published once.";
export const DATES_LOCKED_NOTE =
  "This campaign has ended, so its dates are fixed. To run a deal again, create a new campaign.";

export const PUBLISH_CONSEQUENCE =
  "Publishing locks the code and the campaign can never be deleted. Deals go live at the start time.";
export const UNPUBLISH_CONSEQUENCE =
  "Every variant goes back to its regular price immediately.";
export const STOREFRONT_DELAY_NOTE =
  "The storefront can take up to a minute to show a change. Carts and checkout charge the live price at once.";

export const DELETE_CAMPAIGN_CONSEQUENCE =
  "There is no restore. The campaign and all of its deals are removed.";

export const NON_DEFAULT_VARIANT_NOTICE =
  "Product cards show the default variant's price, so this deal will only show on the product page.";
export const DEAD_DEAL_NOTE =
  "Not applying: the regular price is now at or below the deal.";
export const LIVE_WRITE_NOTE =
  "This campaign is live — saving changes the price shoppers pay right away.";

export const ITEMS_EMPTY =
  "No deals yet. Add the variants that should be cheaper while this campaign runs.";

// ─── Reading an error ────────────────────────────────────────────────────

export type CampaignsErrorCode =
  | "VALIDATION_ERROR"
  | "PROMOTIONS_CAMPAIGN_WINDOW_INVALID"
  | "PROMOTIONS_CAMPAIGN_CODE_TAKEN"
  | "PROMOTIONS_CAMPAIGN_CODE_LOCKED"
  | "PROMOTIONS_CAMPAIGN_OVERLAP"
  | "PROMOTIONS_CAMPAIGN_DELETE_BLOCKED"
  | "PROMOTIONS_ITEM_VARIANT_INVALID"
  | "PROMOTIONS_ITEM_PRICE_INVALID"
  | "PROMOTIONS_ITEM_DUPLICATE"
  | "NOT_FOUND"
  | "PERMISSION_DENIED";

interface ApiErrorShape {
  response?: {
    data?: { error?: { code?: string; message?: string; details?: unknown } };
  };
}

function errorBody(error: unknown) {
  return (error as ApiErrorShape | null | undefined)?.response?.data?.error;
}

export function campaignsErrorCode(
  error: unknown,
): CampaignsErrorCode | undefined {
  return errorBody(error)?.code as CampaignsErrorCode | undefined;
}

export function campaignsErrorDetails(
  error: unknown,
): ApiErrorDetails | undefined {
  const details = errorBody(error)?.details;
  return details && typeof details === "object"
    ? (details as ApiErrorDetails)
    : undefined;
}

/** The server's own sentence, for the two 409s that say something specific. */
export function campaignsErrorMessage(error: unknown): string | undefined {
  const message = errorBody(error)?.message;
  return message ? message : undefined;
}

/**
 * The sentence for a failed write that has no field to land on.
 * Overlap is deliberately absent — it gets a dialog listing the server's
 * sentences, raised by the calling screen.
 */
/** The description's server limit (`promotions` 1.2.0). */
export const CAMPAIGN_DESCRIPTION_MAX = 2000;

export const CAMPAIGN_IMAGE_GUIDANCE =
  "The deals banner on the storefront. JPEG, PNG or WEBP, up to 5 MB. Not cropped or resized — upload it in the shape the banner uses. Saved as soon as you choose it.";

export function campaignsRefusalFor(error: unknown): string {
  switch (campaignsErrorCode(error)) {
    case "PROMOTIONS_CAMPAIGN_CODE_LOCKED":
      return (
        campaignsErrorMessage(error) ??
        "The code can't change once a campaign has been published."
      );
    case "PROMOTIONS_CAMPAIGN_DELETE_BLOCKED":
      return (
        campaignsErrorMessage(error) ??
        "A published campaign can't be deleted. Unpublish it instead."
      );
    case "PROMOTIONS_CAMPAIGN_CODE_TAKEN":
      return "That code is already used by another campaign.";
    case "PROMOTIONS_CAMPAIGN_WINDOW_INVALID":
      return "The end must be after the start, and no more than 90 days later.";
    case "PROMOTIONS_ITEM_DUPLICATE":
      return "That variant is already in this campaign.";
    case "NOT_FOUND":
      return "This campaign or deal was deleted meanwhile.";
    case "PERMISSION_DENIED":
      return "Your account can't do that.";
    default:
      return "That could not be saved.";
  }
}
