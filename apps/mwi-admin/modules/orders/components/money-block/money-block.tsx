"use client";

import { Group, Stack, Text } from "@peppermint/ui";

import { formatAmount, formatMoney } from "@/lib/money";

import { VAT_NOTE } from "../../orders.constants";
import type { MoneyBlockProps } from "./money-block.types";

/**
 * The money, and the page's anchor.
 *
 * ## `grand_total` wins the eye
 *
 * `.claude/DESIGN.md` §1.1 — attention is zero-sum, and on an order the one
 * figure every decision turns on is what is owed. It is the largest thing on the
 * screen after the order number, and the three lines around it are deliberately
 * quieter.
 *
 * ## VAT is a parenthetical, not a line in the sum
 *
 * §3: *"Displayed prices are VAT-inclusive; `vat_amount` is the extracted
 * 13/113 share of `subtotal` — **an informational invoice line, not tax
 * accounting**. `grand_total = subtotal + delivery_fee`."*
 *
 * So it is **not added** to anything, and it must not read as though it were.
 * Putting it in the column of figures — even greyed — would invite somebody to
 * check the arithmetic and find it wrong. It sits below, in parentheses, with
 * the word *included*, because the one thing an operator might do with it is
 * quote it, and the one thing they must not do is file it.
 *
 * ## `amount_paid` is separated from the total
 *
 * The first three lines are what the order *costs*; `amount_paid` is what has
 * *arrived*. A rule between them, because comparing the two is the whole
 * question the payment status answers — and running four figures together makes
 * that a subtraction the reader has to perform.
 *
 * ### Output contract
 *
 * It renders one record it was handed. Loading, empty and request-failed belong
 * to the page that fetched it. `delivery_fee` of `"0.00"` still renders — an
 * absent line would make the total look wrong.
 */
export function MoneyBlock({ order }: MoneyBlockProps) {
  return (
    <Stack gap={2}>
      <Line label="Subtotal" value={formatAmount(order.subtotal)} />
      <Line label="Delivery" value={formatAmount(order.delivery_fee)} />

      {/* The anchor. Bigger and heavier than anything else in the block. */}
      <Group justify="space-between" mt={4} wrap="nowrap">
        <Text fw={600} fz="sm" tt="uppercase">
          Total
        </Text>
        <Text ff="var(--font-mono)" fw={700} fz="lg">
          {formatMoney(order.grand_total)}
        </Text>
      </Group>

      <Text c="dimmed" fz={10} ta="right">
        VAT {formatAmount(order.vat_amount)} {VAT_NOTE}
      </Text>

      {/* What has actually arrived, kept apart from what is owed. */}
      <Group
        justify="space-between"
        mt="xs"
        style={{ borderTop: "1px solid var(--bit-hair)", paddingTop: 6 }}
        wrap="nowrap"
      >
        <Text c="dimmed" fz="xs" tt="uppercase">
          Paid
        </Text>
        <Text ff="var(--font-mono)" fz="sm">
          {formatAmount(order.amount_paid)}
        </Text>
      </Group>
    </Stack>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <Group justify="space-between" wrap="nowrap">
      <Text c="dimmed" fz="xs" tt="uppercase">
        {label}
      </Text>
      <Text ff="var(--font-mono)" fz="xs">
        {value}
      </Text>
    </Group>
  );
}
