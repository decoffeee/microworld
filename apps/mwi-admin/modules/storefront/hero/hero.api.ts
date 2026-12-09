import { api } from "@/lib/api";
import type { ApiResponse } from "@/lib/api";
import { listParams, MAX_PAGE_SIZE, toQuery } from "@/lib/pagination";

import { HERO_PATH } from "./hero.constants";
import type {
  HeroListResult,
  HeroSlideAdmin,
  HeroSlideWrite,
} from "./hero.types";

/**
 * The hero's API layer — `api-contracts/content.md` → Home hero.
 *
 * Five endpoints, JSON only. Real calls throughout; there is no fixture.
 *
 * ## Why not `createResourceApi`
 *
 * Its list sends `pageSize`, which this backend ignores (the wire name is
 * `page_size` — see `lib/pagination.ts`), so the list goes through `listParams`
 * by hand like every paginated list in the app. The writes are the same plain
 * calls `createResourceApi` would make, plus two single-field PATCHes.
 *
 * ## The list
 *
 * Paginated, but the cap is 20, so one request returns everything. The page size
 * asked for is the **maximum** (100), not 20: the cap is checked without a lock,
 * so a race can overshoot it, and the operator should see an overshoot rather
 * than have it hidden on page 2. Page 1 is never out of range, so the
 * `isPageOutOfRange` handling other lists carry has nothing to do here. There is
 * no `?q=` — the hero list ignores it.
 */

/** `GET /content/admin/hero/` — every slide in `position` → `created_at` order. */
export async function listHeroSlides(): Promise<HeroListResult> {
  const response = (await api.get<HeroSlideAdmin[]>(HERO_PATH, {
    params: toQuery(listParams({ pageSize: MAX_PAGE_SIZE })),
  })) as ApiResponse<HeroSlideAdmin[]>;
  const rows = response.data ?? [];
  return { rows, total: response.meta?.count ?? rows.length };
}

/**
 * `POST /content/admin/hero/` → **201**.
 *
 * Appends (no `position` sent). `CONTENT_HERO_FULL` past 20, `details.product`.
 */
export async function createHeroSlide(
  payload: HeroSlideWrite,
): Promise<HeroSlideAdmin> {
  const { data } = await api.post<HeroSlideAdmin>(HERO_PATH, payload);
  return data;
}

/**
 * `PATCH /content/admin/hero/<id>/`.
 *
 * `null` clears **only** `display_price`, `shows_from` and `shows_until`; it is a
 * 400 on every other field. Deleting the product in inventory deletes its slides,
 * so a PATCH can 404.
 */
export async function updateHeroSlide(
  id: string,
  payload: HeroSlideWrite,
): Promise<HeroSlideAdmin> {
  const { data } = await api.patch<HeroSlideAdmin>(
    `${HERO_PATH}${id}/`,
    payload,
  );
  return data;
}

/** `PATCH { is_published }` — Publish / Unpublish from the row menu. */
export async function setHeroPublished(
  id: string,
  isPublished: boolean,
): Promise<HeroSlideAdmin> {
  const { data } = await api.patch<HeroSlideAdmin>(`${HERO_PATH}${id}/`, {
    is_published: isPublished,
  });
  return data;
}

/** `PATCH { position }` — one request per moved slide (there is no bulk reorder). */
export async function setHeroPosition(
  id: string,
  position: number,
): Promise<HeroSlideAdmin> {
  const { data } = await api.patch<HeroSlideAdmin>(`${HERO_PATH}${id}/`, {
    position,
  });
  return data;
}

/** `DELETE /content/admin/hero/<id>/` → 200, empty `data`. Permanent. */
export async function removeHeroSlide(id: string): Promise<void> {
  await api.delete(`${HERO_PATH}${id}/`);
}
