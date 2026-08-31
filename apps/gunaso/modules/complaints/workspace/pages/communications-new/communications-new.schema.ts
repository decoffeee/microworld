import { z } from "zod";

/**
 * Validation for Form A — the supplement.
 *
 * Deliberately no upper bound and no "clean up" transform on `quotedText`
 * beyond `trim()` for the empty-string check — the wireframe's `.wf-note`
 * is explicit that nothing here is filtered, trimmed for content, or
 * corrected, and any character-limit affordance beyond the server's own
 * would be exactly that kind of quiet correction.
 */
export const supplementFormSchema = z.object({
  receivedChannel: z.enum(["phone", "walk_in", "email", "post"], {
    message: "Say how it reached the office.",
  }),
  receivedAt: z
    .string()
    .trim()
    .min(
      1,
      "Choose the date they actually told the office — not today's date by default.",
    ),
  quotedText: z
    .string()
    .trim()
    .min(1, "Type what they said before recording it."),
});

/**
 * Validation for Form B — the feedback verdict.
 *
 * `comment` has no `.min()` — it is optional at capture, per the wireframe.
 * `matterAddressed` rejects the empty default explicitly, so "not yet
 * answered" cannot slip through as an accidental "No".
 */
export const feedbackFormSchema = z.object({
  satisfaction: z
    .number()
    .int()
    .min(1, "Choose a satisfaction score from 1 to 5.")
    .max(5, "Choose a satisfaction score from 1 to 5."),
  matterAddressed: z.enum(["yes", "no"], {
    message: "Say whether they consider the matter addressed.",
  }),
  comment: z.string(),
});
