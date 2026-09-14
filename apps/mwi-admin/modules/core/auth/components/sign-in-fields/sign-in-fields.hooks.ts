"use client";

import { useEffect } from "react";

import { useFormInstance } from "@peppermint/admin";

import { readRememberedUsername } from "../../auth.storage";
import type { SignInValues } from "../../auth.types";

/**
 * Restores a remembered username into the form after mount.
 *
 * ## Why an effect and not `initial`
 *
 * `localStorage` does not exist on the server, and both auth routes are
 * prerendered static. Reading it during render would send HTML with an empty
 * field and then hydrate a filled one — a mismatch React resolves by discarding
 * and re-rendering, which is exactly the flash this is meant to avoid. Reading
 * after mount is the only point at which the answer exists.
 *
 * This is not `useEffect` fetching. There is no request, no server state, and
 * nothing React Query could own — it is a synchronous read of a browser API that
 * is unavailable until the browser exists.
 *
 * ## Why it checks the field first
 *
 * Between hydration and this effect there is a real, if tiny, window in which
 * somebody can start typing — the username field is `autoFocus`, so the caret is
 * already there. Overwriting what they typed with a stale value would be worse
 * than not remembering at all.
 */
export function useRememberedUsername(onFound: () => void) {
  const { form } = useFormInstance<SignInValues>();

  useEffect(() => {
    const remembered = readRememberedUsername();
    if (!remembered) return;

    onFound();
    if (!form.values.username) form.setFieldValue("username", remembered);
    // Mount only, on purpose: this restores a value once and then gets out of
    // the way. Re-running it on a form change would fight the person typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
