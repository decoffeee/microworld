"use client";

import { Tooltip } from "@peppermint/ui";
import { CheckCircleIcon } from "@phosphor-icons/react/dist/csr/CheckCircle";
import { ClockIcon } from "@phosphor-icons/react/dist/csr/Clock";
import { ProhibitIcon } from "@phosphor-icons/react/dist/csr/Prohibit";
import { QuestionIcon } from "@phosphor-icons/react/dist/csr/Question";

import { StatusPill } from "@/components";
import { tokens } from "@/config/design";
import type { FileAvailability } from "@/lib/documents";
import type { ScanStateBadgeProps } from "./ScanStateBadge.types";

/**
 * Whether a file's bytes can actually be fetched.
 *
 * A document's record existing says nothing about whether it can be downloaded:
 * images release on upload, everything else is quarantined pending a malware
 * scan that has no completion signal and no upper bound. This states which,
 * as words plus colour plus a leading mark, and carries the explanation in a
 * tooltip rather than making the reader guess.
 *
 * Every state comes from `fileAvailability()` in `@/lib/documents` — nothing
 * here re-derives availability from `scan_state`.
 */
const TONE: Record<FileAvailability, { fg: string; bg: string }> = {
  available: { fg: tokens.green, bg: tokens.greenTint },
  checking: { fg: tokens.blueInk, bg: tokens.blueSoft },
  blocked: { fg: tokens.accentDark, bg: tokens.accentSoft },
  unscannable: { fg: tokens.accentDark, bg: tokens.accentSoft },
  withdrawn: { fg: "rgba(0,0,0,0.55)", bg: "rgba(0,0,0,0.05)" },
  gone: { fg: "rgba(0,0,0,0.55)", bg: "rgba(0,0,0,0.05)" },
  unknown: { fg: "rgba(0,0,0,0.55)", bg: "rgba(0,0,0,0.05)" },
};

function Mark({ state }: { state: FileAvailability }) {
  switch (state) {
    case "available":
      return <CheckCircleIcon size={11} weight="fill" aria-hidden />;
    case "checking":
      return <ClockIcon size={11} aria-hidden />;
    case "blocked":
    case "unscannable":
      return <ProhibitIcon size={11} aria-hidden />;
    default:
      return <QuestionIcon size={11} aria-hidden />;
  }
}

export function ScanStateBadge({
  availability,
  compact = false,
}: ScanStateBadgeProps) {
  const tone = TONE[availability.availability];
  return (
    <Tooltip label={availability.description} multiline w={260} withArrow>
      <span>
        <StatusPill fg={tone.fg} bg={tone.bg} fz={compact ? "9px" : "10px"}>
          <Mark state={availability.availability} />
          {availability.label}
        </StatusPill>
      </span>
    </Tooltip>
  );
}
