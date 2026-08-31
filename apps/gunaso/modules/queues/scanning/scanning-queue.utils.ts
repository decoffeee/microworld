/**
 * `sizeBytes` arrives from the API as a **string**, not a number — the same
 * reason `meta.count` and other large/quota-style DRF fields do: a byte count
 * for a real attachment can exceed JS's 53-bit safe-integer ceiling long
 * before it exceeds a 64-bit backend integer, so the serializer sends digits
 * and leaves the parsing to the client. Comparing or formatting it without
 * parsing first (`"1048576" > "999999"` is `false` — this is a **string**
 * comparison) is the bug this file exists to prevent.
 */

/** Parses the API's string byte count. `NaN` on anything unparseable. */
export function parseSizeBytes(sizeBytes: string): number {
  return Number.parseInt(sizeBytes, 10);
}

/**
 * A short, human size — "482 KB", "3.0 MB" — for the File column's caption
 * line. Binary (1024) units, because that is what every OS file browser the
 * operator already uses reports.
 */
export function formatFileSize(sizeBytes: string): string {
  const bytes = parseSizeBytes(sizeBytes);
  if (Number.isNaN(bytes)) return "Unknown size";

  const KB = 1024;
  const MB = KB * 1024;

  if (bytes < KB) return `${bytes} B`;
  if (bytes < MB) return `${Math.round(bytes / KB)} KB`;
  return `${(bytes / MB).toFixed(1)} MB`;
}
