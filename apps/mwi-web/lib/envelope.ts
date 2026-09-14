/**
 * The project response envelope.
 *
 * Every `/api/v1/` response — success or failure — is wrapped. The resource is
 * always under `data`, never at the top level, and `meta` is always present
 * (`{}` when there is nothing to report). `core-INTEGRATION.md` §3 is the source.
 *
 * `lib/api.ts` unwraps this once so no module ever sees an envelope; these types
 * exist for that interceptor and for the fixtures that reproduce it.
 */

/** Page metadata. Lives in `meta`, never alongside the rows. */
export interface PageMeta {
  count: number;
  page: number;
  /**
   * The page size the server actually used. A requested `page_size` above 100 is
   * **clamped, not rejected** — `?page_size=500` returns 100 rows and a 200. Never
   * infer the size you asked for from a successful response; read this.
   */
  page_size: number;
  /** Absolute URLs including scheme and host, or `null`. */
  next: string | null;
  previous: string | null;
}

/**
 * `meta` is an open bag. Pagination keys appear on paginated endpoints; individual
 * endpoints add their own (`facets` on the product listing, `rating` on the public
 * review list), so this is deliberately not a closed shape.
 */
export type ResponseMeta = Partial<PageMeta> & Record<string, unknown>;

export interface SuccessEnvelope<T> {
  success: true;
  /** Informative, often an empty string. Never branch on it. */
  message: string;
  data: T;
  meta: ResponseMeta;
}

export interface ErrorEnvelopeBody {
  /**
   * `APP_RESOURCE_REASON` in upper snake case. **Stable — part of the contract.**
   * This is the only field worth branching on.
   */
  code: string;
  /** Informative, never contractual. Safe to show only as a last-resort fallback. */
  message: string;
  /**
   * **Always present**, `{}` when there are no field-level errors.
   *
   * Deliberately an open map of `unknown`, not `Record<string, string[]>`:
   * `core-INTEGRATION.md` §3 states the field-name-to-messages shape is the common
   * case and *not* a guarantee — an app may put a richer value under a key when a
   * list of strings could not carry what the client needs to act on (e.g. orders'
   * `details.current_total`). Narrow per code in `lib/errors.ts`.
   */
  details: Record<string, unknown>;
}

export interface ErrorEnvelope {
  success: false;
  error: ErrorEnvelopeBody;
  meta: ResponseMeta;
}

export type Envelope<T> = SuccessEnvelope<T> | ErrorEnvelope;

/**
 * A paginated payload as this app consumes it: the rows, plus the `meta` the rows
 * arrived with.
 *
 * **`data` is the bare array — it is NOT nested under a `results` key.** This is
 * the single most common integration mistake against this backend, because DRF's
 * own default paginator does nest. Page metadata is in `meta`.
 */
export interface Paginated<T> {
  rows: T[];
  meta: ResponseMeta;
}

/** Narrows an unknown body to the error envelope. */
export function isErrorEnvelope(body: unknown): body is ErrorEnvelope {
  if (typeof body !== "object" || body === null) return false;
  const candidate = body as Partial<ErrorEnvelope>;
  return (
    candidate.success === false &&
    typeof candidate.error === "object" &&
    candidate.error !== null &&
    typeof candidate.error.code === "string"
  );
}

/** Narrows an unknown body to the success envelope. */
export function isSuccessEnvelope(
  body: unknown,
): body is SuccessEnvelope<unknown> {
  if (typeof body !== "object" || body === null) return false;
  const candidate = body as Partial<SuccessEnvelope<unknown>>;
  return candidate.success === true && "data" in candidate;
}
