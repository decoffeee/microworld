"use client";

import { configureAppMutations } from "@peppermint/admin";
import { AppWrapper } from "@peppermint/ui";

// Boot-time configuration for the API client, imported for its side effect:
// the module configures Axios once, on first import. It also exports
// `getApiErrorMessage`, which the mutation defaults below use.
import { getApiErrorMessage } from "@/lib/api";
// By path, not the barrel — only the error reader and a sentence are needed.
import {
  authErrorCode,
  RATE_LIMIT_REFUSAL,
} from "@/modules/core/auth/auth.constants";

import { DEFAULT_COLOR_SCHEME } from "@/config/theme";
// By its own path, not the barrel: the barrel is read by Server Components and
// this file evaluates Mantine values — see `config/theme/index.ts`.
import { MICROWORLD_THEME } from "@/config/theme/theme.mantine";

import type { AppProvidersProps } from "./app-providers.types";

/**
 * Mutation defaults for the whole app, registered once at import time.
 *
 * `AppProviders` imports this module for exactly this side effect, so the
 * defaults are in place before any module can fire a mutation.
 *
 * ## This is a fallback, not the error handler
 *
 * `core-INTEGRATION.md` §3, verbatim:
 *
 * > **An app may replace a global code with its own — do not write a single
 * > global handler and assume it fires.** Check each app's `INTEGRATION.md` §3
 * > for the codes it actually emits, and branch on `error.code` **per app**
 * > rather than globally.
 *
 * The contract makes good on that warning. `authenticate` returns 403 as
 * `AUTH_INVALID_AUTHORITY` and `AUTH_MFA_MANDATORY` rather than as a bare
 * `PERMISSION_DENIED`, and it answers an out-of-authority *target* with a 404
 * `AUTH_USER_NOT_FOUND` rather than a 403. `inventory` splits its own codes
 * across 400 and 409 by meaning. `audit` has its own
 * `AUDIT_EVENT_NOT_FOUND`. The same status means different things per app, and
 * the same failure carries a different code per app.
 *
 * So what is registered here is only the **last resort**: a readable sentence
 * for a rejection no screen claimed. Everything that matters — an inline field
 * error, a blocking dialog naming what still references a record, a deep link
 * to the tab that blocked a publish — is passed as `errorMessage` at the call
 * site, or handled in the mutation's own `onError`, by code, by the module that
 * knows what the code means.
 *
 * Each domain's codes are tabulated in its digest under **Error codes**
 * (`docs/api-contracts/<domain>.md`).
 *
 * `getApiErrorMessage` resolves the envelope's `error.message`, which
 * `core-INTEGRATION.md` §3 calls *"informative, never contractual"*. Fine for a
 * fallback; never the basis of a branch.
 */
configureAppMutations({
  // `RATE_LIMIT_EXCEEDED` (429) is the one global code worth its own words:
  // the server's message names a bucket, not what to do. `BAD_REQUEST`,
  // `MALFORMED_REQUEST` and `UNSUPPORTED_MEDIA_TYPE` fall through to the
  // server's own message.
  getErrorMessage: (error) =>
    authErrorCode(error) === "RATE_LIMIT_EXCEEDED"
      ? RATE_LIMIT_REFUSAL
      : getApiErrorMessage(error),
  errorTitle: "Couldn't complete that",
  successTitle: "Done",
});

/**
 * The `"use client"` boundary for the whole app.
 *
 * `theme` is Microworld's override — the monochrome ramp, the one red, pill
 * controls. `AppWrapper` merges it on top of the shared `peppermintTheme` from
 * `@peppermint/ui`, never in place of it, so the type scale and every component
 * default the design system sets still apply underneath.
 */
export function AppProviders({ children }: AppProvidersProps) {
  return (
    <AppWrapper
      defaultColorScheme={DEFAULT_COLOR_SCHEME}
      theme={MICROWORLD_THEME}
    >
      {children}
    </AppWrapper>
  );
}
