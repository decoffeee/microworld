import { z } from "zod";

import { fromNepalWallTime } from "@/lib/nepal-time";

import {
  CAMPAIGN_CODE_PATTERN,
  CAMPAIGN_DESCRIPTION_MAX,
  CAMPAIGN_MAX_DAYS,
} from "./campaigns.constants";

/**
 * Validation for the create modal and the detail's Details section — one
 * shape, one schema.
 *
 * ## The window rules live here, not on the server alone
 *
 * `PROMOTIONS_CAMPAIGN_WINDOW_INVALID` is a 400 the operator should never have
 * to earn: the end must be after the start and at most 90 days later. Both
 * dates are Nepal wall times (`YYYY-MM-DD HH:mm:ss`); they are compared as
 * instants through `fromNepalWallTime`, so the browser's zone never matters.
 *
 * Mantine validates on blur, and a `null` from a cleared picker has to read as
 * "pick one", not as a type error — hence the explicit message on both.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const PICK = "Pick a date and time.";

const wallTime = z.string({ error: PICK }).min(1, { error: PICK });

function instant(wall: string): number {
  return Date.parse(fromNepalWallTime(wall));
}

export const campaignFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, { error: "Give the campaign a name." })
      .max(150, { error: "150 characters at most." }),
    code: z
      .string()
      .trim()
      .min(3, { error: "At least 3 characters." })
      .max(40, { error: "40 characters at most." })
      .regex(CAMPAIGN_CODE_PATTERN, {
        error: "Capital letters and numbers, with single hyphens between.",
      }),
    headline: z.string().trim().max(200, { error: "200 characters at most." }),
    description: z.string().max(CAMPAIGN_DESCRIPTION_MAX, {
      error: `Keep the description to ${CAMPAIGN_DESCRIPTION_MAX} characters or fewer.`,
    }),
    starts_at: wallTime,
    ends_at: wallTime,
  })
  .superRefine((values, ctx) => {
    const start = instant(values.starts_at);
    const end = instant(values.ends_at);
    if (Number.isNaN(start) || Number.isNaN(end)) return;
    if (end <= start) {
      ctx.addIssue({
        code: "custom",
        path: ["ends_at"],
        message: "The end must be after the start.",
      });
    } else if (end - start > CAMPAIGN_MAX_DAYS * DAY_MS) {
      ctx.addIssue({
        code: "custom",
        path: ["ends_at"],
        message: `A campaign can run ${CAMPAIGN_MAX_DAYS} days at most.`,
      });
    }
  });

/**
 * The add-deal and edit-price modals. That the price is below the variant's
 * regular price depends on a choice made after mount (`validation` is captured
 * at mount), so the fields check it live and the server's
 * `PROMOTIONS_ITEM_PRICE_INVALID` is the backstop.
 */
export const campaignItemFormSchema = z.object({
  variant: z
    .string({ error: "Choose a variant." })
    .min(1, { error: "Choose a variant." }),
  deal_price: z
    .number({ error: "Enter a deal price." })
    .positive({ error: "Enter a price above zero." }),
});

/** What a validated form holds — both dates are strings by now. */
export type CampaignFormOutput = z.output<typeof campaignFormSchema>;
