import { z } from "zod";

import {
  NOTE_MIN_LENGTH,
  RESPONSE_BODY_MIN_LENGTH,
  RESPONSE_TITLE_MIN_LENGTH,
} from "./communications.constants";

/**
 * Internal notes need no reason to write, per the wireframe — they are
 * staff-only from the moment they exist, so there is nothing to justify.
 */
export const noteFormSchema = z.object({
  body: z
    .string()
    .trim()
    .min(NOTE_MIN_LENGTH, "Write something before saving the note."),
});

/**
 * Shared by compose and correct — both collect the same two fields. The
 * wording is deliberately plain, not a warning: the complainant does read
 * this text, so it should read like something meant for them.
 */
export const responseFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(RESPONSE_TITLE_MIN_LENGTH, "Give the response a short title."),
  body: z
    .string()
    .trim()
    .min(
      RESPONSE_BODY_MIN_LENGTH,
      "Write the reply the complainant will read.",
    ),
});
