"use client";

import { useState } from "react";

import Link from "next/link";

import { RowActionsMenu, type RowAction } from "@peppermint/admin";
import {
  Anchor,
  Badge,
  Button,
  Group,
  Pagination,
  Skeleton,
  Stack,
  Table,
  Text,
  modals,
} from "@peppermint/ui";
import { PlusIcon } from "@peppermint/ui/icons";

import { Mono, SectionHeading } from "@/components";
import { formatMoney } from "@/lib/money";
import { pageCount } from "@/lib/pagination";

import {
  CAMPAIGN_ITEMS_PAGE_SIZE,
  DEAD_DEAL_NOTE,
  ITEMS_EMPTY,
} from "../../campaigns.constants";
import { useCampaignItems, useRemoveCampaignItem } from "../../campaigns.hooks";
import type { CampaignItem } from "../../campaigns.types";
import { isDeadDeal, percentOff } from "../../campaigns.utils";
import { CampaignItemModal } from "../CampaignItemModal";
import type { CampaignItemsProps } from "./CampaignItems.types";

/**
 * The detail's **Deals** section — `GET …/items/`, 100 a page, order added.
 *
 * ## Flags, each with a word
 *
 * - **Not applying** (red) — `deal_price >= regular_price`. The regular price is
 *   read live, so inventory lowering it silently kills a deal; nothing on the
 *   wire says so, and this list is the only place it shows (`promotions.md`
 *   §Item rules). Compared in paisa through `compareMoney`.
 * - **Variant inactive** (gray) — deactivated after being added. Still counted
 *   in `item_count`.
 * - **Overlaps another campaign** (red) — named by the last overlap refusal.
 *
 * ## Writes are allowed in every state
 *
 * Items can be added, re-priced or removed whatever the campaign's state; on a
 * **live** one the change reaches shoppers at once, which the add/edit modal and
 * the remove confirm both say.
 *
 * Output contract: loading is a skeleton shaped like the table; empty is an
 * orienting sentence with the Add action; request-failed is a sentence with
 * Retry; pending-mutation is the confirm's own button; permission-denied N/A.
 */
export function CampaignItems({
  campaign,
  highlightSkus,
  onOverlap,
}: CampaignItemsProps) {
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<CampaignItem | "new" | null>(null);

  const { data, isPending, isError, refetch } = useCampaignItems(
    campaign.id,
    page,
  );
  const removeItem = useRemoveCampaignItem(campaign.id);

  const rows = data?.rows ?? [];
  const total = data?.total ?? 0;
  const isLive = campaign.state === "live";

  const confirmRemove = (item: CampaignItem) => {
    modals.openConfirmModal({
      title: "Remove this deal?",
      children: (
        <Text size="sm">
          {isLive
            ? "This campaign is live — shoppers go back to the regular price for this variant immediately."
            : "This variant stops being part of the campaign."}
        </Text>
      ),
      labels: { confirm: "Remove deal", cancel: "Keep it" },
      confirmProps: { color: "red" },
      styles: { inner: { padding: 16 } },
      onConfirm: async () => {
        try {
          await removeItem.mutateAsync(item.id);
          if (page > 1 && rows.length === 1) setPage(page - 1);
        } catch {
          // `useAppMutation` has already told the operator why.
        }
      },
    });
  };

  const actionsFor = (item: CampaignItem): RowAction<CampaignItem>[] => [
    { key: "edit", label: "Change price", onClick: () => setEditing(item) },
    {
      key: "remove",
      label: "Remove…",
      destructive: true,
      onClick: () => confirmRemove(item),
    },
  ];

  const renderBody = () => {
    if (isPending) {
      return (
        <Stack aria-busy gap="xs" role="status">
          <Skeleton height={36} />
          <Skeleton height={36} />
          <Skeleton height={36} />
        </Stack>
      );
    }
    if (isError) {
      return (
        <Stack align="flex-start" gap="xs">
          <Text size="sm">Couldn&apos;t load this campaign&apos;s deals.</Text>
          <Button onClick={() => refetch()} size="xs" variant="default">
            Retry
          </Button>
        </Stack>
      );
    }
    if (rows.length === 0) {
      return <EmptyDeals onBack={page > 1 ? () => setPage(1) : undefined} />;
    }
    return (
      <DealsTable
        actionsFor={actionsFor}
        highlightSkus={highlightSkus}
        rows={rows}
      />
    );
  };

  return (
    <Stack gap="md">
      <SectionHeading
        aside={
          isPending ? undefined : `${total} ${total === 1 ? "deal" : "deals"}`
        }
        title="Deals"
      />
      <Group justify="space-between" wrap="wrap">
        <Text c="dimmed" size="sm">
          {campaign.state === "ended"
            ? "This campaign has ended — changes to its deals no longer reach shoppers."
            : "A deal price per variant, below its regular price."}
        </Text>
        <Button
          leftSection={<PlusIcon size={14} />}
          onClick={() => setEditing("new")}
          size="xs"
        >
          Add deal
        </Button>
      </Group>

      {renderBody()}

      {total > CAMPAIGN_ITEMS_PAGE_SIZE ? (
        <Group justify="center">
          <Pagination
            onChange={setPage}
            size="sm"
            total={pageCount(total, CAMPAIGN_ITEMS_PAGE_SIZE)}
            value={page}
          />
        </Group>
      ) : null}

      {editing !== null ? (
        <CampaignItemModal
          campaign={campaign}
          excludeIds={rows.map((row) => row.variant)}
          item={editing === "new" ? undefined : editing}
          key={editing === "new" ? "new" : editing.id}
          onClose={() => setEditing(null)}
          onOverlap={onOverlap}
        />
      ) : null}
    </Stack>
  );
}

function DealsTable({
  rows,
  highlightSkus,
  actionsFor,
}: {
  rows: CampaignItem[];
  highlightSkus: string[];
  actionsFor: (item: CampaignItem) => RowAction<CampaignItem>[];
}) {
  return (
    <Table.ScrollContainer minWidth={760}>
      <Table highlightOnHover>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>SKU</Table.Th>
            <Table.Th>Product</Table.Th>
            <Table.Th>Regular</Table.Th>
            <Table.Th>Deal</Table.Th>
            <Table.Th>Off</Table.Th>
            <Table.Th>Flags</Table.Th>
            <Table.Th />
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows.map((item) => (
            <ItemRow
              actions={actionsFor(item)}
              highlighted={highlightSkus.includes(item.sku)}
              item={item}
              key={item.id}
            />
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}

function EmptyDeals({ onBack }: { onBack?: () => void }) {
  return (
    <Stack align="flex-start" gap="xs">
      <Text c="dimmed" size="sm">
        {onBack ? "That page no longer exists." : ITEMS_EMPTY}
      </Text>
      {onBack ? (
        <Button onClick={onBack} size="xs" variant="default">
          Back to the first page
        </Button>
      ) : null}
    </Stack>
  );
}

function ItemRow({
  item,
  actions,
  highlighted,
}: {
  item: CampaignItem;
  actions: RowAction<CampaignItem>[];
  highlighted: boolean;
}) {
  const dead = isDeadDeal(item);
  const off = percentOff(item.regular_price, item.deal_price);

  return (
    <Table.Tr bg={highlighted ? "var(--mantine-color-red-light)" : undefined}>
      <Table.Td>
        <Mono>{item.sku}</Mono>
      </Table.Td>
      <Table.Td>
        <Anchor
          component={Link}
          href={`/catalogue/products/${item.product}`}
          size="sm"
        >
          {item.product_name}
        </Anchor>
        {item.variant_suffix ? (
          <Text c="dimmed" size="xs">
            {item.variant_suffix}
          </Text>
        ) : null}
      </Table.Td>
      <Table.Td>{formatMoney(item.regular_price)}</Table.Td>
      <Table.Td c={dead ? "red" : undefined}>
        {formatMoney(item.deal_price)}
      </Table.Td>
      <Table.Td>{off === null ? "—" : `${off}% off`}</Table.Td>
      <Table.Td>
        <Stack gap={4}>
          {dead ? (
            <>
              <Badge color="red" title={DEAD_DEAL_NOTE} variant="light">
                Not applying
              </Badge>
              <Text c="red" size="xs">
                {DEAD_DEAL_NOTE}
              </Text>
            </>
          ) : null}
          {highlighted ? (
            <Badge color="red" variant="light">
              Overlaps another campaign
            </Badge>
          ) : null}
          {item.is_variant_active ? null : (
            <Badge color="gray" variant="light">
              Variant inactive
            </Badge>
          )}
        </Stack>
      </Table.Td>
      <Table.Td>
        <RowActionsMenu
          actions={actions}
          ariaLabel={`Actions for ${item.sku}`}
          linkComponent={Link}
          record={item}
        />
      </Table.Td>
    </Table.Tr>
  );
}
