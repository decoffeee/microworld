"use client";

import { Stack, Table, Text } from "@peppermint/ui";

import { formatAmount } from "@/lib/money";

import type { OrderItemsProps } from "./order-items.types";

/**
 * The lines, frozen at placement.
 *
 * §4: *"A frozen snapshot at placement — catalogue edits never touch it."* So
 * the price here is what was charged, not what the product costs today, and the
 * product name is what it was called then. That is the whole value of the
 * snapshot, and it means this table must never enrich itself from the live
 * catalogue: doing so would silently rewrite history.
 *
 * `variant` still points at the live inventory variant, which is what makes the
 * SKU worth showing — it is the handle for finding the thing on a shelf.
 *
 * A plain `Table`, not a `DataTableShell`: these are at most a few rows, they
 * come embedded on the detail response rather than from a list endpoint, and
 * there is nothing to page, sort, filter or select.
 *
 * ### Output contract
 *
 * It renders what it was handed. An order with no lines cannot exist —
 * `ORDERS_PLACE_ITEMS_INVALID` and checkout both refuse one — so the empty case
 * is a diagnostic rather than a friendly nudge.
 */
export function OrderItems({ items }: OrderItemsProps) {
  if (items.length === 0) {
    return (
      <Text size="sm">
        This order has no lines, which should not be possible. The record may be
        incomplete.
      </Text>
    );
  }

  return (
    <Table horizontalSpacing="xs" verticalSpacing="xs">
      <Table.Thead>
        <Table.Tr>
          <Table.Th>
            <Header>Item</Header>
          </Table.Th>
          <Table.Th style={{ textAlign: "right" }}>
            <Header>Unit</Header>
          </Table.Th>
          <Table.Th style={{ textAlign: "right" }}>
            <Header>Qty</Header>
          </Table.Th>
          <Table.Th style={{ textAlign: "right" }}>
            <Header>Line</Header>
          </Table.Th>
        </Table.Tr>
      </Table.Thead>

      <Table.Tbody>
        {items.map((item) => (
          <Table.Tr key={item.id}>
            <Table.Td>
              <Stack gap={0}>
                <Text fz="xs">{item.product_name}</Text>
                <Text c="dimmed" fz={10}>
                  {[item.variant_suffix, item.sku].filter(Boolean).join(" · ")}
                </Text>
              </Stack>
            </Table.Td>
            <Table.Td align="right">
              <Mono>{formatAmount(item.unit_price)}</Mono>
            </Table.Td>
            <Table.Td align="right">
              <Mono>{item.quantity}</Mono>
            </Table.Td>
            <Table.Td align="right">
              <Mono>{formatAmount(item.line_total)}</Mono>
            </Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  );
}

function Header({ children }: { children: React.ReactNode }) {
  return (
    <Text c="dimmed" fz="xs" tt="uppercase">
      {children}
    </Text>
  );
}

function Mono({ children }: { children: React.ReactNode }) {
  return (
    <Text ff="var(--font-mono)" fz="xs">
      {children}
    </Text>
  );
}
