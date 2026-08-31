/**
 * Recover the JSON error envelope from a failed `responseType: "blob"` request.
 *
 * The binary endpoints in this app — document downloads, work-attachment
 * downloads, profile photos — must be requested as blobs, and Axios applies
 * `responseType` to the *error* response too. So a failing download rejects
 * with `error.response.data` set to a `Blob` containing the JSON envelope
 * rather than the parsed object, and every `error.response.data.error.code`
 * lookup silently misses.
 *
 * That is not cosmetic. `DOCUMENTS_VERSION_NOT_RELEASED` and
 * `WORK_DOCUMENT_NOT_RETRIEVABLE` are the codes that mean "still being scanned"
 * — a state the UI must render without a retry button. Losing the code
 * downgrades them to a generic failure and invites exactly the retry the
 * contract says will never help.
 *
 * Every blob fetcher wraps its call and rethrows through `rehydrateBlobError`,
 * so the error handlers downstream can read codes the same way they do for
 * ordinary JSON requests.
 */

import type { AxiosError } from "axios";

/**
 * Parse a blob error body back into the envelope shape, in place.
 *
 * Returns the same error object (mutated) so callers can `throw await
 * rehydrateBlobError(error)`. A non-Axios error, a non-blob body, or a body
 * that isn't JSON passes through untouched — a truncated stream or an HTML
 * proxy error page must not become a parse exception that masks the real
 * failure.
 */
export async function rehydrateBlobError(error: unknown): Promise<unknown> {
  const axiosError = error as AxiosError<unknown> | undefined;
  const body = axiosError?.response?.data;

  if (!(body instanceof Blob)) return error;
  // A binary payload is a successful-looking body on a failed status — nothing
  // to recover, and reading it as text would produce garbage.
  if (body.type && !body.type.includes("json")) return error;

  try {
    const text = await body.text();
    if (!text) return error;
    (axiosError as AxiosError<unknown>).response!.data = JSON.parse(text);
  } catch {
    // Leave the original error intact: an unparseable body means the caller
    // falls back to status-based handling, which is still better than throwing
    // a SyntaxError from the error path.
  }
  return error;
}
