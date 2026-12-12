/**
 * The storefront's single axios instance.
 *
 * This app does **not** use `@peppermint/api-client` (decision #1) — it owns the
 * same responsibilities against a different token issuer. `mwi-admin` talks to
 * `/api/v1/auth/*` (staff); this app talks to `/api/v1/customers/*`. The two
 * issuers' tokens are not interchangeable: each surface rejects the other's with
 * `AUTHENTICATION_FAILED`.
 *
 * Nothing else in the app may import axios. Modules call `api.get` / `api.post`
 * through React Query, never in an event handler.
 *
 * Four things happen here and nowhere else:
 *
 * 1. **Envelope unwrap** — the resource is always under `data`, so callers get the
 *    resource. `meta` is carried alongside for paginated readers.
 * 2. **Bearer injection**, read per request.
 * 3. **Single-flight 401 refresh** — concurrent 401s share one refresh call.
 * 4. **Error normalisation** to `ApiError`, so every `catch` has one shape.
 */

import { cache } from "react";
import axios, {
  AxiosError,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";

import {
  isSuccessEnvelope,
  type Paginated,
  type ResponseMeta,
} from "./envelope";
import { ERROR, toApiError, type ApiError } from "./errors";

/* -------------------------------------------------------------------------- */
/* Base URL                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * No host is published in the contract — `core` §10 says to obtain it from
 * whoever runs the backend, and CORS origins with it. A missing value is a deploy
 * error, so it fails loudly at boot rather than turning every request into a
 * confusing relative-URL 404 against the Next.js server itself.
 */
function resolveBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL;
  if (!raw) {
    throw new Error(
      "NEXT_PUBLIC_API_URL is not set. The storefront cannot reach the API " +
        "without it — see apps/mwi-web/.env.example.",
    );
  }
  return raw.replace(/\/+$/, "");
}

export const API_BASE_URL = resolveBaseUrl();

/* -------------------------------------------------------------------------- */
/* Session access                                                             */
/* -------------------------------------------------------------------------- */

/**
 * The session lives in `stores/auth.ts`, which imports nothing from here — the
 * dependency is injected at app boot so this module stays importable from a
 * plain script (fixtures, tests) with no store attached.
 */
export interface SessionBridge {
  getAccess: () => string | null;
  /** The development body refresh token, or `null` under the cookie transport. */
  getRefresh: () => string | null;
  /** True when there is a session to refresh — in memory or remembered. */
  hasSession: () => boolean;
  setAccess: (access: string, refresh?: string) => void;
  clear: () => void;
}

let session: SessionBridge | null = null;

/** Called once, from the providers component that owns the store. */
export function attachSession(bridge: SessionBridge): void {
  session = bridge;
}

/**
 * Called when the session is beyond saving and the shopper has to sign in again.
 * The router lives in React; this hands control back to it rather than reaching
 * for `window.location` and throwing away the app's state.
 */
type SessionExpiredHandler = () => void;
let onSessionExpired: SessionExpiredHandler | null = null;

export function onSessionLost(handler: SessionExpiredHandler): void {
  onSessionExpired = handler;
}

function loseSession(): void {
  session?.clear();
  onSessionExpired?.();
}

/* -------------------------------------------------------------------------- */
/* The instance                                                               */
/* -------------------------------------------------------------------------- */

/**
 * How long a browser request may wait before it fails as a network error.
 * axios's default is no limit, so an unreachable API held a page on its loading
 * state until the OS gave up on the connection — over a minute, times every
 * retry. With this, an outage reaches the page's error state in seconds.
 */
const CLIENT_TIMEOUT_MS = 10_000;

/**
 * No instance-wide `withCredentials`. Only the four session calls — login,
 * login/verify, refresh, logout — carry cookies (`customers` §3): in staging and
 * production the refresh and device-trust credentials are HttpOnly cookies scoped
 * to `/api/v1/customers/`. Every other read stays a plain CORS request.
 */
export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: CLIENT_TIMEOUT_MS,
});

/**
 * Config for `login/` and `login/verify/`.
 *
 * `withCredentials` so the browser sends and accepts the session cookies.
 * `skipAuthRefresh` because these must never pass through the refresh handler:
 * `CUSTOMERS_OTP_REQUIRED` is itself a 401 (`customers` §8, step 5). Logout is
 * different — it needs a live access token, so it may refresh first.
 */
export const SESSION_CALL: AxiosRequestConfig = {
  withCredentials: true,
  skipAuthRefresh: true,
};

/* -------------------------------------------------------------------------- */
/* Request — bearer injection                                                 */
/* -------------------------------------------------------------------------- */

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  // Read per request. Capturing the token once would keep sending a token that
  // expired fifteen minutes ago, turning every call into a refresh. Public
  // endpoints ignore the header (`core` 1.16.0), and logout needs it.
  const access = session?.getAccess();
  if (access) {
    config.headers.Authorization = `Bearer ${access}`;
  }
  return config;
});

/* -------------------------------------------------------------------------- */
/* Response — envelope unwrap                                                 */
/* -------------------------------------------------------------------------- */

/**
 * `meta` rides on the axios response object rather than being folded into the
 * payload, because `data` on a paginated endpoint is a **bare array** and there is
 * nowhere on an array to put it without lying about the type. `list()` below is
 * what callers use; this keeps the escape hatch honest.
 */
declare module "axios" {
  /*
   * The type parameters must match axios's own declaration **exactly** — defaults
   * included — or tsc rejects the augmentation with TS2428. That is why `any`
   * appears here: it is axios's default, not a choice. None of these parameters
   * are used; only the added `meta` member is.
   */
  /* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, @typescript-eslint/no-empty-object-type */
  export interface AxiosResponse<T = any, D = any, H = {}, P = any> {
    meta?: ResponseMeta;
  }
  export interface AxiosRequestConfig<D = any> {
    /** Never send this request through the 401 refresh handler. */
    skipAuthRefresh?: boolean;
    /** Set after one replay, so a replay that 401s again fails instead of looping. */
    hasRetried?: boolean;
  }
  /* eslint-enable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, @typescript-eslint/no-empty-object-type */
}

api.interceptors.response.use((response: AxiosResponse) => {
  // The media routes return raw bytes with no envelope; so may a proxy. Leave
  // anything that is not the envelope exactly as it arrived.
  if (isSuccessEnvelope(response.data)) {
    response.meta = response.data.meta ?? {};
    response.data = response.data.data;
  }
  return response;
});

/* -------------------------------------------------------------------------- */
/* Response — single-flight 401 refresh                                       */
/* -------------------------------------------------------------------------- */

/**
 * The in-flight refresh, shared by every request that 401s while it runs.
 *
 * Without this, a page that fires four queries on mount would send four refreshes;
 * the first rotates the token and the other three present the now-rotated one,
 * which the backend reads as **reuse and revokes the entire session family**. The
 * shopper is signed out of every device by their own page load. That is why this
 * is single-flight and not merely an optimisation.
 */
let refreshInFlight: Promise<string> | null = null;

/**
 * Whether a failed refresh means the session is over, rather than that the call
 * failed. The refresh endpoint answers **401** for every ending
 * (`CUSTOMERS_REFRESH_INVALID`, `CUSTOMERS_REFRESH_REUSED`,
 * `CUSTOMERS_ACCOUNT_BLOCKED`). A dropped connection, a 5xx, a 429 or a 403 origin
 * refusal leaves the server session — and its cookie — intact, so clearing the
 * local session for one of those would sign the shopper out for good: in cookie
 * mode the `mwi.session` hint is the only way back to it.
 */
export function isSessionEnded(error: ApiError): boolean {
  return error.status === 401;
}

/**
 * `POST /customers/refresh/` returns `{ access, refresh? }` — no profile.
 *
 * Two transports (`customers` §3). Development sends the body token and gets the
 * rotated one back in the body. Staging and production send an **empty body** and
 * the HttpOnly cookie (hence `withCredentials`), and the rotated token comes back
 * as a cookie only — so `refresh` is absent from the response and that is normal.
 *
 * The body token is read **per attempt**, so a retry sends whatever is current
 * then, never a copy captured before the first attempt.
 *
 * It is sent on a **bare axios call**, not through `api`: going through the
 * instance would re-enter this very 401 handler and recurse.
 */
async function postRefresh() {
  const refreshToken = session?.getRefresh() ?? null;
  return axios.post(
    `${API_BASE_URL}/customers/refresh/`,
    refreshToken ? { refresh: refreshToken } : {},
    {
      headers: { "Content-Type": "application/json" },
      withCredentials: true,
    },
  );
}

/**
 * `CUSTOMERS_SESSION_CONFLICT` (409) means another sign-in on this device
 * collided while the session was being issued; the contract says retry once.
 */
async function requestRefresh(): Promise<string> {
  let response;
  try {
    response = await postRefresh();
  } catch (thrown) {
    if (toApiError(thrown).code !== ERROR.CUSTOMERS_SESSION_CONFLICT) {
      throw thrown;
    }
    response = await postRefresh();
  }

  const payload = isSuccessEnvelope(response.data)
    ? response.data.data
    : response.data;
  const pair = payload as { access?: unknown; refresh?: unknown };

  if (typeof pair?.access !== "string") {
    throw new Error("Refresh response did not carry an access token.");
  }

  session?.setAccess(
    pair.access,
    typeof pair.refresh === "string" ? pair.refresh : undefined,
  );
  return pair.access;
}

/**
 * Serialises refreshes **across tabs**. Every tab of this origin shares the
 * refresh cookie (and, in development, the stored token), so two tabs refreshing
 * at once would present the same token twice — and the second is reuse, which
 * revokes the whole session family. With the lock, the second tab's call goes
 * out after the first has rotated, carrying the new cookie or token.
 *
 * Browsers without the Web Locks API keep the in-tab single flight below.
 */
function withRefreshLock(task: () => Promise<string>): Promise<string> {
  if (typeof navigator === "undefined" || !navigator.locks) return task();
  return navigator.locks.request("mwi.customer-refresh", task);
}

function refreshOnce(): Promise<string> {
  refreshInFlight ??= withRefreshLock(requestRefresh).finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

/** Exposed for the boot-time restore in the providers component. */
export function refreshSession(): Promise<string> {
  return refreshOnce();
}

api.interceptors.response.use(undefined, async (error: unknown) => {
  const axiosError = error as AxiosError;
  const config = axiosError.config as InternalAxiosRequestConfig | undefined;
  const status = axiosError.response?.status;
  const normalised = toApiError(error);

  const isAuthFailure =
    status === 401 &&
    (normalised.code === ERROR.AUTHENTICATION_FAILED ||
      normalised.code === ERROR.AUTHENTICATION_REQUIRED);

  if (!isAuthFailure || !config || config.skipAuthRefresh) {
    return Promise.reject(normalised);
  }

  if (!session?.hasSession()) {
    // Never had a session, or it was already cleared. Nothing to refresh — this is
    // an anonymous caller hitting an authenticated endpoint, which is a UI bug
    // rather than an expiry, so do not fire the session-lost handler.
    return Promise.reject(normalised);
  }

  /*
   * The replay already carried a fresh token and was refused anyway: the session
   * is over.
   */
  if (config.hasRetried) {
    loseSession();
    return Promise.reject(normalised);
  }

  /**
   * `AUTHENTICATION_FAILED` carries `details.reason` (`customers` §3). Only
   * `token_not_valid` — an expired or malformed access JWT — is something a
   * refresh can fix. Every other reason (`session_revoked`, `session_expired`,
   * `account_blocked`, …) means the session is over: refreshing would only fail
   * too, so go straight to sign-in.
   *
   * `AUTHENTICATION_REQUIRED` means no token went out — after a reload, before
   * the boot restore has one — so a refresh is exactly what is needed.
   */
  if (
    normalised.code === ERROR.AUTHENTICATION_FAILED &&
    normalised.details.reason !== "token_not_valid"
  ) {
    loseSession();
    return Promise.reject(normalised);
  }

  config.hasRetried = true;

  // A refresh finished after this request went out: replay with its token
  // instead of rotating the refresh credential a second time.
  const current = session.getAccess();
  if (current && config.headers.Authorization !== `Bearer ${current}`) {
    config.headers.Authorization = `Bearer ${current}`;
    return api.request(config);
  }

  try {
    const access = await refreshOnce();
    config.headers.Authorization = `Bearer ${access}`;
    return api.request(config);
  } catch (refreshError) {
    const failure = toApiError(refreshError);
    if (isSessionEnded(failure)) loseSession();
    return Promise.reject(failure);
  }
});

/* -------------------------------------------------------------------------- */
/* Typed helpers                                                              */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* Server reads                                                               */
/* -------------------------------------------------------------------------- */

/**
 * On the server, every read goes through Next's `fetch` instead of axios, so it
 * lands in the Data Cache for 60 seconds — the same window the backend's own
 * `Cache-Control: public, max-age=60` gives every storefront read (`core` §3).
 *
 * That matters more than speed. Server-rendered pages call the API from **one**
 * IP, and `storefront_read` is 120/min **per IP**. Cached, the server's cost is
 * one call per distinct URL per minute however many shoppers load the page; Next
 * caches only 200s, so a 429 or a 5xx is never served from cache. A server read
 * that fails anyway leaves its query out of the hydrated state, and the browser
 * fetches it itself, exactly as before server rendering.
 *
 * Reads only, and never with a token: nothing authenticated renders on the
 * server. `config` is ignored here; no read passes one.
 */
const IS_SERVER = typeof window === "undefined";
const SERVER_READ_REVALIDATE_SECONDS = 60;
/**
 * A slow or unreachable API must not hold the page: past this, the read fails,
 * the page renders without it, and the browser fetches it instead.
 */
const SERVER_READ_TIMEOUT_MS = 2500;

type ServerReadResult<T> = { data: T; meta: ResponseMeta };

async function fetchOnServer<T>(url: string): Promise<ServerReadResult<T>> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${url}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: SERVER_READ_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(SERVER_READ_TIMEOUT_MS),
    });
  } catch (thrown) {
    throw toApiError(thrown);
  }

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    // Shaped like an axios error, so `toApiError` reads it the one way it
    // reads every other failure.
    throw toApiError({
      response: {
        status: response.status,
        data: body,
        headers: { "retry-after": response.headers.get("retry-after") },
      },
    });
  }

  if (isSuccessEnvelope(body)) {
    return { data: body.data as T, meta: body.meta ?? {} };
  }
  return { data: body as T, meta: {} };
}

/**
 * Logged here because nothing else will: a server prefetch swallows its error
 * by design (the browser retries), so without this a slow or down API leaves no
 * trace in the server log. A 404 (an unknown product, an ended collection) and
 * a 400 (a filter in the URL the catalogue does not have) are answers to what
 * was asked, not failures: logging them would bury an outage under crawler
 * noise.
 */
const ANSWERS_NOT_FAILURES: readonly string[] = [
  ERROR.NOT_FOUND,
  ERROR.VALIDATION_ERROR,
];

function logServerReadFailure(url: string, error: ApiError) {
  if (ANSWERS_NOT_FAILURES.includes(error.code)) return;
  console.error(`Server read failed: GET ${url}`, {
    status: error.status,
    code: error.code,
    message: error.message,
  });
}

/**
 * One read per URL per server request. `cache()` keeps the promise — a
 * rejection included — for the rest of the request, so when the metadata, the
 * layout and the page ask for the same failed URL in turn they share one
 * timeout instead of waiting on one each, and the failure is logged once.
 * Outside a render (the sitemap route) it simply reads every time.
 */
const serverReadOncePerRequest = cache(
  async (url: string): Promise<ServerReadResult<unknown>> => {
    try {
      return await fetchOnServer<unknown>(url);
    } catch (thrown) {
      logServerReadFailure(url, thrown as ApiError);
      throw thrown;
    }
  },
);

function serverRead<T>(url: string): Promise<ServerReadResult<T>> {
  return serverReadOncePerRequest(url) as Promise<ServerReadResult<T>>;
}

/** A single resource. The envelope is already unwrapped. */
export async function get<T>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<T> {
  if (IS_SERVER) return (await serverRead<T>(url)).data;
  const response = await api.get<T>(url, config);
  return response.data;
}

/**
 * A paginated list: the bare rows plus the `meta` they arrived with.
 *
 * Callers read `meta.page_size` rather than assuming the size they asked for — a
 * `page_size` above 100 is **clamped, not rejected**, so a 200 is no evidence the
 * request was honoured (`core` §3).
 */
export async function list<T>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<Paginated<T>> {
  if (IS_SERVER) {
    const { data, meta } = await serverRead<T[]>(url);
    return { rows: data ?? [], meta };
  }
  const response = await api.get<T[]>(url, config);
  return { rows: response.data ?? [], meta: response.meta ?? {} };
}

/**
 * An unpaginated list — addresses, wishlist, own reviews, recently viewed,
 * navigation, brands, business hours. `meta` is `{}` on these by contract.
 */
export async function listAll<T>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<T[]> {
  if (IS_SERVER) return (await serverRead<T[]>(url)).data ?? [];
  const response = await api.get<T[]>(url, config);
  return response.data ?? [];
}

export async function post<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const response = await api.post<T>(url, body, config);
  return response.data;
}

export async function patch<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const response = await api.patch<T>(url, body, config);
  return response.data;
}

export async function remove<T>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<T> {
  const response = await api.delete<T>(url, config);
  return response.data;
}

/**
 * An out-of-range `?page=` returns the generic `NOT_FOUND` (404), not an empty
 * page — DRF's paginator behaviour, documented at `inventory` §9. A listing must
 * render "no results" for it, never an error screen, so this wrapper turns that
 * one case into an empty page and lets every other 404 through.
 */
export async function listTolerant<T>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<Paginated<T>> {
  try {
    return await list<T>(url, config);
  } catch (thrown) {
    const apiError = thrown as ApiError;
    if (apiError?.status === 404 && apiError.code === ERROR.NOT_FOUND) {
      return { rows: [], meta: {} };
    }
    throw thrown;
  }
}

/**
 * Query string builder for the storefront listing.
 *
 * Two contract rules are enforced here rather than at each of the dozen call
 * sites:
 *
 * - **A boolean param activates only on `true`/`1`.** Any other value — including
 *   the string `"false"` — *deactivates* the filter rather than inverting it. So a
 *   `false` is omitted entirely; sending it would read as "no filter" and look
 *   like the parameter was ignored.
 * - Empty strings, `null` and `undefined` are omitted, so a cleared text input
 *   does not become `?q=`.
 */
export function buildParams(
  input: Record<
    string,
    string | number | boolean | string[] | undefined | null
  >,
): URLSearchParams {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(input)) {
    if (value === undefined || value === null || value === "") continue;

    if (typeof value === "boolean") {
      if (value) params.set(key, "true");
      continue;
    }

    if (Array.isArray(value)) {
      const present = value.filter((entry) => entry !== "");
      if (present.length > 0) params.set(key, present.join(","));
      continue;
    }

    params.set(key, String(value));
  }

  return params;
}

export default api;
