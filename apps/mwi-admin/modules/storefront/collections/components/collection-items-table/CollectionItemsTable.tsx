"use client";

import Link from "next/link";

import { StatusBadge } from "@peppermint/admin";
import {
  ActionIcon,
  Anchor,
  Table,
  Text,
  Tooltip,
  VisuallyHidden,
} from "@peppermint/ui";
import { TrashIcon } from "@peppermint/ui/icons";

import { MoveButtons } from "@/components";

import {
  ITEM_HIDDEN_REASON,
  PRODUCT_STATUS_TONES,
} from "../../collections.constants";
import type { CollectionItemsTableProps } from "./CollectionItemsTable.types";

/**
 * A collection's products, in storefront order.
 *
 * Reordering is ↑/↓ — `@peppermint/ui` re-exports no drag primitive — and each
 * press hands the caller the index to move; the caller builds the new full
 * order and sends it as **one** `PUT`. Every button waits while one is in
 * flight.
 */
export function CollectionItemsTable({
  items,
  pending,
  onMove,
  onRemove,
}: CollectionItemsTableProps) {
  return (
    <Table.ScrollContainer minWidth={560}>
      <Table highlightOnHover verticalSpacing="xs">
        <Table.Thead>
          <Table.Tr>
            <Table.Th w={90}>Order</Table.Th>
            <Table.Th>Product</Table.Th>
            <Table.Th>Status</Table.Th>
            <Table.Th>On the storefront</Table.Th>
            <Table.Th w={48}>
              <VisuallyHidden>Remove</VisuallyHidden>
            </Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {items.map((item, index) => (
            <Table.Tr key={item.id}>
              <Table.Td>
                <MoveButtons
                  disableDown={index === items.length - 1}
                  disableUp={index === 0}
                  itemLabel={item.product.name}
                  onDown={() => onMove(index, "down")}
                  onUp={() => onMove(index, "up")}
                  pending={pending}
                />
              </Table.Td>
              <Table.Td>
                <Anchor
                  component={Link}
                  href={`/catalogue/products/${item.product.id}`}
                  size="sm"
                >
                  {item.product.name}
                </Anchor>
              </Table.Td>
              <Table.Td>
                <StatusBadge
                  tones={PRODUCT_STATUS_TONES}
                  value={item.product.status}
                />
              </Table.Td>
              <Table.Td>
                {item.is_visible ? (
                  <Text size="sm">Shown</Text>
                ) : (
                  <Tooltip
                    label={ITEM_HIDDEN_REASON}
                    multiline
                    w={260}
                    withArrow
                  >
                    <Text c="dimmed" size="sm">
                      Hidden on storefront
                    </Text>
                  </Tooltip>
                )}
              </Table.Td>
              <Table.Td>
                <ActionIcon
                  aria-label={`Remove “${item.product.name}” from this collection`}
                  color="gray"
                  disabled={pending}
                  onClick={() => onRemove(item)}
                  variant="subtle"
                >
                  <TrashIcon size={14} />
                </ActionIcon>
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}
