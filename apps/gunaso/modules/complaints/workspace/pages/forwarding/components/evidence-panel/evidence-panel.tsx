"use client";

import { useFormInstance } from "@peppermint/admin";
import {
  Button,
  Checkbox,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from "@peppermint/ui";
import { PaperclipIcon, WarningIcon } from "@peppermint/ui/icons";

import type { ForwardingDraftFormValues } from "../../forwarding.types";
import type {
  EvidenceCardProps,
  EvidencePanelProps,
} from "./evidence-panel.types";

/**
 * Which cleared files should this body be told exist?
 *
 * Not "which files should I send" — nothing is physically attached to the
 * outbound message in this release. The receiving body is told what the file is
 * and asked for it; the selection is a record of intent.
 *
 * **A section of the draft, not a panel beside it.** A heading and a rule,
 * inside the form's own card, because choosing evidence is a step in writing
 * the handoff rather than a separate thing consulted while writing it
 * (DESIGN.md §1.2 — group with space and a rule before reaching for a border).
 *
 * **Cards in a grid, not a column of checkboxes.** Filenames are long, often
 * Devanagari, and each carries a clearance word that changes what it means; a
 * checkbox list makes those three facts one run-on line each. A card gives the
 * filename room to wrap and puts the clearance underneath it, and three across
 * shows nine files without a scroll.
 *
 * The whole card is the hit target, not just the box — a 16px checkbox beside a
 * 300px card is a target the eye finds and the mouse misses.
 *
 * Output contract:
 * - **Loading** — skeleton cards in the grid's own shape.
 * - **Request-failed** — inline message plus retry; a failure here must not
 *   block the rest of the draft form from being filled in.
 * - **Empty** — "No files have cleared inspection yet" — a true and
 *   actionable fact, not a blank box.
 * - **No-results** — N/A, not a filtered view.
 * - **Permission-denied** — N/A, this whole tab is already staff-gated above.
 * - **Read-only** — `disabled` greys the cards once the draft is no longer
 *   editable (e.g. already marked ready).
 * - **Archived** — N/A, owned by the workspace shell.
 * - **Conflicting edits** — N/A, selection is local form state until saved.
 */
export function EvidencePanel({
  attachments,
  isLoading,
  isError,
  onRetry,
  awaitingCount,
  disabled,
}: EvidencePanelProps) {
  const { form } = useFormInstance<ForwardingDraftFormValues>();
  const selectedIds = form.values.attachmentIds;

  const toggle = (attachmentId: string) => {
    const next = selectedIds.includes(attachmentId)
      ? selectedIds.filter((id) => id !== attachmentId)
      : [...selectedIds, attachmentId];
    form.setFieldValue("attachmentIds", next);
  };

  return (
    <Stack gap="sm">
      <Divider
        label={
          <Group c="dimmed" gap={6} wrap="nowrap">
            <PaperclipIcon aria-hidden size={13} />
            <Text fw={600} fz="xs" tt="uppercase">
              Attachments to reference
            </Text>
          </Group>
        }
        labelPosition="left"
      />

      {isLoading ? (
        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="xs">
          <Skeleton height={78} />
          <Skeleton height={78} />
          <Skeleton height={78} />
        </SimpleGrid>
      ) : isError ? (
        <Group gap="xs" wrap="nowrap">
          <WarningIcon
            aria-hidden
            color="var(--mantine-color-red-6)"
            size={16}
          />
          <Text c="dimmed" size="sm">
            Couldn&apos;t load the cleared files.
          </Text>
          <Button size="xs" variant="subtle" onClick={onRetry}>
            Try again
          </Button>
        </Group>
      ) : attachments.length === 0 ? (
        <Text c="dimmed" size="sm">
          No files have cleared inspection yet
          {awaitingCount > 0
            ? ` — ${awaitingCount} still ${awaitingCount === 1 ? "is" : "are"} awaiting it.`
            : "."}
        </Text>
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="xs">
          {attachments.map((attachment) => (
            <EvidenceCard
              attachment={attachment}
              disabled={disabled}
              key={attachment.id}
              selected={selectedIds.includes(attachment.id)}
              onToggle={() => toggle(attachment.id)}
            />
          ))}
        </SimpleGrid>
      )}

      {!isLoading && !isError && awaitingCount > 0 && (
        <Text c="dimmed" size="xs">
          Only cleared files appear here. {awaitingCount}{" "}
          {awaitingCount === 1 ? "other file is" : "others are"} still awaiting
          inspection on this complaint and cannot be offered.
        </Text>
      )}
    </Stack>
  );
}

/**
 * One file, as a card the whole of which selects it.
 *
 * The `Checkbox` keeps the real accessible name and the keyboard behaviour —
 * the card is a `<label>` wrapped around it, so a click anywhere inside it is
 * a click on the box, and a screen reader still hears one checkbox with the
 * filename and its clearance.
 */
function EvidenceCard({
  attachment,
  selected,
  disabled,
  onToggle,
}: EvidenceCardProps) {
  const clearance = clearanceLabel(attachment);

  return (
    <Paper
      component="label"
      p="xs"
      radius="sm"
      withBorder
      style={{
        cursor: disabled ? "not-allowed" : "pointer",
        borderColor: selected
          ? "var(--mantine-color-blue-filled)"
          : "var(--mantine-color-default-border)",
        backgroundColor: selected
          ? "var(--mantine-color-blue-light)"
          : undefined,
        opacity: disabled ? 0.6 : undefined,
      }}
    >
      <Group align="flex-start" gap={8} wrap="nowrap">
        <Checkbox
          aria-label={`${attachment.filename} — ${clearance}`}
          checked={selected}
          disabled={disabled}
          mt={2}
          size="xs"
          tabIndex={0}
          onChange={onToggle}
        />
        <Stack gap={2} style={{ minWidth: 0 }}>
          <Text fz="xs" lineClamp={2} style={{ wordBreak: "break-word" }}>
            {attachment.filename}
          </Text>
          <Text
            c={attachment.clearedByOverride ? "orange" : "dimmed"}
            fz={10}
            fw={attachment.clearedByOverride ? 600 : 400}
          >
            {clearance}
          </Text>
        </Stack>
      </Group>
    </Paper>
  );
}

function clearanceLabel(attachment: {
  isCertifiedClean: boolean;
  clearedByOverride: boolean;
}): string {
  // Override takes precedence in the label even when `isCertifiedClean` is
  // also true — an override clearance must never read as an ordinary
  // "clean" verdict.
  if (attachment.clearedByOverride) return "cleared by override";
  return "cleared";
}
