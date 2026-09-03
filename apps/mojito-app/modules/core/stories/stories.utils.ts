/**
 * A 404 from a story or item endpoint, told apart from a request that failed.
 *
 * They need different pages: a story that does not exist is answered with a way
 * back to the list, while a request that failed is answered with a retry. An
 * error that is neither is treated as the failure, because offering "try again"
 * on something that will never exist is the worse mistake.
 */
export function isNotFound(error: unknown): boolean {
  if (typeof error === "object" && error !== null && "status" in error) {
    if ((error as { status?: number }).status === 404) return true;
  }
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof (error as { response?: { status?: number } }).response?.status ===
      "number"
  ) {
    return (error as { response: { status: number } }).response.status === 404;
  }
  return error instanceof Error && error.message.startsWith("NOT_FOUND");
}
