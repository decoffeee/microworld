import { z } from "zod";

import { HEADING_MAX } from "./home-browse.constants";

/** The pin form. The server trims the heading, so the length is checked trimmed. */
export const homeSectionSchema = z.object({
  category: z.string().min(1, "Choose a category."),
  heading: z
    .string()
    .trim()
    .max(HEADING_MAX, `Keep the label to ${HEADING_MAX} characters.`),
  is_published: z.boolean(),
});
