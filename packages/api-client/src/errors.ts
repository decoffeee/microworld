import axios, { type AxiosError } from "axios";

/** Narrows an unknown catch value to an Axios error. */
export function isApiError(error: unknown): error is AxiosError {
  return axios.isAxiosError(error);
}

/** HTTP status of a failed request, or `undefined` for network/abort errors. */
export function getApiErrorStatus(error: unknown): number | undefined {
  return isApiError(error) ? error.response?.status : undefined;
}

/**
 * Best-effort human-readable message for a failed request.
 *
 * Order of preference: `detail` → `message` → the first field-level validation
 * message → the Axios message → a generic fallback. Apps that need different
 * wording register their own resolver via `configureAppMutations` in
 * `@peppermint/admin` rather than editing this.
 */
export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong.",
): string {
  if (!isApiError(error)) {
    return error instanceof Error && error.message ? error.message : fallback;
  }

  const payload = error.response?.data;

  if (typeof payload === "string" && payload.trim()) return payload;

  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;

    for (const key of ["detail", "message", "error"]) {
      const value = record[key];
      if (typeof value === "string" && value.trim()) return value;
    }

    // DRF-style field errors: { email: ["Already registered."] }
    for (const value of Object.values(record)) {
      if (Array.isArray(value)) {
        const first = value.find(
          (item) => typeof item === "string" && item.trim(),
        );
        if (typeof first === "string") return first;
      }
    }
  }

  return error.message || fallback;
}
