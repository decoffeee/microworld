import Link from "next/link";

import {
  rowActionsColumn,
  type DataTableShellColumn,
  type RowAction,
} from "@peppermint/admin";
import { Anchor, Box, Center, Stack, Text } from "@peppermint/ui";
import {
  ArrowSquareOutIcon,
  ArrowsDownUpIcon,
  CalendarBlankIcon,
  EyeIcon,
  ImageIcon,
  PackageIcon,
  PulseIcon,
  SquaresFourIcon,
  TrashIcon,
} from "@peppermint/ui/icons";

import { AuthedImage, LiveState } from "@/components";

import {
  COLLECTIONS_BASE_PATH,
  NOT_SHOWN_REASON,
  SLUG_PREFIX,
} from "./collections.constants";
import type { CollectionRow, MoveDirection } from "./collections.types";
import { liveStateInput, windowLabel } from "./collections.utils";
import { CollectionOrderCell } from "./components/collection-order-cell";

const THUMB = 48;

/**
 * The list columns: order, picture, name, state, products, window, actions.
 *
 * Built as a function because the order cell needs the full list's ids and the
 * in-flight flag, and the row menu needs the module's mutations. No column
 * sorts or filters — the API takes neither (`content` §List params).
 */
export function buildCollectionColumns(options: {
  orderedIds: string[];
  movePending: boolean;
  onMove: (id: string, direction: MoveDirection) => void;
  onTogglePublished: (row: CollectionRow) => void;
  onDelete: (row: CollectionRow) => void;
}): DataTableShellColumn<CollectionRow>[] {
  const actions: RowAction<CollectionRow>[] = [
    {
      key: "open",
      label: "Open",
      icon: <ArrowSquareOutIcon size={14} />,
      href: (row) => `${COLLECTIONS_BASE_PATH}/${row.id}`,
    },
    {
      key: "publish",
      label: (row) => (row.is_published ? "Unpublish" : "Publish"),
      icon: <EyeIcon size={14} />,
      onClick: (row) => options.onTogglePublished(row),
    },
    {
      key: "delete",
      label: "Delete…",
      icon: <TrashIcon size={14} />,
      destructive: true,
      onClick: (row) => options.onDelete(row),
    },
  ];

  return [
    {
      accessor: "position",
      title: "Order",
      icon: ArrowsDownUpIcon,
      sortable: false,
      width: 96,
      render: (row) => (
        <CollectionOrderCell
          collection={row}
          onMove={options.onMove}
          orderedIds={options.orderedIds}
          pending={options.movePending}
        />
      ),
    },
    {
      accessor: "card_image_url",
      title: "Image",
      icon: ImageIcon,
      sortable: false,
      width: 72,
      render: (row) => <Thumb row={row} />,
    },
    {
      accessor: "card_title",
      title: "Collection",
      icon: SquaresFourIcon,
      sortable: false,
      render: (row) => (
        <Stack gap={0}>
          <Anchor
            component={Link}
            fw={500}
            href={`${COLLECTIONS_BASE_PATH}/${row.id}`}
            size="sm"
          >
            {row.card_title}
          </Anchor>
          <Text c="dimmed" size="xs">
            {row.label}
          </Text>
          <Text c="dimmed" ff="var(--font-mono)" size="xs">
            {SLUG_PREFIX}
            {row.slug}
          </Text>
        </Stack>
      ),
    },
    {
      accessor: "state",
      title: "State",
      icon: PulseIcon,
      sortable: false,
      render: (row) => (
        <LiveState
          notShownReason={NOT_SHOWN_REASON}
          record={liveStateInput(row)}
        />
      ),
    },
    {
      accessor: "item_count",
      title: "Products",
      icon: PackageIcon,
      sortable: false,
      render: (row) => (
        <Text size="sm">
          {row.visible_item_count} / {row.item_count}
        </Text>
      ),
    },
    {
      accessor: "window",
      title: "Window",
      icon: CalendarBlankIcon,
      sortable: false,
      render: (row) => (
        <Text
          c={row.shows_from || row.shows_until ? undefined : "dimmed"}
          size="sm"
        >
          {windowLabel(row)}
        </Text>
      ),
    },
    rowActionsColumn<CollectionRow>({ actions, linkComponent: Link }),
  ];
}

/** 48 px card picture, or a labelled-by-absence placeholder. */
function Thumb({ row }: { row: CollectionRow }) {
  if (row.card_image_url) {
    return (
      <AuthedImage
        alt={`${row.card_title} — card image`}
        fit="cover"
        size={THUMB}
        src={row.card_image_url}
        unavailableLabel="Missing"
      />
    );
  }
  return (
    <Box
      h={THUMB}
      style={{
        border: "1px dashed var(--bit-hair)",
        borderRadius: "var(--mantine-radius-sm)",
      }}
      w={THUMB}
    >
      <Center c="dimmed" h="100%">
        <ImageIcon aria-label="No card image" size={16} />
      </Center>
    </Box>
  );
}
