"use client";

import { useEffect, useState } from "react";

import { Box, Center, Loader, Text } from "@peppermint/ui";
import { ImageIcon } from "@peppermint/ui/icons";

import { api } from "@/lib/api";
import { toApiPath } from "@/lib/media";

import type { AuthedImageProps } from "./AuthedImage.types";

/**
 * An image the browser cannot fetch on its own.
 *
 * ## The problem
 *
 * `inventory` §7, on the media routes: *"an `is_staff` Bearer token **may
 * additionally fetch draft/archived products' images** (admin editor
 * preview)."* That is the whole mechanism by which the product editor can show
 * a photo of something not yet on the storefront.
 *
 * And an `<img src>` **cannot send an `Authorization` header.** The browser
 * issues that request itself, outside the app's Axios instance and outside every
 * interceptor. So a plain `<img>` pointed at a draft product's image gets a 404,
 * and the Images tab — which exists to work on drafts — would show a broken
 * frame for every product anybody is actually editing. Not a corner case: the
 * main path.
 *
 * ## The fix, and why it is a `blob`
 *
 * Fetch the bytes through the configured client, where the bearer token is
 * attached like it is for every other call, then hand the browser an object URL.
 * `URL.createObjectURL` is the only way to get authenticated bytes into an
 * `<img>` without a cookie, and cookies are not this API's auth.
 *
 * The alternatives, and why not:
 *
 * - **A signed or token-bearing query string.** The contract publishes none, and
 *   inventing one would put an access token in a URL — in history, in logs, in a
 *   referrer.
 * - **A Next.js image-optimisation proxy.** It would need the token too, and
 *   §9 says there are **no derivatives** — the route serves the uploaded
 *   original, so there is nothing for an optimiser to do but re-encode bytes it
 *   had to authenticate for anyway.
 * - **Rendering nothing for drafts.** That is what the gap costs: the editor
 *   would show alt text where a photograph should be, on exactly the products
 *   being photographed.
 *
 * ## Why every instance revokes its own URL
 *
 * An object URL holds the blob in memory until it is revoked. A gallery that
 * creates one per image and never releases them leaks the full weight of every
 * image the operator has looked at — and these are **originals up to 5 MB**,
 * with no thumbnails to fall back on (§9). The cleanup runs on unmount *and*
 * whenever `src` changes, which is what makes flipping between products safe.
 *
 * ## Not React Query
 *
 * Deliberately. What is fetched here is a **blob plus an object URL that must be
 * revoked**, and a cache would hold URLs alive past the lifetime of the
 * component that may revoke them — so either the cache leaks or the image
 * breaks. The repo's rule is that *server state* goes through React Query; this
 * is a binary attachment with a manual lifetime, which is the case the rule is
 * not about.
 *
 * ## The URL, and the one retry
 *
 * `src` is the media path **exactly as the API returned it** — root-relative,
 * with `/api/v1` and `?v=` — and `toApiPath` makes it fetchable through the
 * client (whose base URL already ends in `/api/v1`). `width` asks a product
 * image stream for a WebP copy; other streams ignore it.
 *
 * A **stale token on a media stream answers 404, not 401** (`content` and
 * `inventory` digests), so the client's refresh-on-401 never fires and a draft's
 * image would read as missing after 15 minutes. On a 404 this component makes
 * one cheap authenticated call (`GET /auth/me/`) — which refreshes the token if
 * it was stale — and tries the image **once** more. A genuinely missing image
 * costs one extra request; an expired session no longer looks like a deleted
 * file.
 *
 * ### Output contract
 *
 * Loading is a small centred `Loader` inside the frame the image will occupy, so
 * the grid does not reflow when bytes arrive. Request-failed is a labelled
 * placeholder naming the absence — never a broken frame, and never silence.
 * Empty is N/A: an absent `src` is the caller's to not render.
 */
export function AuthedImage({
  src,
  alt,
  size = 72,
  width,
  height,
  fit = "contain",
  productWidth,
  unavailableLabel = "Not available",
}: AuthedImageProps) {
  const path = toApiPath(src, { width: productWidth });
  const frameW = width ?? size;
  const frameH = height ?? size;

  /**
   * The result, **tagged with the request path it belongs to.**
   *
   * One piece of state rather than a `url` and a `failed` flag reset at the top
   * of the effect. Resetting synchronously inside an effect is what the
   * cascading-renders lint rule catches, and it is right to: the reset renders
   * once, then the fetch renders again, for every `src` change.
   *
   * Tagging instead means a stale result is **derived** away — if `loaded.path`
   * is not the current path (`src` plus any `productWidth`), there is simply nothing loaded yet — so changing
   * products shows the loader immediately with no extra render and no effect
   * that writes state on its way in.
   */
  const [loaded, setLoaded] = useState<{
    path: string;
    url?: string;
    failed?: boolean;
  }>();

  const current = loaded?.path === path ? loaded : undefined;

  useEffect(() => {
    let objectUrl: string | undefined;
    let cancelled = false;

    void fetchImage(path)
      .then((response) => {
        if (cancelled) return;
        // The api-client unwraps a JSON envelope; a blob passes through
        // untouched, so `data` is the Blob itself.
        objectUrl = URL.createObjectURL(response.data);
        setLoaded({ path, url: objectUrl });
      })
      .catch(() => {
        if (!cancelled) setLoaded({ path, failed: true });
      });

    return () => {
      cancelled = true;
      // Without this the blob stays in memory for the life of the tab. These
      // are up to 5 MB each and there are no thumbnails.
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path]);

  return (
    <Box
      h={frameH}
      style={{
        border: "1px solid var(--bit-hair)",
        borderRadius: "var(--mantine-radius-sm)",
        overflow: "hidden",
      }}
      w={frameW}
    >
      {current?.url ? (
        /* eslint-disable-next-line @next/next/no-img-element -- an object URL from authenticated bytes; next/image cannot take one, and there are no derivatives to optimise (inventory §9) */
        <img
          alt={alt}
          height={typeof frameH === "number" ? frameH : undefined}
          src={current.url}
          // Contained by default, never cropped: the API serves whatever aspect
          // ratio was uploaded, and cropping a product photo hides the product.
          // `fit="cover"` is for previews of storefront banners, which crop.
          style={{ height: "100%", objectFit: fit, width: "100%" }}
          width={typeof frameW === "number" ? frameW : undefined}
        />
      ) : current?.failed ? (
        <Center h="100%">
          <Box c="dimmed" ta="center">
            <ImageIcon aria-hidden size={18} />
            <Text c="dimmed" fz={9} mt={2}>
              {unavailableLabel}
            </Text>
          </Box>
        </Center>
      ) : (
        <Center h="100%">
          <Loader size="xs" type="dots" />
        </Center>
      )}
    </Box>
  );
}

/** A 404 from a media stream may be a stale token — see the docblock. */
async function fetchImage(path: string) {
  try {
    return await api.get<Blob>(path, { responseType: "blob" });
  } catch (error) {
    if (statusOf(error) !== 404) throw error;
    await api.get("/auth/me/");
    return api.get<Blob>(path, { responseType: "blob" });
  }
}

function statusOf(error: unknown): number | undefined {
  return (error as { response?: { status?: number } } | null)?.response?.status;
}
