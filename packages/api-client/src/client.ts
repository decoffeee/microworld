import axios, {
  type AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";

import type {
  ApiClient,
  ApiClientConfig,
  ApiEnvelope,
  AuthTokens,
} from "./types.js";

/** Marks a request that has already been retried once after a token refresh. */
type RetriableConfig = InternalAxiosRequestConfig & {
  _peppermintRetried?: boolean;
};

function isEnvelope(payload: unknown): payload is ApiEnvelope {
  return (
    typeof payload === "object" &&
    payload !== null &&
    "success" in payload &&
    "data" in payload &&
    typeof (payload as { success: unknown }).success === "boolean"
  );
}

/**
 * Creates the app's single Axios instance.
 *
 * Call this exactly once per app, in `src/lib/api.ts`, and export the returned
 * instance. Components import that instance — never this factory, and never a
 * bare `axios` (see CLAUDE.md "Anti-Patterns").
 *
 * Three behaviours are built in:
 *
 * 1. **Auth header injection** — `getAccessToken()` is read per request, so a
 *    token that changes mid-session is picked up without rebuilding the client.
 * 2. **Envelope unwrap** — `{ success, data, meta }` becomes `response.data`,
 *    with `meta` attached to the response (see `ApiResponse`).
 * 3. **Single-flight 401 refresh** — concurrent 401s share one refresh call,
 *    then each original request is replayed once. Only requests that sent an
 *    auth header are refreshed; any other 401 is rejected as-is.
 */
export function configureApiClient(config: ApiClientConfig): ApiClient {
  const {
    baseURL,
    refreshEndpoint,
    getAccessToken,
    getRefreshToken,
    cookieRefresh = false,
    onTokensRefreshed,
    onAuthFailure,
    authScheme = "Bearer",
    authHeader = "Authorization",
    withCredentials = false,
    timeout = 30_000,
    headers,
    unwrapEnvelope = true,
  } = config;

  const client = axios.create({
    baseURL,
    withCredentials,
    timeout,
    headers: { Accept: "application/json", ...headers },
  });

  client.interceptors.request.use((request) => {
    const token = getAccessToken?.();
    if (token) {
      request.headers.set(authHeader, `${authScheme} ${token}`);
    }
    return request;
  });

  // Shared across concurrent 401s so the refresh endpoint is hit at most once.
  let refreshInFlight: Promise<string> | null = null;

  async function refreshAccessToken(): Promise<string> {
    if (!refreshEndpoint) throw new Error("No refreshEndpoint configured.");

    const refresh = getRefreshToken?.() ?? null;
    if (!refresh && !cookieRefresh) {
      throw new Error("No refresh token available.");
    }

    // A bare instance — the configured client would recurse through this
    // interceptor if the refresh call itself returned 401. With no token held
    // under `cookieRefresh`, the body is empty and the cookie is the credential.
    const response = await axios.post<ApiEnvelope<AuthTokens> | AuthTokens>(
      refreshEndpoint,
      refresh ? { refresh } : {},
      { baseURL, withCredentials, timeout },
    );

    const payload = response.data;
    const tokens = isEnvelope(payload) ? (payload.data as AuthTokens) : payload;

    if (!tokens?.access)
      throw new Error("Refresh response contained no access token.");

    onTokensRefreshed?.(tokens);
    return tokens.access;
  }

  client.interceptors.response.use(
    (response: AxiosResponse) => {
      if (unwrapEnvelope && isEnvelope(response.data)) {
        const { data, meta } = response.data;
        response.data = data;
        Object.assign(response, { meta });
      }
      return response;
    },

    async (error: AxiosError) => {
      const request = error.config as RetriableConfig | undefined;
      const status = error.response?.status;

      // Only a request that carried a credential can have an expired one. A
      // 401 on an unauthenticated call (login, password reset) is that
      // endpoint's own answer — e.g. `AUTH_MFA_REQUIRED` — and must reach the
      // caller unchanged, not trigger a refresh and a sign-out.
      const sentCredential = Boolean(request?.headers?.has(authHeader));

      const canRetry =
        status === 401 &&
        Boolean(refreshEndpoint) &&
        Boolean(request) &&
        sentCredential &&
        !request?._peppermintRetried;

      if (!canRetry || !request) return Promise.reject(error);

      request._peppermintRetried = true;

      try {
        refreshInFlight ??= refreshAccessToken().finally(() => {
          refreshInFlight = null;
        });
        const access = await refreshInFlight;
        request.headers.set(authHeader, `${authScheme} ${access}`);
        return await client.request(request);
      } catch (refreshError) {
        onAuthFailure?.();
        return Promise.reject(refreshError);
      }
    },
  );

  return client;
}
