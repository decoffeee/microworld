"use client";

import { Box, Group, Paper, SimpleGrid, Text } from "@peppermint/ui";
import {
  ClockIcon,
  FilesIcon,
  GitMergeIcon,
  ShieldIcon,
  TagIcon,
} from "@peppermint/ui/icons";
import { formatRelative } from "@peppermint/utils";

import {
  CHANNEL_GLYPHS,
  CHANNEL_LABELS,
  IDENTITY_LABELS,
} from "@/modules/core/registry";

import type { FactGridProps, FactTileProps } from "./fact-grid.types";

/**
 * The six facts an operator checks before reading a word of the narrative.
 *
 * **The question:** what kind of complaint is this, and how much of it is
 * already on file?
 *
 * They were spread across two cards and a tab bar before, which meant deciding
 * whether a complaint was worth opening took a scroll and a count.
 *
 * **The label is small and the value is large**, with real air between them:
 * `xs` over `xl`, separated by 20px. A tile whose label and value are the same
 * size makes the eye read both to find the one that matters — the scale is what
 * lets six tiles be scanned in one pass instead of read in six. The gap does
 * that work at 20px; it does not need to push the row taller than the column of
 * cards beside it.
 *
 * Colour is used on exactly two of the six, and only where it carries meaning:
 * a confidential complainant and an unclassified record are what change what
 * you do next. The other four are neutral, so the coloured ones still mean
 * something (DESIGN.md Layer 4).
 *
 * **The colour lands on the value, never on the tile.** A tinted card recolours
 * a whole region of the page and reads as a state the *card* is in; what is
 * actually true is one word inside it. The label stays dimmed on every tile so
 * the six headings remain one flat scale, and the answer underneath is the only
 * thing that changes colour. Colour is never the whole message either — the
 * word itself ("Confidential", "Unclassified", "None") carries it, which is what
 * a colourblind operator reads.
 *
 * ## Output contract
 *
 * - **Empty** — each tile has its own absent wording ("Unclassified", "None"),
 *   never a blank cell.
 * - **Loading / request-failed** — owned by `WorkspaceShell`.
 * - **Read-only** — the whole component; nothing here is pressable.
 * - **Permission-denied · archived · conflicting edits** — **N/A**.
 */
export function FactGrid({ complaint }: FactGridProps) {
  const isConfidential = complaint.identity.mode === "confidential";
  const isUnclassified = !complaint.classificationId;
  // The same glyph the registry's Channel column draws, from the same map, so
  // a complaint does not arrive by one channel on the list and another here.
  const channel = CHANNEL_GLYPHS[complaint.sourceChannel];

  return (
    <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="xs">
      <Fact
        icon={
          <channel.icon
            color={`var(--mantine-color-${channel.color}-filled)`}
            size={12}
            weight="fill"
          />
        }
        label="Channel"
        value={CHANNEL_LABELS[complaint.sourceChannel]}
      />
      <Fact
        color={isConfidential ? "orange" : undefined}
        icon={<ShieldIcon size={12} weight="fill" />}
        label="Identity"
        value={IDENTITY_LABELS[complaint.identity.mode]}
      />
      <Fact
        icon={<ClockIcon size={12} weight="fill" />}
        label={complaint.registeredAt ? "Registered" : "Drafted"}
        value={formatRelative(
          (complaint.registeredAt ?? complaint.createdAt).ad,
        )}
      />
      <Fact
        color={isUnclassified ? "yellow" : undefined}
        icon={<TagIcon size={12} weight="fill" />}
        label="Classification"
        value={isUnclassified ? "Unclassified" : "Assigned"}
      />
      {/* No colour on this one. As a tint it was grey-on-grey; as a *text*
          colour grey would print "None" quieter than "3", which is backwards —
          the absence is the notable half. The word carries it alone. */}
      <Fact
        icon={<FilesIcon size={12} weight="fill" />}
        label="Attachments"
        value={
          complaint.attachmentCount === 0
            ? "None"
            : String(complaint.attachmentCount)
        }
      />
      <Fact
        icon={<GitMergeIcon size={12} weight="fill" />}
        label="Duplicate group"
        value={complaint.groupCode ?? "Not linked"}
      />
    </SimpleGrid>
  );
}

/**
 * One tile: `xs` label, `xl` value, 20px between them.
 *
 * The gap is the point. Two lines of type a few pixels apart read as one block
 * the eye has to parse; pushed apart they read as a caption and an answer, and
 * the answer is what a scan is looking for. 20px is enough to separate them —
 * beyond that the gap is only height.
 *
 * The card itself never takes a tone: same border, same surface on all six, so
 * `color` reaches only the value. The heading row stays dimmed either way.
 */
function Fact({ icon, label, value, color }: FactTileProps) {
  return (
    <Paper p="md" radius="sm" withBorder>
      <Group c="dimmed" gap={5} wrap="nowrap">
        <Box aria-hidden>{icon}</Box>
        <Text fz="xs" tt="uppercase">
          {label}
        </Text>
      </Group>
      <Text c={color} fw={600} fz="xl" lh={1.1} mt={20} truncate>
        {value}
      </Text>
    </Paper>
  );
}
