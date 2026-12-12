import type { AxiosInstance, AxiosResponse } from "axios";

/**
 * The response envelope every Peppermint backend endpoint returns.
 *
 * The client's response interceptor unwraps this, so callers receive `data`
 * directly and read pagination from {@link ApiResponse.meta}.
 */
export interface ApiEnvelope<TData = unknown> {
  success: boolean;
  data: TData;
  meta?: ApiMeta;
}

/** Pagination / cursor metadata carried alongside a list payload. */
export interface ApiMeta {
  /** Total matching rows, ignoring pagination. `createResourceApi` maps this to `total`. */
  count?: number;
  next?: string | null;
  previous?: string | null;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

/**
 * An Axios response after envelope unwrapping: `data` is the payload itself,
 * `meta` is the envelope's metadata when the endpoint sent any.
 */
export type ApiResponse<TData = unknown> = AxiosResponse<TData> & {
  meta?: ApiMeta;
};

/** Tokens returned by the refresh endpoint. */
export interface AuthTokens {
  access: string;
  refresh?: string;
}

export interface ApiClientConfig {
  /** Absolute API root, e.g. `https://api.example.com/v1`. */
  baseURL: string;

  /**
   * Path (relative to `baseURL`) that exchanges a refresh token for a new access
   * token. Omit to disable the 401 refresh flow entirely.
   */
  refreshEndpoint?: string;

  /** Returns the current access token, or `null` when signed out. */
  getAccessToken?: () => string | null;

  /**
   * Returns the current refresh token. Required when `refreshEndpoint` is set,
   * unless `cookieRefresh` lets an HttpOnly cookie carry the credential instead.
   */
  getRefreshToken?: () => string | null;

  /**
   * Refresh with the browser's cookie when no refresh token is held.
   *
   * Some backends keep the refresh credential in an `HttpOnly` cookie and never
   * return it in a body, so the app has no token to send. With `true`, a
   * refresh while `getRefreshToken()` is `null` posts an **empty body** and the
   * cookie carries the credential (needs `withCredentials`). A held token is
   * still sent in the body. Defaults to `false`: no token, no refresh.
   */
  cookieRefresh?: boolean;

  /** Called after a successful refresh so the app can persist the new tokens. */
  onTokensRefreshed?: (tokens: AuthTokens) => void;

  /**
   * Called when authentication is unrecoverable — no refresh token, the refresh
   * call itself failed, or a retried request still returned 401. The app should
   * clear its session and redirect to sign-in here.
   */
  onAuthFailure?: () => void;

  /** Scheme placed before the access token. Defaults to `"Bearer"`. */
  authScheme?: string;

  /** Header carrying the access token. Defaults to `"Authorization"`. */
  authHeader?: string;

  /** Send cookies with cross-origin requests. Defaults to `false`. */
  withCredentials?: boolean;

  /** Request timeout in milliseconds. Defaults to `30_000`. */
  timeout?: number;

  /** Extra headers merged into every request. */
  headers?: Record<string, string>;

  /**
   * Set `false` to receive raw `{ success, data, meta }` envelopes instead of
   * unwrapped payloads. Defaults to `true`.
   */
  unwrapEnvelope?: boolean;
}

/** The configured instance returned by `configureApiClient`. */
export type ApiClient = AxiosInstance;
