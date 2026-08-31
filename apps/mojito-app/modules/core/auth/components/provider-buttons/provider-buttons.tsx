"use client";

import { Button, Stack } from "@peppermint/ui";
import { AppleLogoIcon, GoogleLogoIcon } from "@peppermint/ui/icons";
import type { Icon } from "@peppermint/ui/icons";

import { PROVIDER_LABELS } from "../../auth.constants";
import type { AuthProvider } from "../../auth.types";
import type { ProviderButtonsProps } from "./provider-buttons.types";

/** Matches the credential fields below, so the whole column is one target size. */
const CONTROL_SIZE = "md";

/**
 * The glyph each provider is recognised by.
 *
 * A `Record` over the union rather than a lookup with a fallback: adding a
 * provider to `AuthProvider` is then a type error here, instead of a button that
 * silently ships without a mark.
 */
const PROVIDER_ICONS: Record<AuthProvider, Icon> = {
  apple: AppleLogoIcon,
  google: GoogleLogoIcon,
};

/**
 * The identity-provider block, above the credential form.
 *
 * ## Why above the fields
 *
 * It is the shorter path for anyone it applies to — one press against a
 * username, a password, and a submit. Putting the shorter path second means
 * everyone reads the longer one first and some people fill it before noticing
 * they did not have to.
 *
 * ## Why `default`, not `filled`
 *
 * These are alternatives, and the page already has a primary action: "Sign in"
 * under the fields. Three filled buttons in one column is three page-level
 * anchors competing, and the eye resolves that by picking the topmost — which
 * would make "Sign in with Google" the default act for people who do not have a
 * Google identity (.claude/DESIGN.md §1.1). Quiet buttons here, one loud one
 * below.
 *
 * ## Why the icons are not the providers' own logos
 *
 * Phosphor draws these as monochrome single-path marks in `currentColor`, not in
 * Google's four colours or Apple's exact silhouette. That is the repo's icon
 * rule holding: one library, one weight, one colour behaviour. If either
 * provider's brand guidelines become contractually binding on this product, the
 * answer is a shipped asset — not a second icon library.
 *
 * ### Output contract
 *
 * Loading is the pressed button's own spinner, and only the pressed one.
 * Request-failed belongs to the screen — the refusal alert above the fields —
 * because a provider failure and a password failure land in the same place and
 * should read the same way. Everything else is N/A: this component reads
 * nothing and owns no record.
 */
export function ProviderButtons({
  disabled,
  onSelect,
  pending,
  providers,
}: ProviderButtonsProps) {
  return (
    <Stack gap="sm">
      {providers.map((provider) => {
        const ProviderIcon = PROVIDER_ICONS[provider];
        const isPending = pending === provider;

        return (
          <Button
            // Every provider button is disabled while any one of them is in
            // flight, and while the credential form is submitting. Two sign-ins
            // racing to write one session is not a state worth having.
            disabled={disabled || (Boolean(pending) && !isPending)}
            fullWidth
            key={provider}
            leftSection={<ProviderIcon aria-hidden size={18} />}
            loading={isPending}
            onClick={() => onSelect(provider)}
            size={CONTROL_SIZE}
            type="button"
            variant="default"
          >
            Continue with {PROVIDER_LABELS[provider]}
          </Button>
        );
      })}
    </Stack>
  );
}
