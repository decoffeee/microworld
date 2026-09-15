"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import {
  FormSection,
  ModuleErrorBoundary,
  StatusBadge,
} from "@peppermint/admin";
import {
  Anchor,
  Badge,
  Box,
  Button,
  Group,
  Skeleton,
  Stack,
  Text,
} from "@peppermint/ui";
import { ArrowLeftIcon, ReceiptIcon, UsersIcon } from "@peppermint/ui/icons";

import { formatBsWithGregorian } from "@/lib/bs";

import {
  BILLING_SAME_AS_SHIPPING,
  CHANNEL_TONES,
  ORDER_STATUS_TONES,
  PAYMENT_STATUS_TONES,
  PLACED_BY_CUSTOMER,
  STAFF_NOTE_READ_ONLY,
} from "../../orders.constants";
import { useOrder } from "../../orders.hooks";
import type { OrderAdminDetail } from "../../orders.types";
import classes from "../../orders.module.css";
import {
  DeliveryFeePanel,
  MoneyBlock,
  OrderItems,
  OrderTimeline,
  PaymentPanel,
  TransitionPanel,
} from "../../components";

/**
 * `/orders/[id]` — one order, and everything that can be done to it.
 *
 * **The question:** what happened, what state is it in, and what do I do next?
 *
 * ## Two columns, and the right one is sticky
 *
 * The confirmed layout. Left is **the record** — money, lines, address,
 * timeline. Right is **the work** — the next transition, the fee, the payment
 * ledger.
 *
 * The rail is sticky because an order can run to twenty lines and a long
 * timeline, and the operator's job on this screen is to *advance* it. A next-step
 * button that scrolls away is a button they have to go and find, forty times a
 * day. `.claude/DESIGN.md` Part 5B puts the primary action in the header for the
 * same reason; here it earns a column, because there are three act-surfaces and
 * not one.
 *
 * On a phone the two stack, record first — reading comes before acting when
 * there is no room for both.
 *
 * ## Three non-competing anchors
 *
 * `.claude/DESIGN.md` §1.1: the **status badges** anchor the page, `grand_total`
 * anchors the money region, and the **next-step button** anchors the action
 * region. None of them is in the other's way, which is what makes a dense screen
 * readable.
 *
 * ## Four fields that are not what they look like
 *
 * - **`placed_by_username` is null for an online order** (§4) → *"Customer"*,
 *   never blank.
 * - **`billing_address` is always null** (§9) → *"Same as shipping"*. No editor,
 *   because no surface sends one.
 * - **`staff_note` has no API write path** (§9) → read-only, with a line saying
 *   where it comes from. An editor that cannot save is worse than no editor.
 * - **`closed_at` is absent from the §4 model list** but stamped by §7 and
 *   added in v1.0.1. Rendered when present; reported as open question 39.
 *
 * ## The fee panel is keyed
 *
 * `FormWrapper` reads `initial` **once, at mount**. The fee panel's initial
 * value is the order's current fee, so after a successful change the panel has
 * to remount or it would keep showing the old number in its field. The `key` is
 * the fee itself.
 *
 * ### Output contract
 *
 * Loading is a two-column skeleton shaped like the real thing, so the layout
 * does not jump. **Not-found** is its own state with a way back to the queue —
 * a deleted order and a mistyped URL land in the same place, and both need the
 * same exit. Request-failed offers a retry. Read-only is `staff_note` and the
 * frozen lines. Conflicting-edits is the transition panel's, which closes its
 * dialogue when somebody else has moved the order. Permission-denied is N/A.
 */
export function ModuleOrderView() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const order = useOrder(id);

  return (
    <ModuleErrorBoundary moduleName="Order" resetKeys={[id]}>
      <Stack gap="md" p="lg">
        <Anchor component={Link} href="/orders" size="xs">
          <Group gap={4} wrap="nowrap">
            <ArrowLeftIcon size={12} />
            All orders
          </Group>
        </Anchor>

        {order.isPending ? (
          <OrderSkeleton />
        ) : order.isError || !order.data ? (
          <Stack align="flex-start" gap="sm">
            <Text fw={600} fz="h4">
              That order could not be opened
            </Text>
            <Text c="dimmed" size="sm">
              It may have been removed, or the address may be wrong. Nothing has
              changed.
            </Text>
            <Group gap="xs">
              <Button
                onClick={() => void order.refetch()}
                size="xs"
                variant="default"
              >
                Try again
              </Button>
              <Button
                component={Link}
                href="/orders"
                size="xs"
                variant="subtle"
              >
                Back to the queue
              </Button>
            </Group>
          </Stack>
        ) : (
          <OrderDetail order={order.data} />
        )}
      </Stack>
    </ModuleErrorBoundary>
  );
}

function OrderDetail({ order }: { order: OrderAdminDetail }) {
  return (
    <Stack gap="md">
      {/* The header. Identity, the two statuses that decide everything, and
          where it came from. */}
      <Stack gap={6}>
        <Group gap="sm" wrap="wrap">
          <Group gap={6} wrap="nowrap">
            <Box c="dimmed" style={{ lineHeight: 0 }}>
              <ReceiptIcon aria-hidden size={16} />
            </Box>
            <Text ff="var(--font-mono)" fw={700} fz="h4">
              {order.order_number}
            </Text>
          </Group>

          <StatusBadge tones={ORDER_STATUS_TONES} value={order.status} />
          <StatusBadge
            tones={PAYMENT_STATUS_TONES}
            value={order.payment_status}
          />
          <StatusBadge tones={CHANNEL_TONES} value={order.channel} />
        </Group>

        <Group gap="md" wrap="wrap">
          <Group gap={4} wrap="nowrap">
            <Box c="dimmed" style={{ lineHeight: 0 }}>
              <UsersIcon aria-hidden size={12} />
            </Box>
            <Text fz="xs">{order.customer_name}</Text>
            <Text c="dimmed" fz="xs">
              {order.customer_email}
            </Text>
          </Group>

          <Text c="dimmed" fz="xs">
            Placed {formatBsWithGregorian(order.placed_at_bs, order.placed_at)}
          </Text>

          <Text c="dimmed" fz="xs">
            {/* Null means the customer placed it themselves. */}
            Taken by {order.placed_by_username ?? PLACED_BY_CUSTOMER}
          </Text>
        </Group>

        {/*
          YELLOW composition: there is no per-customer order endpoint, but the
          queue's `?q=` covers the customer's email — so the customer's order
          history is one link away, out of two endpoints that do not know about
          each other.
        */}
        <Anchor
          component={Link}
          href={`/orders?q=${encodeURIComponent(order.customer_email)}`}
          size="xs"
        >
          Other orders from this customer
        </Anchor>
      </Stack>

      <Box
        style={{
          alignItems: "start",
          display: "grid",
          gap: "var(--mantine-spacing-lg)",
          // Two columns from `md` up; one below, record first. Written as a
          // grid rather than Mantine's `Grid` because the right column has to
          // be `position: sticky`, which needs a real grid item.
          gridTemplateColumns: "minmax(0, 1fr)",
        }}
        className={classes.layout}
      >
        {/* ── Left: the record ─────────────────────────────────────────── */}
        <Stack gap="lg">
          <FormSection title="Money">
            <MoneyBlock order={order} />
          </FormSection>

          <FormSection
            action={
              <Text c="dimmed" fz="xs">
                Prices as charged
              </Text>
            }
            description="Frozen when the order was placed. Later catalogue changes do not affect it."
            title="Lines"
          >
            <OrderItems items={order.items} />
          </FormSection>

          <FormSection title="Delivering to">
            <Stack gap={2}>
              <Text fz="xs" fw={500}>
                {order.shipping_address.recipient_name}
              </Text>
              <Text fz="xs">{order.shipping_address.phone}</Text>
              <Text fz="xs">
                {[
                  order.shipping_address.street,
                  order.shipping_address.city,
                  order.shipping_address.district,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </Text>
              {order.shipping_address.landmark ? (
                <Text c="dimmed" fz="xs">
                  {order.shipping_address.landmark}
                </Text>
              ) : null}

              <Text c="dimmed" fz={10} mt={4}>
                Billing address: {BILLING_SAME_AS_SHIPPING}
              </Text>
            </Stack>
          </FormSection>

          {order.customer_note ? (
            <FormSection title="What the customer said">
              <Text fz="xs" fs="italic">
                &ldquo;{order.customer_note}&rdquo;
              </Text>
            </FormSection>
          ) : null}

          {order.staff_note ? (
            <FormSection title="Internal note">
              <Stack gap={2}>
                <Text fz="xs">{order.staff_note}</Text>
                {/* No editor. There is no write path for this field. */}
                <Text c="dimmed" fz={10}>
                  {STAFF_NOTE_READ_ONLY}
                </Text>
              </Stack>
            </FormSection>
          ) : null}

          <FormSection
            description="What the customer sees on their order."
            title="History"
          >
            <OrderTimeline entries={order.timeline} />
          </FormSection>
        </Stack>

        {/* ── Right: the work ──────────────────────────────────────────── */}
        <Box className={classes.rail}>
          <Stack gap="lg">
            <FormSection title="Next step">
              <TransitionPanel order={order} />
            </FormSection>

            <FormSection title="Delivery fee">
              {/* Keyed on the fee: `FormWrapper` reads `initial` once at mount,
                  so a saved change has to remount the panel or its field would
                  keep the old number. */}
              <DeliveryFeePanel key={order.delivery_fee} order={order} />
            </FormSection>

            <FormSection
              description="Oldest first. Every record is permanent."
              title="Money received"
            >
              <PaymentPanel order={order} />
            </FormSection>

            {order.closed_at ? (
              <Badge color="gray" size="sm" variant="outline">
                Closed{" "}
                {formatBsWithGregorian(order.closed_at_bs, order.closed_at)}
              </Badge>
            ) : null}
          </Stack>
        </Box>
      </Box>
    </Stack>
  );
}

function OrderSkeleton() {
  return (
    <Stack gap="md">
      <Skeleton height={28} radius="sm" width={280} />
      <Group gap="lg" wrap="nowrap">
        <Stack gap="md" style={{ flex: 2 }}>
          <Skeleton height={120} radius="sm" />
          <Skeleton height={160} radius="sm" />
        </Stack>
        <Stack gap="md" style={{ flex: 1 }}>
          <Skeleton height={90} radius="sm" />
          <Skeleton height={120} radius="sm" />
        </Stack>
      </Group>
    </Stack>
  );
}

export default ModuleOrderView;
