import type { ApiClient, ApiResponse } from "@peppermint/api-client";
import { compact } from "@peppermint/utils";

/**
 * Query parameters accepted by `list`.
 *
 * Resource-specific filters go in `filters` rather than as loose extra keys —
 * the bag is flattened into the query string before the request is sent, so
 * `{ filters: { status: "active" } }` becomes `?status=active`.
 */
export interface ListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  /**
   * Sort field, optionally prefixed with `-` for descending. Sent as DRF's
   * `ordering` parameter.
   */
  ordering?: string;
  filters?: Record<string, unknown>;
}

/** A page of rows plus the total the table needs for its pager. */
export interface ListResult<TRow> {
  rows: TRow[];
  /** Remapped from the envelope's `meta.count`. */
  total: number;
}

export interface ResourceApiConfig {
  /** The app's configured Axios instance, from `src/lib/api.ts`. */
  client: ApiClient;
  /** Collection path relative to the client `baseURL`, e.g. `"/grants"`. */
  basePath: string;
}

export interface ResourceApi<TRow, TCreate, TUpdate> {
  list: (params?: ListParams) => Promise<ListResult<TRow>>;
  get: (id: string | number) => Promise<TRow>;
  create: (payload: TCreate) => Promise<TRow>;
  update: (id: string | number, payload: TUpdate) => Promise<TRow>;
  remove: (id: string | number) => Promise<void>;
  /**
   * POSTs to a custom verb on a record — `action("archive")(id, payload)` hits
   * `POST {basePath}/{id}/archive/`.
   */
  action: <TPayload = unknown, TResult = TRow>(
    verb: string,
  ) => (id: string | number, payload?: TPayload) => Promise<TResult>;
}

function joinPath(basePath: string, ...segments: (string | number)[]): string {
  const base = basePath.replace(/\/+$/, "");
  const tail = segments.map((segment) =>
    String(segment).replace(/^\/+|\/+$/g, ""),
  );
  return [base, ...tail].join("/") + "/";
}

/** Flattens `filters` up into the query object and drops null/undefined values. */
function toQuery(params: ListParams): Record<string, unknown> {
  const { filters, ...rest } = params;
  return compact({ ...rest, ...filters });
}

/**
 * Builds a typed CRUD surface over one REST resource.
 *
 * Absorbs the three things every module used to hand-write: the trailing-slash
 * paths, the `meta.count → total` remap, and the DRF `ordering` parameter.
 *
 * ```ts
 * export const grantApi = createResourceApi<Grant, GrantCreate, GrantUpdate>({
 *   client: api,
 *   basePath: "/grants",
 * });
 * ```
 */
export function createResourceApi<
  TRow,
  TCreate = TRow,
  TUpdate = Partial<TCreate>,
>(config: ResourceApiConfig): ResourceApi<TRow, TCreate, TUpdate> {
  const { client, basePath } = config;

  return {
    async list(params = {}) {
      const response = (await client.get<TRow[]>(joinPath(basePath), {
        params: toQuery(params),
      })) as ApiResponse<TRow[]>;

      const rows = response.data ?? [];
      return { rows, total: response.meta?.count ?? rows.length };
    },

    async get(id) {
      const response = await client.get<TRow>(joinPath(basePath, id));
      return response.data;
    },

    async create(payload) {
      const response = await client.post<TRow>(joinPath(basePath), payload);
      return response.data;
    },

    async update(id, payload) {
      const response = await client.patch<TRow>(
        joinPath(basePath, id),
        payload,
      );
      return response.data;
    },

    async remove(id) {
      await client.delete(joinPath(basePath, id));
    },

    action<TPayload = unknown, TResult = TRow>(verb: string) {
      return async (
        id: string | number,
        payload?: TPayload,
      ): Promise<TResult> => {
        const response = await client.post<TResult>(
          joinPath(basePath, id, verb),
          payload ?? {},
        );
        return response.data;
      };
    },
  };
}
