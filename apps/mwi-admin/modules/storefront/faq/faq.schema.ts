import { z } from "zod";

import { markdownProblem } from "@/components";

import { FAQ_LIMITS } from "./faq.constants";

/**
 * The FAQ form's schema, mirroring `content.md` → Field limits.
 *
 * The answer also runs the shared Markdown check, so the server's two refusals
 * (an HTML tag, an unsafe link scheme) stop the save with the server's own
 * sentence rather than costing a round trip.
 */
export const faqSchema = z.object({
  question: z
    .string()
    .trim()
    .min(1, "Write the question.")
    .max(FAQ_LIMITS.question, `Keep it to ${FAQ_LIMITS.question} characters.`),
  answer: z
    .string()
    .trim()
    .min(1, "Write the answer.")
    .max(
      FAQ_LIMITS.answer,
      `Keep it to ${FAQ_LIMITS.answer.toLocaleString("en-IN")} characters.`,
    )
    .superRefine((value, ctx) => {
      const problem = markdownProblem(value);
      if (problem) ctx.addIssue({ code: "custom", message: problem });
    }),
  topic: z
    .string()
    .trim()
    .max(FAQ_LIMITS.topic, `Keep it to ${FAQ_LIMITS.topic} characters.`),
  is_published: z.boolean(),
});
