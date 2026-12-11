import { z } from "zod";

import {
  DISPLAY_PRICE_MAX,
  QUOTE_MAX,
  YOUTUBE_REFUSAL,
  YOUTUBE_URL_MAX,
} from "./hero.constants";

const VIDEO_ID = "[A-Za-z0-9_-]{11}";

/**
 * Mirrors the digest's host/path list (`content.md` → `youtube_url` accepted
 * forms): https only; `youtube.com`, `www.` or `m.` with `/watch?v=`, `/shorts/`,
 * `/embed/` or `/live/`; `youtu.be/<id>`; `youtube-nocookie.com/embed/<id>`.
 * Extra params (`&t=42s`) are kept. The server checks form only, so this does too.
 */
export const YOUTUBE_URL_PATTERN = new RegExp(
  `^https://(?:` +
    `(?:www\\.|m\\.)?youtube\\.com/(?:watch\\?(?:[^#]*&)?v=${VIDEO_ID}|(?:shorts|embed|live)/${VIDEO_ID})` +
    `|youtu\\.be/${VIDEO_ID}` +
    `|(?:www\\.)?youtube-nocookie\\.com/embed/${VIDEO_ID}` +
    `)(?:[/?#&].*)?$`,
  "i",
);

/**
 * The hero form. The window's "later than" check sits on the object so its
 * message lands on `shows_until`; both ends are the same zone-less wall-time
 * format, so comparing the strings compares the instants.
 */
export const heroSchema = z
  .object({
    product: z.string().min(1, "Choose a product."),
    youtube_url: z
      .string()
      .trim()
      .min(1, "Paste a YouTube link.")
      .max(
        YOUTUBE_URL_MAX,
        `Keep the link under ${YOUTUBE_URL_MAX} characters.`,
      )
      .regex(YOUTUBE_URL_PATTERN, YOUTUBE_REFUSAL),
    quote: z
      .string()
      .trim()
      .min(1, "Write the quote.")
      .max(QUOTE_MAX, `Keep the quote to ${QUOTE_MAX} characters.`),
    display_price: z.union([
      z
        .number()
        .positive("Enter a price above zero.")
        .max(DISPLAY_PRICE_MAX, "That price is too large."),
      z.literal(""),
    ]),
    shows_from: z.string().nullable(),
    shows_until: z.string().nullable(),
    is_published: z.boolean(),
  })
  .refine(
    (values) =>
      !values.shows_from ||
      !values.shows_until ||
      values.shows_until > values.shows_from,
    { error: "The end must be later than the start.", path: ["shows_until"] },
  );
