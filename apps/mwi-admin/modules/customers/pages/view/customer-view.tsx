"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import {
  DataTableShell,
  FormSection,
  ModuleErrorBoundary,
  openReasonConfirmModal,
  StatusBadge,
} from "@peppermint/admin";
import "@peppermint/ui/styles/datatable.css";
import {
  Anchor,
  Badge,
  Box,
  Button,
  Group,
  modals,
  Skeleton,
  Stack,
  Text,
  VisuallyHidden,
} from "@peppermint/ui";
import { ArrowLeftIcon, MapPinIcon, UsersIcon } from "@peppermint/ui/icons";

import { formatGregorian } from "@/lib/bs";
import { DEFAULT_PAGE_SIZE } from "@/lib/pagination";

import * as api from "../../customers.api";
import { ACTIVITY_COLUMNS } from "../../customers.columns";
import {
  BLOCK_CONSEQUENCE,
  CUSTOMER_ACCESS_TONES,
  GENDER_LABELS,
  NO_WISHLIST_OR_REVIEWS_NOTE,
  ordersForCustomerHref,
  PREFERRED_CHANNEL_LABELS,
  RESTORE_CONSEQUENCE,
} from "../../customers.constants";
import { customerActivityKeys } from "../../customers.keys";
import {
  useBlockCustomer,
  useCustomer,
  useRestoreCustomer,
} from "../../customers.hooks";
import type {
  ActivityEventAdmin,
  Address,
  CustomerAdminDetail,
} from "../../customers.types";

/**
 * `/customers/[id]` — one shopper's account: identity, consents, addresses,
 * and everything they have done.
 *
 * **The question:** who is this shopper, and should they still be able to
 * buy?
 *
 * ## Read-only oversight, with exactly one lever
 *
 * `customers` §9: no admin edit of the profile, no admin view of a
 * wishlist or reviews. Every field below is text; the only control on the
 * whole page is the header's Block/Restore button. `NO_WISHLIST_OR_REVIEWS_NOTE`
 * says so directly rather than leaving the two facts implicit. The Activity
 * section's `metadata` rendering (a consent change's before/after pair, or a
 * generic key/value list) lives in `customers.columns.tsx`'s
 * `ActivityDetail`, not here — it is the table's own cell, not a page
 * region.
 *
 * ## Block and restore are not symmetrical
 *
 * §7: block's `reason` is **required** — `openReasonConfirmModal` is built
 * for exactly this, and it is the primitive roughly thirty other call sites
 * across this codebase already use for a consequential act. Restore's
 * `reason` is **optional**, so it gets the plainer `modals.openConfirmModal`
 * (no reason field collected at all — sending none is valid, since the field
 * is optional on the wire) — the same distinction `DevicesSection` draws
 * between "a reason is recorded against somebody else's record" and "this
 * one is not."
 *
 * Both mutations write the response straight into the detail cache
 * (`customers.hooks.ts`) — §7 is explicit that both return the full
 * `CustomerAdminDetail`, so there is no follow-up GET and the badge and
 * button below update from the same response that confirmed the act.
 *
 * ## The YELLOW win: two endpoints that do not know about each other
 *
 * `customers` has no per-customer order endpoint, but the order queue's
 * `?q=` covers customer email (`orders` §3) — so "Other orders from this
 * customer" is a link, not a query this module makes. `ordersForCustomerHref`
 * builds it; `pages/view/order-view.tsx` carries the mirror image of this
 * same link.
 *
 * ### Output contract
 *
 * Loading is a skeleton shaped like the real page. Not-found and
 * request-failed share one recovery screen, same as `order-view.tsx` — a
 * removed customer and a mistyped id both need the same exit, and neither
 * screen can tell the two apart from a bare `NOT_FOUND`. Pending-mutation is
 * the header button's own loading state. Permission-denied is N/A.
 * Read-only is the whole page outside the header button.
 */
export function ModuleCustomerView() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const customer = useCustomer(id);

  return (
    <ModuleErrorBoundary moduleName="Customer" resetKeys={[id]}>
      <VisuallyHidden component="h1">Customer profile</VisuallyHidden>
      <Stack gap="md" p="lg">
        <Anchor component={Link} href="/customers" size="xs">
          <Group gap={4} wrap="nowrap">
            <ArrowLeftIcon size={12} />
            All customers
          </Group>
        </Anchor>

        {customer.isPending ? (
          <CustomerSkeleton />
        ) : customer.isError || !customer.data ? (
          <Stack align="flex-start" gap="sm">
            <Text fw={600} fz="h4">
              That customer could not be opened
            </Text>
            <Text c="dimmed" size="sm">
              The account may have been removed, or the link may be wrong.
              Nothing has changed.
            </Text>
            <Group gap="xs">
              <Button
                onClick={() => void customer.refetch()}
                size="xs"
                variant="default"
              >
                Try again
              </Button>
              <Button
                component={Link}
                href="/customers"
                size="xs"
                variant="subtle"
              >
                Back to customers
              </Button>
            </Group>
          </Stack>
        ) : (
          <CustomerDetail customer={customer.data} id={id} />
        )}
      </Stack>
    </ModuleErrorBoundary>
  );
}

function CustomerDetail({
  customer,
  id,
}: {
  customer: CustomerAdminDetail;
  id: string;
}) {
  return (
    <Stack gap="lg">
      <Stack gap={6}>
        <Group gap="sm" wrap="wrap">
          <Group gap={6} wrap="nowrap">
            <Box c="dimmed" style={{ lineHeight: 0 }}>
              <UsersIcon aria-hidden size={16} />
            </Box>
            <Text fw={700} fz="h4">
              {customer.name || "—"}
            </Text>
          </Group>

          <StatusBadge
            tones={CUSTOMER_ACCESS_TONES}
            value={customer.is_active ? "active" : "blocked"}
          />

          <AccessControl customer={customer} id={id} />
        </Group>

        <Group gap="md" wrap="wrap">
          <Text c="dimmed" fz="xs">
            {customer.email}
          </Text>
          <Text c="dimmed" fz="xs">
            {customer.phone}
          </Text>
          <Anchor
            component={Link}
            href={ordersForCustomerHref(customer.email)}
            size="xs"
          >
            Other orders from this customer
          </Anchor>
        </Group>
      </Stack>

      <FormSection title="Identity">
        <Stack gap={6}>
          <Field label="Email" value={customer.email} />
          <Field label="Phone" value={customer.phone} />
          <Field label="Gender" value={GENDER_LABELS[customer.gender]} />
          <Field
            label="Date of birth"
            value={formatGregorian(customer.date_of_birth)}
          />
          {!customer.is_active ? (
            <Field label="Blocked reason" value={customer.blocked_reason} />
          ) : null}
        </Stack>
      </FormSection>

      <FormSection title="Consents">
        <Stack gap={6}>
          <Field
            label="Newsletter"
            value={customer.newsletter_opt_in ? "Subscribed" : "Not subscribed"}
          />
          <Field
            label="Marketing"
            value={customer.marketing_opt_in ? "Subscribed" : "Not subscribed"}
          />
          <Field
            label="Preferred channel"
            value={PREFERRED_CHANNEL_LABELS[customer.preferred_channel]}
          />
        </Stack>
      </FormSection>

      <FormSection
        description={
          customer.addresses.length === 0 ? "No saved addresses." : undefined
        }
        title="Addresses"
      >
        {customer.addresses.length > 0 ? (
          <Stack gap="sm">
            {customer.addresses.map((address) => (
              <AddressCard address={address} key={address.id} />
            ))}
          </Stack>
        ) : null}
      </FormSection>

      <FormSection description={NO_WISHLIST_OR_REVIEWS_NOTE} title="Activity">
        <DataTableShell<ActivityEventAdmin>
          columns={ACTIVITY_COLUMNS}
          dataKey="rows"
          defaultPageSize={DEFAULT_PAGE_SIZE}
          disableActions
          enableServerQuery
          hideToolbar
          moduleInfo={{ name: "customer-activity", label: "Activity" }}
          paginationKey="meta"
          queryGetFn={async (queryParams) => {
            const { rows, total } = await api.listActivity(
              id,
              queryParams?.page ?? 1,
              queryParams?.pageSize ?? DEFAULT_PAGE_SIZE,
            );
            return { rows, meta: { total } };
          }}
          // Flat string tuple, not `.list({ id })` — `DataTableShellProps.queryKey`
          // is `string | readonly string[]`. Same constraint and the same fix as
          // `catalogue/stock`'s ledger (`stock.tsx`'s sibling, `stock-ledger.tsx`).
          queryKey={[...customerActivityKeys.lists(), id]}
        />
      </FormSection>
    </Stack>
  );
}

function AccessControl({
  customer,
  id,
}: {
  customer: CustomerAdminDetail;
  id: string;
}) {
  const block = useBlockCustomer(id);
  const restore = useRestoreCustomer(id);

  if (customer.is_active) {
    return (
      <Button
        color="red"
        loading={block.isPending}
        onClick={() =>
          openReasonConfirmModal({
            confirmLabel: "Block the customer",
            consequence: BLOCK_CONSEQUENCE,
            destructive: true,
            onConfirm: (reason) => block.mutateAsync({ reason }),
            reasonDescription:
              "Recorded against the account. The customer never sees it.",
            title: "Block this customer",
          })
        }
        size="xs"
      >
        Block…
      </Button>
    );
  }

  return (
    <Button
      loading={restore.isPending}
      onClick={() =>
        modals.openConfirmModal({
          children: <Text size="sm">{RESTORE_CONSEQUENCE}</Text>,
          labels: { cancel: "Cancel", confirm: "Restore access" },
          onConfirm: () => restore.mutate({}),
          // The shared theme zeroes modal body padding — restored on `styles.inner`,
          // the documented seam for `openConfirmModal` (CLAUDE.md → Styling → Modals).
          styles: { inner: { padding: "var(--mantine-spacing-md)" } },
          title: "Restore this customer's access?",
        })
      }
      size="xs"
      variant="default"
    >
      Restore access
    </Button>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <Group gap={6} justify="space-between" wrap="wrap">
      <Text c="dimmed" fz="xs">
        {label}
      </Text>
      <Text fz="xs">{value || "—"}</Text>
    </Group>
  );
}

function AddressCard({ address }: { address: Address }) {
  return (
    <Box
      p="sm"
      style={{
        border: "1px solid var(--mantine-color-default-border)",
        borderRadius: "var(--mantine-radius-sm)",
      }}
    >
      <Stack gap={4}>
        <Group gap={6} justify="space-between" wrap="wrap">
          <Group gap={6} wrap="nowrap">
            <MapPinIcon aria-hidden size={13} />
            <Text fw={600} fz="xs">
              {address.label || "Address"}
            </Text>
          </Group>
          <Group gap={4}>
            {address.is_default_shipping ? (
              <Badge color="gray" size="xs" variant="outline">
                Default shipping
              </Badge>
            ) : null}
            {address.is_default_billing ? (
              <Badge color="gray" size="xs" variant="outline">
                Default billing
              </Badge>
            ) : null}
          </Group>
        </Group>
        <Text fz="xs" fw={500}>
          {address.recipient_name}
        </Text>
        <Text fz="xs">{address.phone}</Text>
        <Text fz="xs">
          {[address.street, address.city, address.district]
            .filter(Boolean)
            .join(", ")}
        </Text>
        {address.landmark ? (
          <Text c="dimmed" fz="xs">
            {address.landmark}
          </Text>
        ) : null}
      </Stack>
    </Box>
  );
}

function CustomerSkeleton() {
  return (
    <Stack gap="md">
      <Skeleton height={28} radius="sm" width={280} />
      <Skeleton height={16} radius="sm" width={180} />
      <Skeleton height={120} radius="sm" />
      <Skeleton height={160} radius="sm" />
      <Skeleton height={200} radius="sm" />
    </Stack>
  );
}

export default ModuleCustomerView;
