"use client";

import { useAppMutation } from "@peppermint/admin";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { isRefund } from "@/lib/money";
import { isPageOutOfRange } from "@/lib/pagination";
import { lowStockKeys, stockMovementKeys } from "@/modules/catalogue";
import { customerActivityKeys } from "@/modules/customers";

import * as api from "./orders.api";
import { ordersRefusalFor } from "./orders.constants";
import { orderCustomerKeys, orderKeys, orderVariantKeys } from "./orders.keys";
import type {
  FeeInput,
  OrderQueueFilters,
  PaymentInput,
  PlaceInput,
  TransitionInput,
} from "./orders.types";

/**
 * The orders module's data layer.
 *
 * ## The asymmetry that shapes this whole file
 *
 * §3: *"Cancel, return, fee, and transition responses carry the full refreshed
 * order detail — re-render from the response, no follow-up GET needed."*
 * **Payments are not in that list**, and §7 says explicitly to re-fetch.
 *
 * So `useTransitionOrder` and `useSetDeliveryFee` **write the response into the
 * detail cache** (`setQueryData`) and invalidate only the queue, while
 * `useAddPayment` **invalidates the detail**. Getting that backwards leaves
 * `payment_status` and `amount_paid` stale on screen immediately after the one
 * action that changed them.
 *
 * All three still invalidate the queue, because the row's status, payment badge
 * and total are on it.
 */

/**
 * The queue.
 *
 * `throwOnError: false` is not enough on its own — the **404 for an
 * out-of-range page** has to be read as an empty page rather than a failure
 * (`inventory` §9, and the same DRF paginator serves `orders`). A bookmarked
 * page 3, or a filter that narrowed the result, is the ordinary way to hit it,
 * and an error screen over a list that is merely shorter is the wrong answer.
 *
 * A 404 on **page 1** is still a real failure — a bad base path, a broken
 * route — so the page number is the discriminator, which is the whole of
 * `isPageOutOfRange`.
 */
export function useOrderQueue(
  page: number,
  pageSize: number,
  filters: OrderQueueFilters,
) {
  const query = useQuery({
    queryKey: orderKeys.list({ page, pageSize, ...filters }),
    queryFn: () => api.listOrders(page, pageSize, filters),
    retry: false,
  });

  const outOfRange = isPageOutOfRange(statusOf(query.error), page);

  return {
    ...query,
    /** An out-of-range page reads as empty, never as broken. */
    rows: outOfRange ? [] : (query.data?.rows ?? []),
    total: outOfRange ? 0 : (query.data?.total ?? 0),
    isPageOutOfRange: outOfRange,
    /** True only for a failure that is genuinely a failure. */
    isRealError: query.isError && !outOfRange,
  };
}

/**
 * The HTTP status off a rejection.
 *
 * The fixture server throws the envelope without a `response`, so the status
 * has to be inferred from the code — which is what keeps the out-of-range path
 * exercisable before the cutover.
 */
function statusOf(error: unknown): number | undefined {
  if (!error) return undefined;
  const shape = error as {
    response?: { status?: number };
    error?: { code?: string };
  };
  if (shape.response?.status) return shape.response.status;
  return shape.error?.code === "NOT_FOUND" ? 404 : undefined;
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: orderKeys.detail(id),
    queryFn: () => api.getOrder(id),
    enabled: Boolean(id),
  });
}

/**
 * Drive one edge of the machine.
 *
 * **No success notification.** The status badge in the header changes, the
 * timeline gains a row, and the next-step button becomes a different button —
 * three visible confirmations. A toast saying "order confirmed" over a screen
 * that visibly just confirmed it is noise (`.claude/DESIGN.md` §1.7).
 *
 * The consequence *was* stated — before the press, in the confirmation, which is
 * where `.claude/DESIGN.md` §1.10 puts it.
 */
export function useTransitionOrder(id: string) {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (input: TransitionInput) => api.transitionOrder(id, input),
    errorMessage: ordersRefusalFor,
    onSuccess: (order) => {
      // The response *is* the refreshed order — writing it straight in avoids a
      // round trip the contract says is unnecessary.
      queryClient.setQueryData(orderKeys.detail(id), order);
      void queryClient.invalidateQueries({ queryKey: orderKeys.lists() });

      /**
       * A cancel or a return moves stock in **another module's** cache.
       *
       * `orders` §7: entering `cancelled` or `returned` *"restores every line's
       * stock through the inventory ledger (reference = the order number)"*.
       * The confirmation names that consequence, which is exactly why leaving
       * the stock caches alone is worse than saying nothing: the operator has
       * been told the shelves moved, and an already-loaded ledger or low-stock
       * queue would still show the pre-restoration figure as fact.
       *
       * Invalidated rather than written, because the movement rows and the new
       * on-hand total are not in this response — only the order is.
       */
      // The two states by name, not `isTerminal` — they coincide today, but a
      // future terminal status that does *not* restore stock would make the
      // shorthand quietly wrong. The contract names these two.
      if (order.status === "cancelled" || order.status === "returned") {
        void queryClient.invalidateQueries({
          queryKey: stockMovementKeys.lists(),
        });
        void queryClient.invalidateQueries({ queryKey: lowStockKeys.lists() });
      }
    },
  });
}

/**
 * Set the delivery fee.
 *
 * Notifies on success, unlike a transition — because the visible change is a
 * number moving in a block of four numbers, which is easy to miss, and because
 * the interesting consequence (`payment_status` may have flipped) is somewhere
 * else on the screen entirely.
 */
export function useSetDeliveryFee(id: string) {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (input: FeeInput) => api.setDeliveryFee(id, input),
    successMessage: "Delivery fee saved.",
    errorMessage: ordersRefusalFor,
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(id), order);
      void queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
    },
  });
}

/**
 * Record a payment fact.
 *
 * **This is the one that invalidates the detail**, because the response carries
 * only the record — `payment_status` and `amount_paid` are re-derived server-side
 * and arrive nowhere in it.
 */
export function useAddPayment(id: string) {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (input: PaymentInput) => api.addPayment(id, input),
    successMessage: (record) =>
      isRefund(record.amount) ? "Refund recorded." : "Payment recorded.",
    errorMessage: ordersRefusalFor,
    invalidateKeys: [orderKeys.lists()],
    onSuccess: () => {
      // Not `invalidateKeys`, because this one must resolve before the ledger
      // re-renders — a stale `payment_status` beside a new record is the exact
      // confusion this endpoint's asymmetry causes.
      void queryClient.invalidateQueries({ queryKey: orderKeys.detail(id) });
    },
  });
}

/**
 * Place an order for a customer.
 *
 * No `successMessage`: the caller navigates to the new order, and a toast
 * arriving on the order's own page to say it was created is a second answer to a
 * question the page already answers.
 */
export function usePlaceOrder() {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (input: PlaceInput) => api.placeOrder(input),
    // Two codes are handled by the form instead, because a sentence is the
    // wrong shape for them — see `ordersRefusalFor`.
    errorMessage: ordersRefusalFor,
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(order.id), order);
      void queryClient.invalidateQueries({ queryKey: orderKeys.lists() });

      /**
       * Placement reaches two other modules.
       *
       * `orders` §"place": one call produces *"per-line stock consumption …
       * [and] the customer's `order_placed` activity event"*. So a counter sale
       * keyed in here moves the stock figures the catalogue shows and adds a
       * row to the customer's timeline — neither of which is in this response,
       * and both of which an operator may already have open in another tab.
       */
      void queryClient.invalidateQueries({
        queryKey: stockMovementKeys.lists(),
      });
      void queryClient.invalidateQueries({ queryKey: lowStockKeys.lists() });
      void queryClient.invalidateQueries({
        queryKey: customerActivityKeys.lists(),
      });
    },
  });
}

/**
 * The customer picker's server search.
 *
 * Debounced by the caller, keyed by the term, and `enabled` only once the term
 * is long enough to be worth a request — the shop will have more customers than
 * one page holds, so this cannot be a client-side filter.
 */
export function useCustomerSearch(term: string) {
  return useQuery({
    queryKey: orderCustomerKeys.list({ q: term }),
    queryFn: () => api.searchCustomers(term),
    // An empty term returns the first page, which is a useful starting list.
    staleTime: 30_000,
  });
}

export function useProductSearch(term: string) {
  return useQuery({
    queryKey: orderVariantKeys.list({ q: term }),
    queryFn: () => api.searchProducts(term),
    staleTime: 30_000,
  });
}

/**
 * One product's variants — the **second** call of the two-step picker.
 *
 * `enabled` off the id, because there is no product selected until the operator
 * picks one, and the product list carries no variants to show in the meantime.
 */
export function useProductVariants(productId: string | null) {
  return useQuery({
    queryKey: orderVariantKeys.detail(productId ?? "none"),
    queryFn: () => api.listVariantsForProduct(productId as string),
    enabled: Boolean(productId),
  });
}
