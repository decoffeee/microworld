"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";

import {
  DataTableShell,
  ModuleErrorBoundary,
  statusOptions,
  type DataTableShellTab,
} from "@peppermint/admin";
import { Button, Stack, Text } from "@peppermint/ui";
import { PlusIcon } from "@peppermint/ui/icons";

import { DEFAULT_PAGE_SIZE } from "@/lib/pagination";

import * as api from "./orders.api";
import { ORDER_COLUMNS } from "./orders.columns";
import {
  NO_DATE_FILTER_NOTE,
  ORDER_STATUS_TONES,
  ORDERS_HEADING,
  ORDERS_LEAD,
} from "./orders.constants";
import { orderKeys } from "./orders.keys";
import type {
  OrderAdminRow,
  OrderQueueFilters,
  OrderStatus,
} from "./orders.types";

import "@peppermint/ui/styles/datatable.css";

/**
 * `/orders` — the fulfilment queue.
 *
 * **The question:** which orders are stuck, unpaid, or urgent?
 *
 * ## The shell owns the fetching, and that is the point
 *
 * `DataTableShell` takes a `queryKey` and a `queryGetFn(params)` and owns page,
 * search, filters, tabs, column visibility, density and selection — all of it.
 * Passing it `records` and holding the page in local state would be rebuilding
 * the primitive around it, which is what CLAUDE.md's Framework Primitives
 * section exists to stop.
 *
 * `enableServerQuery` because every one of those belongs on the wire here: the
 * queue is paginated server-side and `?status=`, `?payment_status=` and `?q=`
 * are server filters.
 *
 * ## The tab strip *is* the queue
 *
 * Eight statuses, built from `ORDER_STATUS_TONES` through `statusOptions`, so a
 * tab's label and its badge can only change in one place. §3 confirms
 * `?status=` and `?payment_status=` are **validated** server-side, which is why
 * the tabs come from the enum and never from free text — unlike `customers`,
 * whose `?status=` fails open into "all".
 *
 * An operator works one tab at a time, which is also why three tones carry
 * eight statuses without ambiguity: inside a tab there is nothing to compare
 * against.
 *
 * ## Opening an order
 *
 * `basePath="/orders"` with `sustained` off sends the shell's **Review** action
 * to `/orders/<id>`, which is the detail route. Review, not Edit: an order is
 * opened and then acted on, and the shell's Edit would go to a `/<id>/edit`
 * route this module deliberately does not have.
 *
 * `order_number` is also a link in its own cell, because the number *is* the
 * identity and that is what an operator points at.
 *
 * > **Searching by number finds the order; it does not address it.** §9: no
 * > endpoint fetches an order by `order_number`. An earlier draft offered a
 * > one-press "open the exact match" affordance above the table — dropped,
 * > because `DataTableShell` takes no children and exposes its resolved rows
 * > only to its own subtree, so reading them would have meant a second copy of
 * > the query for a shortcut that saves one click on a row already on screen.
 *
 * ## No sort, anywhere
 *
 * The queue is **newest first, fixed** (§3) and no admin list in this backend
 * takes an ordering param. No column is `sortable`, because a header that
 * silently does nothing is worse than a static one.
 *
 * ## No date filter, and the screen says so
 *
 * §9, open question 5: neither order list accepts a date range or
 * `?fiscal_year=`. A fulfilment queue with no date filter is genuinely hard to
 * operate, and the honest response is to say so rather than ship a picker that
 * cannot be wired.
 *
 * ### Output contract
 *
 * Loading, empty, no-results, paging, search, selection and request-failed are
 * all the shell's. Permission-denied is N/A: any `is_staff` account reaches all
 * six of these endpoints, which is itself open question 1.
 */
export function ModuleOrders() {
  const searchParams = useSearchParams();

  const tabs = useMemo<DataTableShellTab<OrderAdminRow>[]>(
    () => [
      { label: "All" },
      ...statusOptions(ORDER_STATUS_TONES).map((option) => ({
        label: option.label,
        filter: { status: option.value as OrderStatus },
      })),
    ],
    [],
  );

  return (
    <ModuleErrorBoundary moduleName="Orders">
      <Stack gap="md" p="lg">
        <DataTableShell<OrderAdminRow>
          basePath="/orders"
          columns={ORDER_COLUMNS}
          dataKey="rows"
          defaultPageSize={DEFAULT_PAGE_SIZE}
          enableServerQuery
          headerRight={
            <Button
              component={Link}
              href="/orders/new"
              leftSection={<PlusIcon size={14} />}
            >
              Take an order
            </Button>
          }
          linkComponent={Link}
          moduleInfo={{
            name: "order",
            label: ORDERS_HEADING,
            description: ORDERS_LEAD,
          }}
          paginationKey="meta"
          queryGetFn={async (params) => {
            const filters = (params?.filters ?? {}) as OrderQueueFilters;
            const { rows, total } = await api.listOrders(
              params?.page ?? 1,
              params?.pageSize ?? DEFAULT_PAGE_SIZE,
              {
                status: filters.status,
                payment_status: filters.payment_status,
                q: params?.search?.trim() || undefined,
              },
            );
            // `dataKey` and `paginationKey` are dot paths into this.
            return { rows, meta: { total } };
          }}
          queryKey={orderKeys.lists()}
          /**
           * `?q=` in the address seeds the search box.
           *
           * There is **no per-customer order endpoint** — so the customer
           * profile's "orders by this customer" link is this queue filtered by
           * their email, which `?q=` covers (§3). Without this the link landed
           * on the unfiltered queue: an affordance that looks like it works and
           * does not, which is worse than not offering it.
           *
           * Seeded once, not controlled. The operator then owns the box, and a
           * URL that kept overriding what they typed would be a different and
           * more annoying bug.
           */
          initialSearch={searchParams.get("q") ?? undefined}
          searchPlaceholder="Order number, customer name or email"
          // What `?q=` actually covers. An operator who types a phone number
          // into a box that never searched phone numbers gets silence, and has
          // to be able to see why (§3: order number, customer email, customer
          // name — typo-tolerant on the name).
          searchScopeLabel="the order number, customer name and customer email"
          tabs={tabs}
        />

        <Text c="dimmed" size="xs">
          {NO_DATE_FILTER_NOTE}
        </Text>
      </Stack>
    </ModuleErrorBoundary>
  );
}

export default ModuleOrders;
