import { api } from "@/lib/api";
import type { ApiResponse } from "@/lib/api";
import { isPageOutOfRange } from "@/lib/pagination";

import { FAQ_PAGE_SIZE, FAQ_PATH } from "./faq.constants";
import type {
  FaqAdmin,
  FaqCreate,
  FaqListResult,
  FaqUpdate,
} from "./faq.types";

/**
 * The FAQ's API layer (`api-contracts/content.md` → FAQ).
 *
 * Five endpoints, all `admin/…`, all staff-only:
 * list `GET`, create `POST` (201), read `GET <id>/` (unused — the list rows are
 * complete), update `PATCH <id>/`, delete `DELETE <id>/` (200, `data: {}`).
 *
 * ## The list is read whole
 *
 * The FAQ holds at most 200 items and has no status filter, no `ordering`, and
 * a server-fixed order (`position`, then `created_at`). So the module reads
 * **every** page up front and lets the shell filter, search and sort in the
 * browser. `page_size` is clamped at 100, so that is two requests at the cap —
 * and `listFaq` follows `meta.count`, never assuming the size it asked for.
 */

function statusOf(error: unknown): number | undefined {
  return (error as { response?: { status?: number } } | null)?.response?.status;
}

async function fetchPage(
  page: number,
): Promise<{ rows: FaqAdmin[]; total: number }> {
  const response = (await api.get<FaqAdmin[]>(FAQ_PATH, {
    params: { page, page_size: FAQ_PAGE_SIZE },
  })) as ApiResponse<FaqAdmin[]>;
  const rows = response.data ?? [];
  return { rows, total: response.meta?.count ?? rows.length };
}

/** `GET /content/admin/faq/` — every page, in server order. */
export async function listFaq(): Promise<FaqListResult> {
  const first = await fetchPage(1);
  const rows = [...first.rows];

  // Follow the server's count. An empty page, or the 404 an out-of-range page
  // answers with, ends the walk — a concurrent delete can shorten the list.
  for (let page = 2; rows.length < first.total; page += 1) {
    try {
      const next = await fetchPage(page);
      if (next.rows.length === 0) break;
      rows.push(...next.rows);
    } catch (error) {
      if (isPageOutOfRange(statusOf(error), page)) break;
      throw error;
    }
  }

  return { rows, total: first.total };
}

/** `POST /content/admin/faq/` → **201**. `CONTENT_FAQ_FULL` at the cap. */
export async function createFaq(payload: FaqCreate): Promise<FaqAdmin> {
  const { data } = await api.post<FaqAdmin>(FAQ_PATH, payload);
  return data;
}

/**
 * `PATCH /content/admin/faq/<id>/` → 200.
 *
 * Also the whole of publish / unpublish (`{ is_published }`) and of a reorder
 * (`{ position }`, one request per moved item). `null` is refused on every
 * field; send `""` to clear the topic.
 */
export async function updateFaq(
  id: string,
  payload: FaqUpdate,
): Promise<FaqAdmin> {
  const { data } = await api.patch<FaqAdmin>(`${FAQ_PATH}${id}/`, payload);
  return data;
}

/** `DELETE /content/admin/faq/<id>/` — permanent. */
export async function removeFaq(id: string): Promise<void> {
  await api.delete(`${FAQ_PATH}${id}/`);
}
