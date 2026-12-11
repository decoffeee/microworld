import { api } from "@/lib/api";
import type { ApiResponse } from "@/lib/api";
import {
  isPageOutOfRange,
  listParams,
  toQuery,
  type PageRequest,
} from "@/lib/pagination";

import {
  CAMPAIGN_ITEMS_PAGE_SIZE,
  CAMPAIGN_SEARCH_MAX,
  CAMPAIGN_STATES,
  campaignsErrorCode,
} from "./campaigns.constants";
import type {
  CampaignAdmin,
  CampaignCreatePayload,
  CampaignItem,
  CampaignItemCreatePayload,
  CampaignItemUpdatePayload,
  CampaignUpdatePayload,
} from "./campaigns.types";

/**
 * Campaigns' API layer — `promotions.md` §Endpoints, nine of them.
 *
 * Every function's docblock names its method, path and error codes; the codes
 * especially, since nothing in a body reveals them.
 *
 * ## Two mappings this layer owns
 *
 * 1. **Filters are cleaned, not forwarded.** `?state=` accepts four values and
 *    `?q=` is capped at 100 characters; anything else is a `VALIDATION_ERROR`,
 *    so an empty search or an unknown state never reaches the wire.
 * 2. **The out-of-range-page 404** (`inventory` §9, same paginator) becomes an
 *    empty page, via `isPageOutOfRange` — never an error screen.
 */

const CAMPAIGNS = "/promotions/admin/campaigns/";

function itemsPath(campaignId: string): string {
  return `${CAMPAIGNS}${campaignId}/items/`;
}

/** Only the filters the server understands, in the shape it accepts. */
function cleanFilters(
  filters: Record<string, unknown> | undefined,
): Record<string, string> {
  const clean: Record<string, string> = {};
  const state = filters?.state;
  if (
    typeof state === "string" &&
    CAMPAIGN_STATES.some((known) => known === state)
  ) {
    clean.state = state;
  }
  const q = filters?.q;
  if (typeof q === "string" && q.trim() !== "") {
    clean.q = q.trim().slice(0, CAMPAIGN_SEARCH_MAX);
  }
  return clean;
}

function errorStatus(error: unknown): number | undefined {
  return campaignsErrorCode(error) === "NOT_FOUND" ? 404 : undefined;
}

/**
 * `GET /promotions/admin/campaigns/` — paginated, `starts_at` newest first.
 * `request.filters.state` / `.q`. **No `ordering` param exists.**
 */
export async function listCampaigns(
  request: PageRequest,
): Promise<{ rows: CampaignAdmin[]; total: number }> {
  try {
    const response = (await api.get<CampaignAdmin[]>(CAMPAIGNS, {
      params: toQuery(
        listParams({ ...request, filters: cleanFilters(request.filters) }),
      ),
    })) as ApiResponse<CampaignAdmin[]>;
    const rows = response.data ?? [];
    return { rows, total: response.meta?.count ?? rows.length };
  } catch (error) {
    if (isPageOutOfRange(errorStatus(error), request.page)) {
      return { rows: [], total: 0 };
    }
    throw error;
  }
}

/** `GET /promotions/admin/campaigns/<id>/`. `NOT_FOUND` when deleted. */
export async function getCampaign(id: string): Promise<CampaignAdmin> {
  const { data } = await api.get<CampaignAdmin>(`${CAMPAIGNS}${id}/`);
  return data;
}

/**
 * `POST /promotions/admin/campaigns/` → **201**. `is_published` is never sent:
 * a campaign is published from its detail, after its deals are in.
 * `PROMOTIONS_CAMPAIGN_CODE_TAKEN` (409), `…_WINDOW_INVALID`, `VALIDATION_ERROR`.
 */
export async function createCampaign(
  payload: CampaignCreatePayload,
): Promise<CampaignAdmin> {
  const { data } = await api.post<CampaignAdmin>(CAMPAIGNS, payload);
  return data;
}

/**
 * `PATCH /promotions/admin/campaigns/<id>/` — any subset, also the publish
 * switch (`{ is_published }`). Omit `code` once `first_published_at` is set.
 * Publishing and window moves run the overlap check:
 * `PROMOTIONS_CAMPAIGN_OVERLAP` (409), `details.overlaps: string[]`.
 */
export async function updateCampaign(
  id: string,
  payload: CampaignUpdatePayload,
): Promise<CampaignAdmin> {
  const { data } = await api.patch<CampaignAdmin>(
    `${CAMPAIGNS}${id}/`,
    payload,
  );
  return data;
}

/**
 * `PATCH /promotions/admin/campaigns/<id>/` — **multipart**, the banner only.
 * No `Content-Type` is set by hand: the boundary comes with the `FormData`
 * body. JPEG/PNG/WEBP ≤ 5 MB, checked by decoding; a refusal is
 * `VALIDATION_ERROR` keyed `image`. The old file is deleted on replace.
 */
export async function uploadCampaignImage(
  id: string,
  file: File,
): Promise<CampaignAdmin> {
  const form = new FormData();
  form.append("image", file);
  const { data } = await api.patch<CampaignAdmin>(`${CAMPAIGNS}${id}/`, form);
  return data;
}

/** `PATCH …/<id>/` with `{ image: null }` — the file is deleted. */
export async function removeCampaignImage(id: string): Promise<CampaignAdmin> {
  const { data } = await api.patch<CampaignAdmin>(`${CAMPAIGNS}${id}/`, {
    image: null,
  });
  return data;
}

/**
 * `DELETE /promotions/admin/campaigns/<id>/` — 200 `{}`. Never-published only;
 * items go with it. `PROMOTIONS_CAMPAIGN_DELETE_BLOCKED` (409).
 */
export async function removeCampaign(id: string): Promise<void> {
  await api.delete(`${CAMPAIGNS}${id}/`);
}

/**
 * `GET /promotions/admin/campaigns/<id>/items/` — paginated, order added.
 * Asks for 100 a page; campaigns are small.
 */
export async function listCampaignItems(
  campaignId: string,
  request: PageRequest = {},
): Promise<{ rows: CampaignItem[]; total: number }> {
  try {
    const response = (await api.get<CampaignItem[]>(itemsPath(campaignId), {
      params: toQuery(
        listParams({ pageSize: CAMPAIGN_ITEMS_PAGE_SIZE, ...request }),
      ),
    })) as ApiResponse<CampaignItem[]>;
    const rows = response.data ?? [];
    return { rows, total: response.meta?.count ?? rows.length };
  } catch (error) {
    if (isPageOutOfRange(errorStatus(error), request.page)) {
      return { rows: [], total: 0 };
    }
    throw error;
  }
}

/**
 * `POST …/<id>/items/` → **201**. `PROMOTIONS_ITEM_VARIANT_INVALID` (400),
 * `…_PRICE_INVALID` (400), `…_DUPLICATE` (409), and on a published campaign
 * `PROMOTIONS_CAMPAIGN_OVERLAP` (409).
 */
export async function createCampaignItem(
  campaignId: string,
  payload: CampaignItemCreatePayload,
): Promise<CampaignItem> {
  const { data } = await api.post<CampaignItem>(itemsPath(campaignId), payload);
  return data;
}

/**
 * `PATCH …/<id>/items/<item_id>/` — the price only; the variant cannot change.
 * `PROMOTIONS_ITEM_PRICE_INVALID` (400). Runs no overlap check.
 */
export async function updateCampaignItem(
  campaignId: string,
  itemId: string,
  payload: CampaignItemUpdatePayload,
): Promise<CampaignItem> {
  const { data } = await api.patch<CampaignItem>(
    `${itemsPath(campaignId)}${itemId}/`,
    payload,
  );
  return data;
}

/** `DELETE …/<id>/items/<item_id>/` — always allowed; ends that deal at once. */
export async function removeCampaignItem(
  campaignId: string,
  itemId: string,
): Promise<void> {
  await api.delete(`${itemsPath(campaignId)}${itemId}/`);
}
