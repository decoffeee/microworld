"use client";

import {
  Anchor,
  Badge,
  Box,
  Group,
  Paper,
  Stack,
  Text,
  Title,
} from "@peppermint/ui";
import {
  ArrowSquareOutIcon,
  ClockCounterClockwiseIcon,
  LockSimpleIcon,
} from "@peppermint/ui/icons";

import { BsDate, RedactedField } from "@/components";
import { adminConsoleComplaintUrl } from "@/config/console";

import type {
  ComplainantPanelProps,
  IdentityRevealNoteProps,
} from "./complainant-panel.types";

/**
 * The complainant, as read — and, when confidential, visibly so.
 *
 * **The question:** who reported this, and am I allowed to know?
 *
 * This panel guards the most sensitive data in the system and used to look
 * exactly like the three cards beside it. It now carries a lock, a coloured
 * left edge and a badge that states the rule, because an operator who cannot
 * tell a confidential record from an ordinary one at a glance will eventually
 * treat one like the other — in an email, on a phone call, in a forwarded
 * message.
 *
 * The tone stays **orange, not red, and the wording stays flat.** A
 * confidential identity is redacted on every read, for administrators too. That
 * is the system working as designed, not this operator being distrusted, and
 * dressing it as a denial teaches people that half the records are broken.
 *
 * An anonymous complainant gets none of this treatment: there was never
 * anything to protect, and marking it confidential would be a lie in the other
 * direction. `isRedacted` is the field that decides — **never `mode`**.
 *
 * ## Output contract
 *
 * - **Empty** — `RedactedField` distinguishes "Not recorded" from "Redacted";
 *   never a blank line.
 * - **Loading / request-failed** — owned by `WorkspaceShell`.
 * - **Read-only** — the whole panel. Revealing is an administrator act taken
 *   in the console, and it is recorded.
 * - **Permission-denied** — by *absence*: a non-administrator sees no reveal
 *   link at all, not a disabled one, because probing a reveal is itself an
 *   audited event.
 * - **Archived · conflicting edits** — **N/A**.
 */
export function ComplainantPanel({
  identity,
  complaintId,
  isAdministrator,
}: ComplainantPanelProps) {
  const isConfidential = identity.isRedacted;

  return (
    <Paper
      p="md"
      radius="sm"
      withBorder
      style={
        isConfidential
          ? {
              borderLeft: "3px solid var(--mantine-color-orange-filled)",
              backgroundColor: "var(--mantine-color-orange-light)",
            }
          : undefined
      }
    >
      <Group gap={6} mb={isConfidential ? 6 : 8} wrap="nowrap">
        {isConfidential && (
          <LockSimpleIcon
            aria-hidden
            color="var(--mantine-color-orange-filled)"
            size={15}
            weight="fill"
          />
        )}
        <Title order={6}>Complainant</Title>
      </Group>

      {isConfidential && (
        <Badge color="orange" mb={10} size="sm" variant="light">
          Confidential — redacted on every read
        </Badge>
      )}

      <Stack gap="xs">
        <RedactedField
          isRedacted={identity.isRedacted}
          label="Name"
          value={identity.fullName}
        />
        <RedactedField
          isRedacted={identity.isRedacted}
          label="Phone"
          value={identity.phone}
        />
        <RedactedField
          isRedacted={identity.isRedacted}
          label="Email"
          value={identity.email}
        />
        <RedactedField
          isRedacted={identity.isRedacted}
          label="Address"
          value={identity.address}
        />
      </Stack>

      {isConfidential && (
        <IdentityRevealNote
          complaintId={complaintId}
          identity={identity}
          isAdministrator={isAdministrator}
        />
      )}
    </Paper>
  );
}

/**
 * The reveal history, and — administrators only — the deep link into the
 * console.
 *
 * The link is **absent**, not disabled, for everyone else.
 */
function IdentityRevealNote({
  identity,
  complaintId,
  isAdministrator,
}: IdentityRevealNoteProps) {
  return (
    <Box mt="sm">
      {/* Two `Text`s side by side, not one nested inside the other — `BsDate`
          renders its own `Text`, and Mantine's `Text` is a `<p>` by default. */}
      <Group gap={4} wrap="wrap">
        <ClockCounterClockwiseIcon aria-hidden size={13} />
        <Text c="dimmed" size="xs">
          {identity.revealCount > 0
            ? `Revealed ${revealCountLabel(identity.revealCount)} before.`
            : "Never revealed."}
        </Text>
        {identity.lastRevealedAt && (
          <Group gap={4} wrap="nowrap">
            <Text c="dimmed" size="xs">
              Last on
            </Text>
            <BsDate
              ad={identity.lastRevealedAt.ad}
              bs={identity.lastRevealedAt.bs}
              size="xs"
              variant="inline"
            />
          </Group>
        )}
      </Group>

      {isAdministrator && (
        // A plain anchor, not `next/link`: the console is a separate
        // deployment on another origin, and a client navigation to a path this
        // app does not have renders a 404 that reads as "the complaint is
        // missing". `target="_blank"` because the operator is mid-workspace.
        <Anchor
          fw={500}
          href={adminConsoleComplaintUrl(complaintId)}
          mt={8}
          rel="noopener noreferrer"
          size="xs"
          style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
          target="_blank"
        >
          Open in console to reveal
          <ArrowSquareOutIcon aria-hidden size={12} />
        </Anchor>
      )}
    </Box>
  );
}

function revealCountLabel(count: number): string {
  if (count === 1) return "once";
  if (count === 2) return "twice";
  return `${count} times`;
}
