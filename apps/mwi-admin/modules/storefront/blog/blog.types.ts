import type { BsDate } from "@/lib/types";

/**
 * Blog types — `content.md` → Models → Blog.
 *
 * Row and detail are plain interfaces (shells constrain `T extends object`);
 * only the `FormWrapper` values type extends `Record<string, unknown>`.
 */

export interface BlogAdmin {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  /** API-origin-relative path with `?v=`, or null. Pass to `AuthedImage` as is. */
  cover_image_url: string | null;
  /** A plain-text byline, not an account. */
  author_name: string;
  seo_title: string;
  seo_description: string;
  is_published: boolean;
  /** Null until FIRST published, then frozen forever. */
  published_at: string | null;
  published_at_bs: BsDate | null;
  created_at: string;
  updated_at: string;
}

/** A list row — the detail without its `body`. */
export type BlogAdminRow = Omit<BlogAdmin, "body">;

/** What the editor shows and `POST` / `PATCH` send. Cover and publish are separate writes. */
export interface BlogFormValues extends Record<string, unknown> {
  title: string;
  slug: string;
  excerpt: string;
  author_name: string;
  body: string;
  seo_title: string;
  seo_description: string;
}

/** The two states the owner reads: a post is published or it is not. */
export type BlogState = "draft" | "published";

/** The slice of the Mantine form the editor needs to put a server error on a field. */
export interface BlogFormHandle {
  setFieldError(path: string, error: string): void;
}

/** What `FormWrapper`'s `finalSubmitFn` expects back. */
export interface BlogSubmitResult {
  ok: boolean;
  message?: string;
}
