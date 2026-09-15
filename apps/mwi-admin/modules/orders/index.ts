/**
 * The orders module's public surface.
 *
 * Phase 8's overview consumes the queue's counts from here, and Phase 6's
 * customer profile deep-links into `/orders?q=<email>` rather than importing
 * anything — that composition is a URL, not a dependency.
 */

export { ModuleOrders } from "./orders";
export { ModuleOrderNew } from "./pages/new";
export { ModuleOrderView } from "./pages/view";

export {
  useAddPayment,
  useOrder,
  useOrderQueue,
  usePlaceOrder,
  useSetDeliveryFee,
  useTransitionOrder,
} from "./orders.hooks";

export { orderKeys } from "./orders.keys";

export {
  CHANNEL_TONES,
  isTerminal,
  ORDER_STATUS_TONES,
  ordersErrorCode,
  ordersErrorDetails,
  ordersRefusalFor,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_TONES,
  TRANSITIONS,
} from "./orders.constants";

export type { OrdersErrorCode, TransitionEdge } from "./orders.constants";

export type {
  OrderAdminDetail,
  OrderAdminRow,
  OrderChannel,
  OrderItem,
  OrderQueueFilters,
  OrderStatus,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  TimelineEntry,
} from "./orders.types";

/** Exposed for `modules/overview`, which counts orders by status via `meta.count`. */
export { listOrders } from "./orders.api";
