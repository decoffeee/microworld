import { api } from "@/lib/api";
import type { ApiResponse } from "@/lib/api";
import {
  MAX_PAGE_SIZE,
  isPageOutOfRange,
  listParams,
  toQuery,
} from "@/lib/pagination";

import { collectionsErrorStatus } from "./collections.constants";
import type {
  CollectionAdmin,
  CollectionCreatePayload,
  CollectionImageField,
  CollectionItem,
  CollectionListRequest,
  CollectionListResult,
  CollectionUpdatePayload,
} from "./collections.types";

/**
 * Collections' API layer — `docs/api-contracts/content.md` → Collections,
 * Collection items. Every docblock names its method, path and error codes.
 *
 * Not here: a collection's product grid (it is inventory's public listing) and
 * the image bytes (`AuthedImage` fetches those).
 */

const BASE = "/content/admin/collections";

/** `?q=` over 100 characters is a 400; the search box is capped, this is the backstop. */
const Q_MAX = 100;

/**
 * `GET /content/admin/collections/` — paginated, ordered by `position` → card
 * title → slug. `?q=` matches card title, label and slug. No status filter and
 * no `ordering` exist, so tabs filter client-side.
 *
 * A page past the end is `NOT_FOUND` — absorbed here into an empty page.
 * The overview and the command palette call this with a `q`.
 */
export async function listCollections(
  request: CollectionListRequest,
): Promise<CollectionListResult> {
  const q = request.q?.trim().slice(0, Q_MAX);
  try {
    const response = (await api.get<CollectionAdmin[]>(`${BASE}/`, {
      params: toQuery(
        listParams({
          ...request,
          filters: { ...request.filters, q: q || undefined },
        }),
      ),
    })) as ApiResponse<CollectionAdmin[]>;
    const rows = response.data ?? [];
    return { rows, total: response.meta?.count ?? rows.length };
  } catch (error) {
    if (isPageOutOfRange(collectionsErrorStatus(error), request.page)) {
      return { rows: [], total: 0 };
    }
    throw error;
  }
}

/**
 * Every collection, in server order — what the ↑/↓ buttons plan against.
 * There is no unpaginated list, so this walks the pages (100 each).
 */
export async function listAllCollections(): Promise<CollectionListResult> {
  const first = await listCollections({ page: 1, pageSize: MAX_PAGE_SIZE });
  const rows = [...first.rows];
  for (let page = 2; rows.length < first.total; page += 1) {
    const next = await listCollections({ page, pageSize: MAX_PAGE_SIZE });
    if (next.rows.length === 0) break;
    rows.push(...next.rows);
  }
  return { rows, total: first.total };
}

/** `GET /content/admin/collections/<id>/`. A malformed id is `NOT_FOUND`. */
export async function getCollection(id: string): Promise<CollectionAdmin> {
  const { data } = await api.get<CollectionAdmin>(`${BASE}/${id}/`);
  return data;
}

/**
 * `POST /content/admin/collections/` → 201, JSON. Created unpublished at
 * position 0 with no products or images — those come from the view page.
 * `409 CONTENT_COLLECTION_SLUG_TAKEN`, `400 VALIDATION_ERROR`.
 */
export async function createCollection(
  payload: CollectionCreatePayload,
): Promise<CollectionAdmin> {
  const { data } = await api.post<CollectionAdmin>(`${BASE}/`, payload);
  return data;
}

/**
 * `PATCH /content/admin/collections/<id>/` — JSON. Any field subset; a no-op
 * saves nothing. `null` is a 400 on everything except `shows_from` and
 * `shows_until`. Saving the collection's own fields changes both image URLs.
 * `409 CONTENT_COLLECTION_SLUG_TAKEN`, `400 CONTENT_COLLECTION_WINDOW_INVALID`.
 */
export async function updateCollection(
  id: string,
  payload: CollectionUpdatePayload,
): Promise<CollectionAdmin> {
  const { data } = await api.patch<CollectionAdmin>(`${BASE}/${id}/`, payload);
  return data;
}

/** `DELETE /content/admin/collections/<id>/` — 200, permanent; items and images go too. */
export async function removeCollection(id: string): Promise<void> {
  await api.delete(`${BASE}/${id}/`);
}

// ─── Images ──────────────────────────────────────────────────────────────────

/**
 * `PATCH /content/admin/collections/<id>/` — multipart, **one file per
 * request** (two is `BAD_REQUEST`, nothing saved). No `Content-Type` header is
 * set by hand: the boundary comes with the `FormData` body.
 *
 * A wrong type or size is `VALIDATION_ERROR` keyed by the field sent
 * (`header_image`), never `header_image_url`.
 */
export async function uploadCollectionImage(
  id: string,
  field: CollectionImageField,
  file: File,
): Promise<CollectionAdmin> {
  const form = new FormData();
  form.append(field, file);
  const { data } = await api.patch<CollectionAdmin>(`${BASE}/${id}/`, form);
  return data;
}

/** `PATCH …/<id>/` with JSON `{ <field>: null }` — clears the image, deletes the file. */
export async function removeCollectionImage(
  id: string,
  field: CollectionImageField,
): Promise<CollectionAdmin> {
  const { data } = await api.patch<CollectionAdmin>(`${BASE}/${id}/`, {
    [field]: null,
  });
  return data;
}

// ─── Items ───────────────────────────────────────────────────────────────────

/** `GET …/<id>/items/` — **unpaginated**, ≤ 200, by position. */
export async function listCollectionItems(
  id: string,
): Promise<CollectionItem[]> {
  const { data } = await api.get<CollectionItem[]>(`${BASE}/${id}/items/`);
  return data;
}

/**
 * `POST …/<id>/items/ { product }` → 201, appended, any product status.
 * `409 CONTENT_COLLECTION_ITEM_DUPLICATE`, `400 …_ITEM_PRODUCT_INVALID`,
 * `400 …_ITEMS_FULL` (hard cap 200, checked under a lock).
 */
export async function addCollectionItem(
  id: string,
  product: string,
): Promise<CollectionItem> {
  const { data } = await api.post<CollectionItem>(`${BASE}/${id}/items/`, {
    product,
  });
  return data;
}

/** `DELETE …/<id>/items/<item>/` — the **item's** id, not the product's. Leaves a position gap. */
export async function removeCollectionItem(
  id: string,
  itemId: string,
): Promise<void> {
  await api.delete(`${BASE}/${id}/items/${itemId}/`);
}

/**
 * `PUT …/<id>/items/order/ { items }` — **every** item id exactly once, in the
 * new order, in one request. Answers the renumbered list.
 * `400 CONTENT_COLLECTION_ORDER_INVALID` when another admin added or removed
 * one meanwhile (the message does not say which).
 */
export async function reorderCollectionItems(
  id: string,
  items: string[],
): Promise<CollectionItem[]> {
  const { data } = await api.put<CollectionItem[]>(
    `${BASE}/${id}/items/order/`,
    { items },
  );
  return data;
}
