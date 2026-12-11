import { z } from "zod";

import { WEEKDAYS } from "./company.constants";

/**
 * Validation for the two company forms.
 *
 * ## What is deliberately *not* checked
 *
 * **`pan_number` has no pattern.** `company` "Gaps & assumptions" records that
 * the contract documents **no format validation** for it (open question 20). A
 * client-side guess — nine digits, a prefix, a checksum — would reject a valid
 * PAN on this screen and leave the operator with no way round it. Presence is
 * not required either: the profile exists before the registration does.
 *
 * **Coordinates stay strings.** The wire carries six-decimal strings, and a
 * `number` here would round-trip a coordinate through a float and lose its last
 * place. The check is on the *shape* of the string, not its value.
 */

/** An optional URL. Empty means "not set" — the wire uses `""`, never null. */
const optionalUrl = z
  .string()
  .trim()
  .max(200, "Keep it under 200 characters.")
  .refine((value) => value === "" || /^https?:\/\/\S+$/.test(value), {
    error: "Enter a full address starting with http:// or https://.",
  });

/** `map_url` — the server refuses plain `http://`. */
const optionalHttpsUrl = z
  .string()
  .trim()
  .max(500, "Keep it under 500 characters.")
  .refine((value) => value === "" || /^https:\/\/\S+$/.test(value), {
    error: "Paste the full address, starting with https://.",
  });

/**
 * `whatsapp_number` — blank, or `+` and 8–15 digits with no leading zero.
 * Spaces and dashes are dropped first, exactly as the server does.
 */
const whatsapp = z
  .string()
  .trim()
  .refine(
    (value) =>
      value === "" || /^\+[1-9]\d{7,14}$/.test(value.replace(/[\s-]/g, "")),
    {
      error:
        "Use the international form — + and the country code, e.g. +9779801234567.",
    },
  );

const optionalEmail = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || z.string().email().safeParse(value).success,
    {
      error: "Enter a valid email address.",
    },
  );

/** Up to six decimal places, or empty. Signed, because Nepal is not the only case. */
const coordinate = z
  .string()
  .trim()
  .refine((value) => value === "" || /^-?\d{1,3}(\.\d{1,6})?$/.test(value), {
    error: "Use decimal degrees, up to six places — for example 27.704300.",
  });

const PHONE = z.string().trim().max(20, "Keep it under 20 characters.");

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "The store needs a name.")
    .max(150, "Keep it under 150 characters."),
  tagline: z.string().max(200, "Keep it under 200 characters."),
  description: z.string(),
  contact_email: optionalEmail,
  support_email: optionalEmail,
  phone_primary: PHONE,
  phone_secondary: PHONE,
  whatsapp_number: whatsapp,
  address: z.string().max(255, "Keep it under 255 characters."),
  latitude: coordinate,
  longitude: coordinate,
  map_url: optionalHttpsUrl,
  facebook_url: optionalUrl,
  instagram_url: optionalUrl,
  tiktok_url: optionalUrl,
  traffic_note: z.string().max(255, "Keep it under 255 characters."),
  pan_number: z
    .string()
    .trim()
    .max(20, "Keep it under 20 characters.")
    // eslint-disable-next-line no-control-regex -- the server's rule is ASCII.
    .regex(/^[\x00-\x7F]*$/, "Use plain letters and digits."),
  vat_registered: z.boolean(),
});

/** `HH:MM` as a `TimeInput` produces it. Seconds are added at the API layer. */
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * The week.
 *
 * Every message **names the day**, which is the same thing
 * `COMPANY_HOURS_INVALID` does — *"the message names the weekday"*. That
 * matching is deliberate: a server rejection and a client rejection then bind
 * to the same row, and the operator reads one sentence in both cases rather
 * than learning two vocabularies for one mistake.
 *
 * A closed row is not checked at all. Its times are nulled server-side, and the
 * controls are disabled and cleared on screen, so there is nothing left to be
 * wrong about.
 */
export const hoursSchema = z.object({
  rows: z
    .array(
      z.object({
        weekday: z.number(),
        is_closed: z.boolean(),
        opens_at: z.string(),
        closes_at: z.string(),
      }),
    )
    .superRefine((rows, ctx) => {
      rows.forEach((row, index) => {
        if (row.is_closed) return;

        const day = WEEKDAYS[row.weekday] ?? "That day";

        if (!TIME.test(row.opens_at)) {
          ctx.addIssue({
            code: "custom",
            path: [index, "opens_at"],
            message: `${day} is open, so it needs a time it opens.`,
          });
        }

        if (!TIME.test(row.closes_at)) {
          ctx.addIssue({
            code: "custom",
            path: [index, "closes_at"],
            message: `${day} is open, so it needs a time it closes.`,
          });
          return;
        }

        // String compare is correct on zero-padded 24-hour times, and avoids
        // inventing a date to put them on.
        if (TIME.test(row.opens_at) && row.closes_at <= row.opens_at) {
          ctx.addIssue({
            code: "custom",
            path: [index, "closes_at"],
            message: `${day} closes before it opens.`,
          });
        }
      });
    }),
});
