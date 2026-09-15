"use client";

import { useEffect, useState } from "react";

import { Box, Center, Loader, Text } from "@peppermint/ui";
import { ImageIcon } from "@peppermint/ui/icons";

import { api } from "@/lib/api";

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
  size,
  unavailableLabel = "Not available",
}: AuthedImageProps) {
  /**
   * The result, **tagged with the `src` it belongs to.**
   *
   * One piece of state rather than a `url` and a `failed` flag reset at the top
   * of the effect. Resetting synchronously inside an effect is what the
   * cascading-renders lint rule catches, and it is right to: the reset renders
   * once, then the fetch renders again, for every `src` change.
   *
   * Tagging instead means a stale result is **derived** away — if `loaded.src`
   * is not the current `src`, there is simply nothing loaded yet — so changing
   * products shows the loader immediately with no extra render and no effect
   * that writes state on its way in.
   */
  const [loaded, setLoaded] = useState<{
    src: string;
    url?: string;
    failed?: boolean;
  }>();

  const current = loaded?.src === src ? loaded : undefined;

  useEffect(() => {
    let objectUrl: string | undefined;
    let cancelled = false;

    void api
      .get<Blob>(src, { responseType: "blob" })
      .then((response) => {
        if (cancelled) return;
        // The api-client unwraps a JSON envelope; a blob passes through
        // untouched, so `data` is the Blob itself.
        objectUrl = URL.createObjectURL(response.data);
        setLoaded({ src, url: objectUrl });
      })
      .catch(() => {
        if (!cancelled) setLoaded({ src, failed: true });
      });

    return () => {
      cancelled = true;
      // Without this the blob stays in memory for the life of the tab. These
      // are up to 5 MB each and there are no thumbnails.
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  return (
    <Box
      h={size}
      style={{
        border: "1px solid var(--bit-hair)",
        borderRadius: "var(--mantine-radius-sm)",
        overflow: "hidden",
      }}
      w={size}
    >
      {current?.url ? (
        /* eslint-disable-next-line @next/next/no-img-element -- an object URL from authenticated bytes; next/image cannot take one, and there are no derivatives to optimise (inventory §9) */
        <img
          alt={alt}
          height={size}
          src={current.url}
          // Contained, never cropped: the API serves whatever aspect ratio was
          // uploaded, and cropping a product photo hides the product.
          style={{ height: "100%", objectFit: "contain", width: "100%" }}
          width={size}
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
