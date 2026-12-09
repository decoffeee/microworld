import { fieldMessages } from "@/lib/types";

import {
  BLOG_SLUG_TAKEN_MESSAGE,
  blogErrorCode,
  blogErrorDetails,
} from "./blog.constants";
import type {
  BlogAdmin,
  BlogAdminRow,
  BlogFormHandle,
  BlogFormValues,
  BlogState,
} from "./blog.types";

export const EMPTY_BLOG_FORM: BlogFormValues = {
  title: "",
  slug: "",
  excerpt: "",
  author_name: "",
  body: "",
  seo_title: "",
  seo_description: "",
};

/** Form values from a saved post — the server's copy, so dirty means "differs from what is stored". */
export function toBlogFormValues(post: BlogAdmin): BlogFormValues {
  return {
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    author_name: post.author_name,
    body: post.body,
    seo_title: post.seo_title,
    seo_description: post.seo_description,
  };
}

export function blogState(post: Pick<BlogAdminRow, "is_published">): BlogState {
  return post.is_published ? "published" : "draft";
}

const FORM_FIELDS = [
  "title",
  "slug",
  "excerpt",
  "author_name",
  "body",
  "seo_title",
  "seo_description",
] as const;

/**
 * Puts a refused save's messages on the fields they belong to:
 * `CONTENT_BLOG_SLUG_TAKEN` on the slug, and every `details.<field>` list
 * (`VALIDATION_ERROR`, `CONTENT_BLOG_BODY_UNSAFE`) on its own field.
 *
 * Returns whether anything was placed, so the caller can say "fix the
 * highlighted fields" instead of repeating a sentence already on screen.
 */
export function applyBlogFieldErrors(
  error: unknown,
  handle: BlogFormHandle | null,
): boolean {
  if (!handle) return false;

  if (blogErrorCode(error) === "CONTENT_BLOG_SLUG_TAKEN") {
    handle.setFieldError("slug", BLOG_SLUG_TAKEN_MESSAGE);
    return true;
  }

  const details = blogErrorDetails(error);
  let applied = false;
  for (const field of FORM_FIELDS) {
    const messages = fieldMessages(details, field);
    if (messages) {
      handle.setFieldError(field, messages.join(" "));
      applied = true;
    }
  }
  return applied;
}

/** `n / max`, the counter the long text fields carry. */
export function counterText(value: unknown, max: number): string {
  const length = typeof value === "string" ? value.length : 0;
  return `${length} / ${max}`;
}
