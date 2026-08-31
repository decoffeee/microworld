"use client";

import Link from "next/link";

import {
  ActionIcon,
  Anchor,
  Group,
  Stack,
  Text,
  Tooltip,
} from "@peppermint/ui";
import {
  ArrowSquareOutIcon,
  CalendarDotIcon,
  ChatTextIcon,
  HashIcon,
  PencilIcon,
  PulseIcon,
  SealCheckIcon,
  ShieldIcon,
  TagIcon,
  TextAaIcon,
} from "@peppermint/ui/icons";
import type { DataTableShellColumn } from "@peppermint/admin";
import { formatRelative } from "@peppermint/utils";

import { ComplaintStatusMenu } from "@/components";

import {
  CHANNEL_GLYPHS,
  CHANNEL_LABELS,
  CHANNEL_OPTIONS,
  IDENTITY_LABELS,
  IDENTITY_OPTIONS,
  STATUS_OPTIONS,
} from "./registry.constants";
import type {
  Complaint,
  RegistryCellLinesProps,
  RegistryRowIconProps,
} from "./registry.types";

/**
 * The registry's decision columns, left to right by scan priority.
 *
 * Derived from the common decision — "is this the complaint I am looking for,
 * and what state is it in" — not from the row's schema (DESIGN.md Layer 2).
 * Identity leads, then meaning, then the load-bearing status, then the three
 * facts that disambiguate two similar rows, then the levers.
 *
 * **Every cell is the same height.** Two-line cells wrap in `CellLines` and the
 * one-line branch keeps the same box, so a draft row and a registered row line
 * up. A table whose rows change height by state makes the eye re-find the
 * column on every row.
 *
 * **A draft's title is not a link.** It used to open the edit form, which meant
 * an ordinary click on a row the operator was only reading dropped them into an
 * editor. Editing a draft is now one of the icons on the right, where every
 * other per-row act lives.
 */

/** The fixed two-line box every stacked cell renders into. */
function CellLines({ primary, secondary, title }: RegistryCellLinesProps) {
  return (
    <Stack gap={0} justify="center" mih={30} title={title}>
      {primary}
      {secondary}
    </Stack>
  );
}

export const registryColumns: DataTableShellColumn<Complaint>[] = [
  {
    accessor: "publicId",
    title: "Complaint ID",
    icon: HashIcon,
    width: 190,
    filter: { type: "text", placeholder: "GN-2083-…" },
    // Monospace because this is read aloud down a phone line and transcribed
    // back. A proportional font makes the dictation-safe alphabet pointless.
    render: (row) =>
      row.publicId ? (
        <Text ff="monospace" fz={11}>
          {row.publicId}
        </Text>
      ) : (
        // No ID is minted until a complaint is registered (UC-002). A
        // placeholder shaped like an ID would be a lie the format cannot afford.
        <Text
          aria-label="Not registered — no complaint ID yet"
          c="dimmed"
          fz="xs"
        >
          —
        </Text>
      ),
  },
  {
    accessor: "title",
    title: "Title",
    icon: TextAaIcon,
    filter: { type: "text", placeholder: "Title fragment" },
    // A real anchor, not a row-level onClick, so it keeps middle-click, hover
    // preview and keyboard focus. A draft has no workspace to open, and is not
    // a link at all — its levers are the icons on the right.
    render: (row) =>
      row.publicId ? (
        <Anchor
          component={Link}
          fz="xs"
          href={`/complaints/${row.id}`}
          lineClamp={2}
        >
          {row.title}
        </Anchor>
      ) : (
        <Text fz="xs" lineClamp={2}>
          {row.title}
        </Text>
      ),
  },
  {
    accessor: "status",
    title: "Status",
    icon: PulseIcon,
    width: 200,
    filter: { type: "select", options: STATUS_OPTIONS },
    // The cell gives up its padding and becomes the positioning context, so the
    // control can *be* the cell: `ComplaintStatusMenu`'s `fill` button stretches
    // between these edges, taking the column's width and the row's full height,
    // square-cornered, so a one-line row and a two-line row still end level.
    cellsStyle: () => ({ padding: 0, position: "relative" }),
    // A button, not a badge. The registry now sets status as well as reporting
    // it, and DESIGN.md §1.9 is explicit that the lever must not wear the shape
    // this system reserves for a fact. Filling the cell makes that unmistakable
    // — nothing else in the table is a solid tinted block — and turns the column
    // into a colour band you can read down without aiming at ten small targets.
    // The moves come from the transition map, so a status this row cannot
    // legally reach cannot appear.
    render: (row) => (
      <ComplaintStatusMenu
        complaintId={row.id}
        fill
        isDraft={!row.publicId}
        status={row.status}
      />
    ),
  },
  {
    accessor: "sourceChannel",
    title: "Channel",
    icon: ChatTextIcon,
    width: 130,
    filter: { type: "select", options: CHANNEL_OPTIONS },
    // Glyph then label, never the glyph alone: nine channel names are close
    // enough in length and shape that the eye reads each one, and a solid
    // coloured silhouette settles it a beat sooner. The icon is decorative —
    // `aria-hidden`, with the word beside it carrying the meaning.
    render: (row) => {
      const { icon: ChannelIcon, color } = CHANNEL_GLYPHS[row.sourceChannel];
      return (
        <Group gap={5} wrap="nowrap">
          <ChannelIcon
            aria-hidden
            color={`var(--mantine-color-${color}-filled)`}
            size={12}
            weight="fill"
          />
          <Text fz="xs">{CHANNEL_LABELS[row.sourceChannel]}</Text>
        </Group>
      );
    },
  },
  {
    accessor: "identityMode",
    title: "Identity",
    icon: ShieldIcon,
    width: 120,
    filter: { type: "select", options: IDENTITY_OPTIONS },
    render: (row) => <Text fz="xs">{IDENTITY_LABELS[row.identityMode]}</Text>,
  },
  {
    accessor: "registeredAtBs",
    title: "Registered",
    icon: CalendarDotIcon,
    width: 150,
    filter: { type: "date", placeholder: "Pick a date" },
    // BS leading, because staff work in Bikram Sambat. The second line is how
    // long ago rather than the Gregorian date: scanning a registry, "3 days
    // ago" answers the question a date makes you compute. The Gregorian date is
    // still there, on the cell's tooltip, because it is what every other system
    // quotes back.
    render: (row) =>
      row.registeredAtBs ? (
        <CellLines
          primary={<Text fz="xs">{row.registeredAtBs}</Text>}
          secondary={
            <Text c="dimmed" fz={10}>
              {formatRelative(row.registeredAtAd ?? row.registeredAtBs)}
            </Text>
          }
          title={row.registeredAtAd ?? undefined}
        />
      ) : (
        <CellLines
          primary={
            <Text aria-label="Not registered" c="dimmed" fz="xs">
              —
            </Text>
          }
          secondary={
            <Text c="dimmed" fz={10}>
              Not registered
            </Text>
          }
        />
      ),
  },
  {
    accessor: "id",
    key: "__row_actions",
    title: "",
    width: 84,
    textAlign: "right",
    sortable: false,
    // Derived from state, never from a status enum, and absent rather than
    // disabled where they do not apply. A draft's two acts are the same screen
    // reached for two reasons, which is why both icons point at it — the
    // register panel lives there, below the form.
    render: (row) =>
      row.publicId ? (
        <Group gap={2} justify="flex-end" wrap="nowrap">
          <RowIcon
            href={`/complaints/${row.id}`}
            label="Open the workspace"
            icon={<ArrowSquareOutIcon size={15} />}
          />
          <RowIcon
            href={`/complaints/${row.id}/classification`}
            label="Open the classification tab"
            icon={<TagIcon size={15} />}
          />
        </Group>
      ) : (
        <Group gap={2} justify="flex-end" wrap="nowrap">
          <RowIcon
            href={`/registry/${row.id}/edit`}
            label="Edit this draft"
            icon={<PencilIcon size={15} />}
          />
          {/* Filled and green: of the two things you can do to a draft, this
              is the one that finishes it. Edit is maintenance, register is the
              act — and an outline next to an outline says they weigh the same. */}
          <RowIcon
            color="green"
            href={`/registry/${row.id}/edit`}
            label="Register this draft"
            icon={<SealCheckIcon size={15} weight="fill" />}
          />
        </Group>
      ),
  },
];

/** One row lever: an icon that is also a real link. */
function RowIcon({ href, label, icon, color = "gray" }: RegistryRowIconProps) {
  return (
    <Tooltip label={label} position="left" withArrow>
      <ActionIcon
        aria-label={label}
        color={color}
        component={Link}
        href={href}
        size="sm"
        variant="subtle"
      >
        {icon}
      </ActionIcon>
    </Tooltip>
  );
}
