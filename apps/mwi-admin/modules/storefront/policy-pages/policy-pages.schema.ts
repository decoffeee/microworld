import { z } from "zod";

import { markdownProblem } from "@/components";
import { SLUG_PATTERN } from "@/lib/slug";

import {
  PAGE_BODY_MAX,
  PAGE_SEO_DESCRIPTION_MAX,
  PAGE_SEO_TITLE_MAX,
  PAGE_SLUG_MAX,
  PAGE_TITLE_MAX,
} from "./policy-pages.constants";

/**
 * The editor's one schema. Mirrors `content.md` → Field limits, plus the
 * server's two Markdown refusals (`markdownProblem`) so the operator hears
 * them before a round trip. The server stays the authority.
 */
export const policyPageSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Give the page a title.")
    .max(PAGE_TITLE_MAX, `Keep the title to ${PAGE_TITLE_MAX} characters.`),
  slug: z
    .string()
    .trim()
    .min(1, "Give the page an address.")
    .max(PAGE_SLUG_MAX, `Keep the address to ${PAGE_SLUG_MAX} characters.`)
    .regex(
      SLUG_PATTERN,
      "Lower-case letters, numbers and single hyphens only.",
    ),
  body: z
    .string()
    .trim()
    .min(1, "Write the page.")
    .max(
      PAGE_BODY_MAX,
      `Keep the body to ${PAGE_BODY_MAX.toLocaleString("en-IN")} characters.`,
    )
    .superRefine((value, ctx) => {
      const problem = markdownProblem(value);
      if (problem) ctx.addIssue({ code: "custom", message: problem });
    }),
  seo_title: z
    .string()
    .max(PAGE_SEO_TITLE_MAX, `Keep it to ${PAGE_SEO_TITLE_MAX} characters.`),
  seo_description: z
    .string()
    .max(
      PAGE_SEO_DESCRIPTION_MAX,
      `Keep it to ${PAGE_SEO_DESCRIPTION_MAX} characters.`,
    ),
});
