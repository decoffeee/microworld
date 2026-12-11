import { compareMoney } from "@/lib/money";
import { fromNepalWallTime, toNepalWallTime } from "@/lib/nepal-time";
import { fieldMessages } from "@/lib/types";

import {
  campaignsErrorCode,
  campaignsErrorDetails,
  campaignsErrorMessage,
} from "./campaigns.constants";
import type { CampaignFormOutput } from "./campaigns.schema";
import type {
  CampaignAdmin,
  CampaignCreatePayload,
  CampaignDisplayState,
  CampaignFormValues,
  CampaignItem,
  CampaignItemServerErrors,
  CampaignServerErrors,
  CampaignUpdatePayload,
} from "./campaigns.types";

/**
 * Pure helpers — display state, the polling schedule, form ↔ payload mapping
 * and the reading of refused writes. Nothing here touches React or the wire.
 */

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

// ─── State ────────────────────────────────────────────────────────────────

/**
 * What the screen calls a campaign. `draft` + `first_published_at` is
 * **Paused**: both read `draft` on the wire (`promotions.md` gap 1), and the
 * difference matters because a paused campaign's code is locked and it can
 * never be deleted.
 */
export function campaignDisplayState(
  campaign: Pick<CampaignAdmin, "state" | "first_published_at">,
): CampaignDisplayState {
  return campaign.state === "draft" && campaign.first_published_at !== null
    ? "paused"
    : campaign.state;
}

/** Published once: the code is frozen and delete is unavailable. */
export function isCodeLocked(campaign: CampaignAdmin): boolean {
  return campaign.first_published_at !== null;
}

/** Past its end: the window is fixed (owner decision — no reviving by editing). */
export function areDatesLocked(campaign: CampaignAdmin): boolean {
  return campaign.state === "ended";
}

/** Published and either waiting or running — the Unpublish half of the switch. */
export function isPublishedNow(campaign: CampaignAdmin): boolean {
  return campaign.state === "scheduled" || campaign.state === "live";
}

// ─── The polling schedule ──────────────────────────────────────────────────

/** A boundary further away than this is re-checked hourly on the way. */
const MAX_POLL_MS = HOUR_MS;
/** Never poll faster than this, even when the client clock runs ahead. */
const MIN_POLL_MS = 2_000;

/**
 * How long until the campaign on screen next changes state — for
 * `refetchInterval`. **A schedule, not a state**: the state itself is always
 * the server's word (`promotions.md` §Freshness).
 *
 * It keys off the server's `state`, so a client clock that runs ahead of the
 * server's simply polls every couple of seconds until the server flips,
 * rather than skipping a boundary. `false` stops the polling: a draft or an
 * ended campaign has no boundary left.
 */
export function msUntilNextBoundary(
  campaign: CampaignAdmin | undefined,
  nowMs: number = Date.now(),
): number | false {
  if (!campaign) return false;
  const boundary =
    campaign.state === "scheduled"
      ? campaign.starts_at
      : campaign.state === "live"
        ? campaign.ends_at
        : null;
  if (!boundary) return false;
  const wait = Date.parse(boundary) - nowMs + 1_000;
  if (Number.isNaN(wait)) return false;
  return Math.min(Math.max(wait, MIN_POLL_MS), MAX_POLL_MS);
}

/** `ends in 2d` / `ends in 5h` / `ends in 12m`. */
export function formatEndsIn(iso: string, nowMs: number = Date.now()): string {
  const left = Date.parse(iso) - nowMs;
  if (Number.isNaN(left) || left <= 0) return "ending now";
  if (left < HOUR_MS) {
    return `ends in ${Math.max(1, Math.floor(left / MINUTE_MS))}m`;
  }
  if (left < DAY_MS) return `ends in ${Math.floor(left / HOUR_MS)}h`;
  return `ends in ${Math.floor(left / DAY_MS)}d`;
}

/**
 * What the publish confirm says beyond the standing consequence: an empty
 * campaign, a start already in the past (deals go live at once), an end already
 * in the past (it reads Ended the moment it is published). A warning only —
 * the state itself is still the server's.
 */
export function publishNotes(campaign: CampaignAdmin, nowMs: number): string[] {
  const notes: string[] = [];
  if (campaign.item_count === 0) {
    notes.push(
      "It has no deals yet — publishing it changes nothing for shoppers.",
    );
  }
  if (Date.parse(campaign.ends_at) <= nowMs) {
    notes.push(
      "Its end time has already passed, so it will read Ended straight away.",
    );
  } else if (Date.parse(campaign.starts_at) <= nowMs) {
    notes.push("Its start time has passed, so the deals go live immediately.");
  }
  return notes;
}

// ─── Deals ────────────────────────────────────────────────────────────────

/**
 * A deal at or above the regular price silently stops applying; the list is
 * the only place that is visible (`promotions.md` §Item rules).
 */
export function isDeadDeal(item: CampaignItem): boolean {
  return compareMoney(item.deal_price, item.regular_price) >= 0;
}

/**
 * `23` for NPR 77 against NPR 100. **Display only** — a rounded figure that is
 * never sent, compared or stored; the paisa-exact test is `isDeadDeal`.
 */
export function percentOff(regular: string, deal: string): number | null {
  if (compareMoney(deal, regular) >= 0) return null;
  const base = Number(regular);
  const price = Number(deal);
  if (!Number.isFinite(base) || base <= 0 || !Number.isFinite(price)) {
    return null;
  }
  return Math.round((1 - price / base) * 100);
}

// ─── Form ↔ payload ────────────────────────────────────────────────────────

export const EMPTY_CAMPAIGN_FORM: CampaignFormValues = {
  name: "",
  code: "",
  headline: "",
  description: "",
  starts_at: null,
  ends_at: null,
};

/** The Details section's initial values — from the server's version of the record. */
export function campaignToFormValues(
  campaign: CampaignAdmin,
): CampaignFormValues {
  return {
    name: campaign.name,
    code: campaign.code,
    headline: campaign.headline,
    description: campaign.description,
    starts_at: toNepalWallTime(campaign.starts_at),
    ends_at: toNepalWallTime(campaign.ends_at),
  };
}

export function toCreatePayload(
  values: CampaignFormOutput,
): CampaignCreatePayload {
  return {
    name: values.name,
    code: values.code,
    headline: values.headline,
    description: values.description,
    starts_at: fromNepalWallTime(values.starts_at),
    ends_at: fromNepalWallTime(values.ends_at),
  };
}

/**
 * Only what changed, against the **server's** record — `name` and `headline`
 * come back Unicode-normalized, so comparing to what was typed would call an
 * untouched field dirty.
 *
 * `code` is omitted once the campaign was first published (`promotions.md`
 * gap 6), and the dates once it ended.
 */
export function toUpdatePayload(
  values: CampaignFormOutput,
  campaign: CampaignAdmin,
): CampaignUpdatePayload {
  const payload: CampaignUpdatePayload = {};
  if (values.name !== campaign.name) payload.name = values.name;
  if (!isCodeLocked(campaign) && values.code !== campaign.code) {
    payload.code = values.code;
  }
  if (values.headline !== campaign.headline) payload.headline = values.headline;
  if (values.description !== campaign.description) {
    payload.description = values.description;
  }
  if (!areDatesLocked(campaign)) {
    if (values.starts_at !== toNepalWallTime(campaign.starts_at)) {
      payload.starts_at = fromNepalWallTime(values.starts_at);
    }
    if (values.ends_at !== toNepalWallTime(campaign.ends_at)) {
      payload.ends_at = fromNepalWallTime(values.ends_at);
    }
  }
  return payload;
}

// ─── Reading a refused write ─────────────────────────────────────────────────

function joined(messages: string[] | undefined): string | undefined {
  return messages?.join(" ");
}

/**
 * The inline messages a refused create/PATCH maps onto. Empty when the error is
 * not about a field — the caller then falls back to a notification.
 */
export function campaignServerErrors(error: unknown): CampaignServerErrors {
  const details = campaignsErrorDetails(error);
  switch (campaignsErrorCode(error)) {
    case "PROMOTIONS_CAMPAIGN_CODE_TAKEN":
      return { code: "That code is already used by another campaign." };
    case "PROMOTIONS_CAMPAIGN_WINDOW_INVALID":
      return {
        window:
          "The end must be after the start, and no more than 90 days later.",
      };
    case "VALIDATION_ERROR":
      return {
        name: joined(fieldMessages(details, "name")),
        code: joined(fieldMessages(details, "code")),
        headline: joined(fieldMessages(details, "headline")),
        description: joined(fieldMessages(details, "description")),
        window: joined([
          ...(fieldMessages(details, "starts_at") ?? []),
          ...(fieldMessages(details, "ends_at") ?? []),
        ]),
      };
    default:
      return {};
  }
}

export function hasServerErrors(
  errors: CampaignServerErrors | CampaignItemServerErrors,
): boolean {
  return Object.values(errors).some(Boolean);
}

/** The deal write's counterpart — picker and price errors land inline. */
export function itemServerErrors(error: unknown): CampaignItemServerErrors {
  const details = campaignsErrorDetails(error);
  switch (campaignsErrorCode(error)) {
    case "PROMOTIONS_ITEM_VARIANT_INVALID":
      return { variant: "That variant is gone or inactive — pick another." };
    case "PROMOTIONS_ITEM_DUPLICATE":
      return { variant: "That variant is already in this campaign." };
    case "PROMOTIONS_ITEM_PRICE_INVALID":
      return {
        deal_price:
          campaignsErrorMessage(error) ??
          "The deal price must be above zero and below the regular price.",
      };
    case "VALIDATION_ERROR":
      return {
        variant: joined(fieldMessages(details, "variant")),
        deal_price: joined(fieldMessages(details, "deal_price")),
      };
    default:
      return {};
  }
}

/**
 * `PROMOTIONS_CAMPAIGN_OVERLAP` carries `details.overlaps` as **prose**, e.g.
 * `"ZEP-G14-16 is in DASHAIN-SALE"` — not a field map. `[]` for any other error.
 */
export function overlapSentences(error: unknown): string[] {
  if (campaignsErrorCode(error) !== "PROMOTIONS_CAMPAIGN_OVERLAP") return [];
  const overlaps = campaignsErrorDetails(error)?.overlaps;
  if (!Array.isArray(overlaps)) return [];
  return overlaps.filter((line): line is string => typeof line === "string");
}

export function isOverlapRefusal(error: unknown): boolean {
  return campaignsErrorCode(error) === "PROMOTIONS_CAMPAIGN_OVERLAP";
}

/**
 * The SKU each overlap sentence starts with — how item rows are highlighted.
 * Fragile if the sentence format changes (`promotions.md` gap 4), which is why
 * the dialog also prints the sentences whole.
 */
export function overlapSkus(sentences: string[]): string[] {
  return sentences
    .map((sentence) => sentence.trim().split(/\s+/)[0])
    .filter((sku): sku is string => Boolean(sku));
}
