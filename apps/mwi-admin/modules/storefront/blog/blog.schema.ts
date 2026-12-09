import { z } from "zod";

import { markdownProblem } from "@/components";

import {
  BLOG_AUTHOR_MAX,
  BLOG_BODY_MAX,
  BLOG_EXCERPT_MAX,
  BLOG_SEO_DESCRIPTION_MAX,
  BLOG_SEO_TITLE_MAX,
  BLOG_SLUG_MAX,
  BLOG_SLUG_PATTERN,
  BLOG_TITLE_MAX,
} from "./blog.constants";

/**
 * The editor's schema — `content.md` → Field limits. The server stays the
 * authority; this says the same thing before the round trip.
 *
 * The body also carries the server's two Markdown refusals (an HTML tag, an
 * unsafe link scheme) through `markdownProblem`, the one shared copy of that
 * rule.
 */
export const blogFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Give the post a title.")
    .max(BLOG_TITLE_MAX, `Keep the title to ${BLOG_TITLE_MAX} characters.`),
  slug: z
    .string()
    .trim()
    .min(1, "Give the post an address.")
    .max(BLOG_SLUG_MAX, `Keep the address to ${BLOG_SLUG_MAX} characters.`)
    .regex(BLOG_SLUG_PATTERN, "Lowercase letters, numbers and hyphens only."),
  excerpt: z
    .string()
    .max(
      BLOG_EXCERPT_MAX,
      `Keep the excerpt to ${BLOG_EXCERPT_MAX} characters.`,
    ),
  author_name: z
    .string()
    .max(BLOG_AUTHOR_MAX, `Keep the author to ${BLOG_AUTHOR_MAX} characters.`),
  body: z
    .string()
    .trim()
    .min(1, "Write the post.")
    .max(BLOG_BODY_MAX, `Keep the post under ${BLOG_BODY_MAX} characters.`)
    .superRefine((value, ctx) => {
      const problem = markdownProblem(value);
      if (problem) ctx.addIssue({ code: "custom", message: problem });
    }),
  seo_title: z
    .string()
    .max(BLOG_SEO_TITLE_MAX, `Keep it to ${BLOG_SEO_TITLE_MAX} characters.`),
  seo_description: z
    .string()
    .max(
      BLOG_SEO_DESCRIPTION_MAX,
      `Keep it to ${BLOG_SEO_DESCRIPTION_MAX} characters.`,
    ),
});
