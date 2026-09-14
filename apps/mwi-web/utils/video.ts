/**
 * Pulls the YouTube id out of any of the shapes a video link arrives in —
 * `watch?v=`, `youtu.be/`, `/embed/` — or out of a bare id.
 *
 * Product data carries a placeholder (`"#"`) until a real unboxing film is
 * attached, so callers fall back to a default when this returns null.
 */
export function youtubeId(url: string | undefined | null) {
  if (!url) return null;

  const trimmed = url.trim();

  /** A bare id: 11 chars of the YouTube alphabet, no slashes. */
  if (/^[\w-]{11}$/.test(trimmed)) return trimmed;

  const match = trimmed.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/,
  );

  return match ? match[1] : null;
}
