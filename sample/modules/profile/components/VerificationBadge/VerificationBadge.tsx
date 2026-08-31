"use client";

import { SealCheckIcon } from "@phosphor-icons/react/dist/csr/SealCheck";
import { WarningIcon } from "@phosphor-icons/react/dist/csr/Warning";

import { StatusPill } from "@/components";
import { tokens } from "@/config/design";
import {
  VERIFICATION_STATUS_LABEL,
  type VerificationStatus,
} from "@/lib/profiles";
import type { VerificationBadgeProps } from "../../Profile.types";

/**
 * Whether a record is a claim or a checked fact.
 *
 * This is the profile's whole point — a directory that cannot tell a
 * self-declared value from one verified against a document is not usable for
 * anything consequential — so the state is carried as **words plus colour plus
 * a leading mark**, never colour alone.
 *
 * All four values are handled, including `partially_verified`, which is legal
 * on an individual record and not just on the profile roll-up.
 */
const TONE: Record<VerificationStatus, { fg: string; bg: string }> = {
  verified: { fg: tokens.green, bg: tokens.greenTint },
  partially_verified: { fg: tokens.blueInk, bg: tokens.blueSoft },
  unverified: { fg: "rgba(0,0,0,0.55)", bg: "rgba(0,0,0,0.05)" },
  disputed: { fg: tokens.accentDark, bg: tokens.accentSoft },
};

export function VerificationBadge({
  status,
  compact = false,
}: VerificationBadgeProps) {
  const value = status as VerificationStatus;
  const tone = TONE[value] ?? TONE.unverified;
  const label = VERIFICATION_STATUS_LABEL[value] ?? status;

  return (
    <StatusPill fg={tone.fg} bg={tone.bg} fz={compact ? "9px" : "10px"}>
      {value === "verified" ? (
        <SealCheckIcon size={11} weight="fill" aria-hidden />
      ) : null}
      {value === "disputed" ? <WarningIcon size={11} aria-hidden /> : null}
      {label}
    </StatusPill>
  );
}
