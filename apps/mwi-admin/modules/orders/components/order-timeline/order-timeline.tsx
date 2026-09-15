"use client";

import { Badge, Box, Group, Stack, Text } from "@peppermint/ui";
import { TruckIcon } from "@peppermint/ui/icons";

import { formatBsWithGregorian } from "@/lib/bs";

import { ORDER_STATUS_TONES } from "../../orders.constants";
import type { TimelineEntry } from "../../orders.types";
import type { OrderTimelineProps } from "./order-timeline.types";

/**
 * What happened to this order, oldest first.
 *
 * ## Two rows are not what they look like
 *
 * §4 documents both, and both would render as nonsense if taken literally:
 *
 * 1. **The opening row has an empty `from_status`.** Rendered as *"Placed"*, not
 *    as an arrow from nothing.
 * 2. **A row where `from_status === to_status` is a delivery-fee change**, not a
 *    transition. Rendered as a fee event with a `TruckIcon` — a
 *    "confirmed → confirmed" arrow is the kind of thing an operator reports as
 *    a bug, and it appears every time somebody sets a fee.
 *
 * ## The note is the customer's
 *
 * `note` *"carries transition reasons (customer-visible)"*, so it renders as
 * quoted text: it is something somebody wrote to be read, not metadata about
 * the row.
 *
 * ## `actor_type: "system"` is reserved with no producer
 *
 * v1.0.1: reserved, *"no producer yet"*. So the timeline shows only `customer`
 * and `staff` today. The third is still handled, because a value that appears
 * later must not render as blank.
 *
 * ## Both calendars
 *
 * `created_at_bs` is nullable here (it follows its Gregorian source), so
 * `formatBsWithGregorian` falls back rather than rendering an em dash beside a
 * real date.
 *
 * ### Output contract
 *
 * It renders what it was handed. An order always has at least the opening row,
 * so the empty case is a diagnostic.
 */
export function OrderTimeline({ entries }: OrderTimelineProps) {
  if (entries.length === 0) {
    return (
      <Text size="sm">
        This order has no history, which should not be possible — placement
        always writes the first row.
      </Text>
    );
  }

  return (
    <Stack gap="xs">
      {entries.map((entry, index) => (
        <TimelineRow entry={entry} key={`${entry.created_at}-${index}`} />
      ))}
    </Stack>
  );
}

function TimelineRow({ entry }: { entry: TimelineEntry }) {
  const isOpening = entry.from_status === "";
  // The fee row. Same from and to, which is not a transition.
  const isFeeChange = !isOpening && entry.from_status === entry.to_status;

  return (
    <Group align="flex-start" gap="sm" wrap="nowrap">
      {/* The rail. A dot on a hairline, in the app's own drawing language —
          squares and dots, no timeline component. */}
      <Box
        style={{
          background: "var(--bit-ink-3)",
          borderRadius: "50%",
          flexShrink: 0,
          height: 6,
          marginTop: 6,
          width: 6,
        }}
      />

      <Stack gap={2} style={{ minWidth: 0 }}>
        <Group gap="xs" wrap="wrap">
          {isOpening ? (
            <Text fw={500} fz="xs">
              Placed
            </Text>
          ) : isFeeChange ? (
            <Group gap={4} wrap="nowrap">
              <Box c="dimmed" style={{ lineHeight: 0 }}>
                <TruckIcon aria-hidden size={12} />
              </Box>
              <Text fw={500} fz="xs">
                Delivery fee changed
              </Text>
            </Group>
          ) : (
            <Group gap={4} wrap="nowrap">
              <Text c="dimmed" fz="xs">
                {ORDER_STATUS_TONES[
                  entry.from_status as keyof typeof ORDER_STATUS_TONES
                ]?.label ?? entry.from_status}
              </Text>
              <Text c="dimmed" fz="xs">
                →
              </Text>
              <Text fw={500} fz="xs">
                {ORDER_STATUS_TONES[entry.to_status]?.label ?? entry.to_status}
              </Text>
            </Group>
          )}

          <Badge color="gray" size="xs" variant="outline">
            {actorLabel(entry)}
          </Badge>
        </Group>

        {entry.note ? (
          // Quoted, because it is something written to be read by the
          // customer — not a field about the row.
          <Text c="dimmed" fz="xs" fs="italic">
            &ldquo;{entry.note}&rdquo;
          </Text>
        ) : null}

        <Text c="dimmed" fz={10}>
          {formatBsWithGregorian(entry.created_at_bs, entry.created_at)}
        </Text>
      </Stack>
    </Group>
  );
}

/**
 * Who did it, in words.
 *
 * `actor_label` is the username for staff and the email for a customer
 * (v1.0.1), so the actor type has to prefix it or a bare email reads as a staff
 * account. `system` is reserved with no producer and is handled anyway.
 */
function actorLabel(entry: TimelineEntry): string {
  switch (entry.actor_type) {
    case "staff":
      return entry.actor_label || "staff";
    case "customer":
      return entry.actor_label ? `customer · ${entry.actor_label}` : "customer";
    default:
      return entry.actor_label || "system";
  }
}
