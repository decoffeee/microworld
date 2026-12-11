import { z } from "zod";

import { SLUG_PATTERN } from "@/lib/slug";

import { LIMITS } from "./collections.constants";

const HEX_COLOUR = /^#[0-9a-fA-F]{6}$/;

function required(message: string, max: number) {
  return z
    .string()
    .trim()
    .min(1, message)
    .max(max, `${max} characters at most.`);
}

const colour = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || HEX_COLOUR.test(value),
    "Use a #RRGGBB colour, or clear it for the storefront default.",
  );

/** The `/new` form and the view page's Details section. */
export const collectionDetailsSchema = z.object({
  card_title: required("Give the card a title.", LIMITS.card_title),
  label: required("Give the collection a short name.", LIMITS.label),
  page_title: required("Give the page a title.", LIMITS.page_title),
  slug: required("Give the collection a slug.", LIMITS.slug).regex(
    SLUG_PATTERN,
    "Lowercase letters, numbers and single hyphens only.",
  ),
  tagline: z
    .string()
    .max(LIMITS.tagline, `${LIMITS.tagline} characters at most.`),
  description: z
    .string()
    .max(LIMITS.description, `${LIMITS.description} characters at most.`),
  text_color: colour,
  action_color: colour,
});

/** The end must come after the start — wall-time strings compare as text. */
export const collectionScheduleSchema = z
  .object({
    shows_from: z.string().nullable(),
    shows_until: z.string().nullable(),
  })
  .refine(
    (values) =>
      !values.shows_from ||
      !values.shows_until ||
      values.shows_until > values.shows_from,
    { message: "The end must be after the start.", path: ["shows_until"] },
  );
