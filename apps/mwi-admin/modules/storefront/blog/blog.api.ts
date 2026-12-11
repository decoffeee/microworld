import { api } from "@/lib/api";
import type { ApiResponse } from "@/lib/api";
import {
  isPageOutOfRange,
  listParams,
  toQuery,
  type PageRequest,
} from "@/lib/pagination";

import { blogErrorCode } from "./blog.constants";
import type { BlogAdmin, BlogAdminRow, BlogFormValues } from "./blog.types";

/**
 * Blog's API layer — `content.md` → Blog. Every function's docblock names its
 * method, path and error codes; nothing in a body reveals them.
 *
 * Staff blog endpoints take no filter and no `ordering`; the server order
 * (never-published drafts first, then newest published) is the order shown.
 */

const BASE = "/content/admin/blog/";

/**
 * `GET /content/admin/blog/` — **paginated**, `?q=` matches title and slug
 * (≤ 100 characters, longer is `VALIDATION_ERROR`).
 *
 * A `?page=` past the end is `NOT_FOUND` (404); on a page above 1 that is an
 * empty page, not a failure, so it is absorbed here.
 */
export async function listBlogPosts(
  request: PageRequest,
): Promise<{ rows: BlogAdminRow[]; total: number }> {
  try {
    const response = (await api.get<BlogAdminRow[]>(BASE, {
      params: toQuery(listParams(request)),
    })) as ApiResponse<BlogAdminRow[]>;
    const rows = response.data ?? [];
    return { rows, total: response.meta?.count ?? rows.length };
  } catch (error) {
    const status = blogErrorCode(error) === "NOT_FOUND" ? 404 : undefined;
    if (isPageOutOfRange(status, request.page)) return { rows: [], total: 0 };
    throw error;
  }
}

/** `GET /content/admin/blog/<id>/`. `NOT_FOUND` (404) → the not-found state. */
export async function getBlogPost(id: string): Promise<BlogAdmin> {
  const { data } = await api.get<BlogAdmin>(`${BASE}${id}/`);
  return data;
}

/**
 * `POST /content/admin/blog/` → **201**, a draft (`is_published` omitted).
 * JSON only: the cover is a separate multipart PATCH after the first save.
 * `CONTENT_BLOG_SLUG_TAKEN` (409), `CONTENT_BLOG_BODY_UNSAFE` (400),
 * `VALIDATION_ERROR` (400, `details` keyed by field).
 */
export async function createBlogPost(
  values: BlogFormValues,
): Promise<BlogAdmin> {
  const { data } = await api.post<BlogAdmin>(BASE, toPayload(values));
  return data;
}

/** `PATCH /content/admin/blog/<id>/` — the text fields only. Same error codes as create. */
export async function updateBlogPost(
  id: string,
  values: BlogFormValues,
): Promise<BlogAdmin> {
  const { data } = await api.patch<BlogAdmin>(
    `${BASE}${id}/`,
    toPayload(values),
  );
  return data;
}

/**
 * `PATCH /content/admin/blog/<id>/` with `{ is_published }` only. The first
 * publish sets `published_at`, which is then frozen — republishing keeps it.
 */
export async function setBlogPublished(
  id: string,
  isPublished: boolean,
): Promise<BlogAdmin> {
  const { data } = await api.patch<BlogAdmin>(`${BASE}${id}/`, {
    is_published: isPublished,
  });
  return data;
}

/**
 * `PATCH /content/admin/blog/<id>/` — **multipart, one file** (two files is
 * `BAD_REQUEST`). No `Content-Type` is set by hand: the boundary is generated
 * with the `FormData` body. JPEG/PNG/WEBP ≤ 5 MB; a rejection is
 * `VALIDATION_ERROR` keyed `cover_image`.
 */
export async function uploadBlogCover(
  id: string,
  file: File,
): Promise<BlogAdmin> {
  const form = new FormData();
  form.append("cover_image", file);
  const { data } = await api.patch<BlogAdmin>(`${BASE}${id}/`, form);
  return data;
}

/** `PATCH /content/admin/blog/<id>/` with `{ cover_image: null }` — the old file is deleted. */
export async function removeBlogCover(id: string): Promise<BlogAdmin> {
  const { data } = await api.patch<BlogAdmin>(`${BASE}${id}/`, {
    cover_image: null,
  });
  return data;
}

/** `DELETE /content/admin/blog/<id>/` — 200, `data: {}`. Permanent; the cover file goes too. */
export async function removeBlogPost(id: string): Promise<void> {
  await api.delete(`${BASE}${id}/`);
}

/** Only the seven text fields travel; `null` is refused on every one of them. */
function toPayload(values: BlogFormValues): BlogFormValues {
  return {
    title: values.title,
    slug: values.slug,
    excerpt: values.excerpt,
    author_name: values.author_name,
    body: values.body,
    seo_title: values.seo_title,
    seo_description: values.seo_description,
  };
}
