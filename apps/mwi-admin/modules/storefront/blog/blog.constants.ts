import type { StatusToneMap } from "@peppermint/admin";

import { fieldMessages, type ApiErrorDetails } from "@/lib/types";

import type { BlogState } from "./blog.types";

/** The blog module's words, limits and error codes. */

export const BLOG_HEADING = "Blog";
export const BLOG_LEAD =
  "Articles on the storefront blog. A draft is visible only here.";

export const BLOG_BASE_PATH = "/storefront/blog";

/** Draft = ink (needs your attention), Published = gray (settled). */
export const BLOG_STATE_TONES: StatusToneMap<BlogState> = {
  draft: { label: "Draft", color: "ink" },
  published: { label: "Published", color: "gray" },
};

// ─── Limits — `content.md` → Field limits ─────────────────────────────────

export const BLOG_TITLE_MAX = 200;
export const BLOG_SLUG_MAX = 120;
export const BLOG_EXCERPT_MAX = 300;
export const BLOG_AUTHOR_MAX = 100;
export const BLOG_BODY_MAX = 100_000;
export const BLOG_SEO_TITLE_MAX = 70;
export const BLOG_SEO_DESCRIPTION_MAX = 160;
/** `?q=` over 100 characters is a `VALIDATION_ERROR`. */
export const BLOG_SEARCH_MAX = 100;

export const BLOG_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// ─── Copy ──────────────────────────────────────────────────────────────────

export const BLOG_SLUG_TAKEN_MESSAGE = "Already in use by another post.";

export const BLOG_PUBLISH_DATE_NOTE =
  "The publish date is set the first time and never changes, even if you unpublish.";

export const BLOG_EXCERPT_HINT = "Shown on the blog list.";

export const BLOG_COVER_GUIDANCE =
  "Shown on the blog list and at the top of the post. About 16:9. The image is stored as uploaded — it is not resized or cropped, so upload it at the size shoppers will see.";

export const BLOG_COVER_AFTER_SAVE =
  "Save the draft first, then add a cover image.";

export const BLOG_UNPUBLISH_CONSEQUENCE =
  "Shoppers stop seeing this post and its link shows “not found”. You can publish it again — its original publish date is kept.";

export const BLOG_DELETE_CONSEQUENCE =
  "There is no restore. The cover image file is deleted too.";

export const BLOG_DELETE_CONSEQUENCE_PUBLISHED =
  "This post is live — it disappears from the storefront and its link stops working. There is no restore, and the cover image file is deleted too.";

// ─── Reading an error ──────────────────────────────────────────────────────

export type BlogErrorCode =
  | "CONTENT_BLOG_SLUG_TAKEN"
  | "CONTENT_BLOG_BODY_UNSAFE"
  | "VALIDATION_ERROR"
  | "BAD_REQUEST"
  | "NOT_FOUND"
  | "PERMISSION_DENIED";

interface ApiErrorShape {
  response?: {
    data?: { error?: { code?: string; details?: ApiErrorDetails } };
  };
}

export function blogErrorCode(error: unknown): BlogErrorCode | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  return shape?.response?.data?.error?.code as BlogErrorCode | undefined;
}

export function blogErrorDetails(error: unknown): ApiErrorDetails | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  return shape?.response?.data?.error?.details;
}

/** The first server message for a field, or `undefined`. */
export function blogFieldMessage(
  error: unknown,
  field: string,
): string | undefined {
  return fieldMessages(blogErrorDetails(error), field)?.join(" ");
}
