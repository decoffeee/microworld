import { api } from "@/lib/api";
import type { ApiResponse } from "@/lib/api";
import {
  isPageOutOfRange,
  listParams,
  toQuery,
  type PageRequest,
} from "@/lib/pagination";

import { policyPagesErrorCode } from "./policy-pages.constants";
import type {
  PageAdmin,
  PageAdminRow,
  PageCreate,
  PageUpdate,
} from "./policy-pages.types";

/**
 * Policy pages' API layer — `content.md` → Pages. Each docblock names its
 * method, path and error codes; nothing in a body reveals them.
 */

/**
 * `GET /content/admin/pages/` — **paginated**, fixed order title → slug, `?q=`
 * matches title and slug (≤ 100 chars). No status filter exists.
 *
 * A `?page=` past the end is `NOT_FOUND` (404), not an empty page — absorbed
 * here into an empty page, so a deleted last row never renders a failure.
 */
export async function listPages(
  request: PageRequest,
): Promise<{ rows: PageAdminRow[]; total: number }> {
  try {
    const response = (await api.get<PageAdminRow[]>("/content/admin/pages/", {
      params: toQuery(listParams(request)),
    })) as ApiResponse<PageAdminRow[]>;
    const rows = response.data ?? [];
    return { rows, total: response.meta?.count ?? rows.length };
  } catch (error) {
    const status =
      policyPagesErrorCode(error) === "NOT_FOUND" ? 404 : undefined;
    if (isPageOutOfRange(status, request.page)) return { rows: [], total: 0 };
    throw error;
  }
}

/** `GET /content/admin/pages/<id>/` — also how an unpublished page is previewed. `NOT_FOUND`. */
export async function getPage(id: string): Promise<PageAdmin> {
  const { data } = await api.get<PageAdmin>(`/content/admin/pages/${id}/`);
  return data;
}

/**
 * `POST /content/admin/pages/` → **201**. `VALIDATION_ERROR`,
 * `CONTENT_PAGE_BODY_UNSAFE` (400, `details.body`), `CONTENT_PAGE_SLUG_TAKEN` (409).
 */
export async function createPage(payload: PageCreate): Promise<PageAdmin> {
  const { data } = await api.post<PageAdmin>("/content/admin/pages/", payload);
  return data;
}

/**
 * `PATCH /content/admin/pages/<id>/`. `null` is refused on every field — clear
 * a text with `""`. Same error codes as create, plus `NOT_FOUND`.
 */
export async function updatePage(
  id: string,
  payload: PageUpdate,
): Promise<PageAdmin> {
  const { data } = await api.patch<PageAdmin>(
    `/content/admin/pages/${id}/`,
    payload,
  );
  return data;
}

/**
 * Publish / unpublish is `PATCH { is_published }` — live at once, off at once
 * (cached ≤ 60 s). Never touches `last_updated_at`.
 */
export async function setPagePublished(
  id: string,
  isPublished: boolean,
): Promise<PageAdmin> {
  return updatePage(id, { is_published: isPublished });
}

/**
 * `DELETE /content/admin/pages/<id>/` — 200, `data: {}`, `"Deleted."`.
 * Permanent; the slug is immediately reusable. `NOT_FOUND` if already gone.
 */
export async function removePage(id: string): Promise<void> {
  await api.delete(`/content/admin/pages/${id}/`);
}
