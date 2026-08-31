"use client";

/**
 * Profile photo rendering.
 *
 * `ProfilePhoto.image_url` looks like an image src but is not one: it points at
 * `/profiles/{id}/photos/{photoId}/download/`, an authenticated endpoint that
 * 401s without the bearer token. The fix is to fetch the bytes through the app
 * Axios instance (which injects the header and refreshes the token) and hand
 * the component an object URL instead.
 *
 * Everything in the app that shows a face goes through `usePhotoObjectUrl`, so
 * the token fetch, the cache, and the `URL.revokeObjectURL` bookkeeping exist
 * once rather than at every call site.
 *
 * Two authorities gate these bytes: `profiles` decides whether the actor may
 * act on the profile, and `documents` decides separately whether they may
 * retrieve the file. A `documents` refusal is translated to a profiles `404`,
 * so a failure here is indistinguishable from "no photo" — both render the
 * placeholder, neither renders an error.
 */

import { useEffect, useState } from "react";
import { useQuery } from "@peppermint/ui";

import api from "@/lib/api";
import { rehydrateBlobError } from "@/lib/blobError";
import { photoDownloadPath } from "./api";
import { profileKeys } from "./queryKeys";

/**
 * How long a fetched photo stays fresh. Photos change rarely and each refetch
 * is a real byte transfer plus an access event on the document's trail, so this
 * is deliberately long.
 */
const PHOTO_STALE_TIME = 30 * 60 * 1000;

/** Fetch a photo's bytes with the bearer token attached. */
async function fetchPhotoBlob(
  profileId: string,
  photoId: string,
): Promise<Blob> {
  try {
    const { data } = await api.get<Blob>(
      photoDownloadPath(profileId, photoId),
      { responseType: "blob" },
    );
    return data;
  } catch (error) {
    throw await rehydrateBlobError(error);
  }
}

export interface PhotoObjectUrlResult {
  /** An object URL safe to put in `<img src>`, or `null` while unavailable. */
  src: string | null;
  isLoading: boolean;
  /**
   * True when the bytes could not be retrieved — no photo, not yet migrated to
   * the file lake, or `documents` refused. Callers render the placeholder
   * either way and must not distinguish, because the backend deliberately
   * doesn't either.
   */
  isUnavailable: boolean;
}

/**
 * Resolve a photo to a renderable object URL.
 *
 * Pass `null` for either id (or for a photo whose `image_url` is `null`, which
 * means it predates the file lake) and the hook stays idle and reports
 * unavailable — no request is made.
 */
export function usePhotoObjectUrl(
  profileId: string | null | undefined,
  photoId: string | null | undefined,
  options?: { enabled?: boolean },
): PhotoObjectUrlResult {
  const enabled = Boolean(profileId && photoId && options?.enabled !== false);

  const query = useQuery({
    queryKey: profileKeys.photoBytes(profileId ?? "", photoId ?? ""),
    queryFn: () => fetchPhotoBlob(profileId as string, photoId as string),
    enabled,
    staleTime: PHOTO_STALE_TIME,
    // A missing or refused photo is a normal state, not a transient failure —
    // retrying costs a round trip and an access-event row to reach the same
    // placeholder.
    retry: false,
  });

  const blob = query.data ?? null;

  // `URL.createObjectURL` is a side effect, so it cannot happen during render:
  // React may start a render and throw the work away (StrictMode does this
  // deliberately), and a URL created in a discarded render never reaches the
  // cleanup below — pinning its blob in memory for the life of the page. It
  // has to be created in an effect and published to the component, which means
  // one extra render per avatar. That is the cost of not leaking.
  const [entry, setEntry] = useState<{ blob: Blob; url: string } | null>(null);

  useEffect(() => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    // The URL only exists once the effect has run, so there is no render-safe
    // way to derive it — this is the case the rule exists to make deliberate.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEntry({ blob, url });
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  // Guard against the render between a new blob arriving and its effect
  // running, where `entry` still holds the revoked URL of the previous one.
  const src = entry && entry.blob === blob ? entry.url : null;

  return {
    src,
    isLoading: enabled && query.isLoading,
    isUnavailable: !enabled || query.isError,
  };
}

/**
 * Initials for the placeholder, from a display name.
 *
 * Cuts on **grapheme clusters**, not code points. Devanagari names are normal
 * here, and a Devanagari letter is routinely several code points — "क्षमा" is
 * `क` `्` `ष` `म` `ा`, so slicing code points yields "क्", a half-consonant with
 * a dangling virama. `Intl.Segmenter` is the only correct unit; the code-point
 * spread is kept as a fallback for engines without it.
 */
function firstGraphemes(word: string, count: number): string {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter(undefined, {
      granularity: "grapheme",
    });
    return [...segmenter.segment(word)]
      .slice(0, count)
      .map((s) => s.segment)
      .join("");
  }
  return [...word].slice(0, count).join("");
}

export function photoInitials(displayName: string): string {
  const words = displayName.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  if (words.length === 1) return firstGraphemes(words[0], 2);
  return (
    firstGraphemes(words[0], 1) + firstGraphemes(words[words.length - 1], 1)
  );
}
