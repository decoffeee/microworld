import { api } from "@/lib/api";
import type { ApiResponse } from "@/lib/api";
import { listParams, MAX_PAGE_SIZE, toQuery } from "@/lib/pagination";

import {
  HOME_SECTIONS_PATH,
  PUBLIC_HOME_SECTIONS_PATH,
} from "./home-browse.constants";
import type {
  HomeSectionAdmin,
  HomeSectionListResult,
  HomeSectionPublicRef,
  HomeSectionWrite,
} from "./home-browse.types";

/**
 * The home Browse sections' API layer — `api-contracts/content.md` → Home Browse
 * sections. Five staff endpoints, JSON only, plus the storefront's public read.
 *
 * Not `createResourceApi`, for the hero's reason: its list sends `pageSize`,
 * which this backend ignores. The list asks for the **maximum** page (100), not
 * 12: the cap is checked without a lock, so an overshoot should show rather
 * than hide on page 2.
 */

/** `GET /content/admin/home-sections/` — every section in `position` → `created_at` order. */
export async function listHomeSections(): Promise<HomeSectionListResult> {
  const response = (await api.get<HomeSectionAdmin[]>(HOME_SECTIONS_PATH, {
    params: toQuery(listParams({ pageSize: MAX_PAGE_SIZE })),
  })) as ApiResponse<HomeSectionAdmin[]>;
  const rows = response.data ?? [];
  return { rows, total: response.meta?.count ?? rows.length };
}

/**
 * `POST /content/admin/home-sections/` → **201**. Appends (no `position`).
 * `CONTENT_HOME_SECTION_CATEGORY_TAKEN` (409), `…_CATEGORY_INVALID` and
 * `CONTENT_HOME_SECTIONS_FULL` (400), each under `details.category`.
 */
export async function createHomeSection(
  payload: HomeSectionWrite,
): Promise<HomeSectionAdmin> {
  const { data } = await api.post<HomeSectionAdmin>(
    HOME_SECTIONS_PATH,
    payload,
  );
  return data;
}

/**
 * `PATCH /content/admin/home-sections/<id>/`. Deleting the category in
 * inventory deletes its section, so a PATCH can 404.
 */
export async function updateHomeSection(
  id: string,
  payload: Partial<HomeSectionWrite>,
): Promise<HomeSectionAdmin> {
  const { data } = await api.patch<HomeSectionAdmin>(
    `${HOME_SECTIONS_PATH}${id}/`,
    payload,
  );
  return data;
}

/** `PATCH { is_published }` — Publish / Unpublish from the row menu. */
export function setHomeSectionPublished(
  id: string,
  isPublished: boolean,
): Promise<HomeSectionAdmin> {
  return updateHomeSection(id, { is_published: isPublished });
}

/** `PATCH { position }` — one request per moved section (there is no bulk reorder). */
export async function setHomeSectionPosition(
  id: string,
  position: number,
): Promise<HomeSectionAdmin> {
  const { data } = await api.patch<HomeSectionAdmin>(
    `${HOME_SECTIONS_PATH}${id}/`,
    { position },
  );
  return data;
}

/** `DELETE /content/admin/home-sections/<id>/` → 200, empty `data`. Unpins. */
export async function removeHomeSection(id: string): Promise<void> {
  await api.delete(`${HOME_SECTIONS_PATH}${id}/`);
}

/**
 * `GET /content/public/home-sections/` — the rows the storefront shows now.
 *
 * Read only for the ids: the admin shape cannot say whether a category has a
 * listed product, and a published, visible section without one is silently
 * left out here. A public endpoint ignores whatever token it is sent (core §4),
 * so the staff token the client attaches does no harm. Unpaginated, ≤ 12.
 */
export async function listShownHomeSectionIds(): Promise<Set<string>> {
  // The read answers `Cache-Control: public, max-age=60`, so without a fresh
  // URL the browser could hand back the set from before a write — and the
  // Storefront column would blame "no listed products" on a tab just published.
  // The endpoint ignores unknown params.
  const { data } = await api.get<HomeSectionPublicRef[]>(
    PUBLIC_HOME_SECTIONS_PATH,
    { params: { _: Date.now() } },
  );
  return new Set((data ?? []).map((row) => row.id));
}
