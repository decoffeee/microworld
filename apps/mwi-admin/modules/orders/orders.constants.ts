import type { StatusToneMap } from "@peppermint/admin";

import type { ApiErrorDetails } from "@/lib/types";

import type {
  OrderChannel,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "./orders.types";

/**
 * The orders domain's vocabulary — and the status machine, which is the most
 * load-bearing table in the app.
 */

export const ORDERS_HEADING = "Orders";

export const ORDERS_LEAD = "Which orders are stuck, unpaid, or urgent?";

// ─── Tones ───────────────────────────────────────────────────────────────────
//
// `design-system.md` §1 gives colour two jobs here: **ink** and **red**. The
// stance pair has no job in this app. So three tones carry thirty-two states,
// and the **word** is always the discriminator:
//
//   red   — bad news, or money is wrong
//   ink   — on the hook: a human owes this something
//   gray  — done, or waiting on somebody else
//
// That is the doctrine, not a shortfall (`.claude/DESIGN.md` §1.9, Layer 4):
// colour answers *does this need me?*, the word answers *what is it?*

export const ORDER_STATUS_TONES = {
  pending: {
    label: "Pending",
    color: "ink",
    description: "Just arrived. Nobody has looked at it yet.",
  },
  confirmed: {
    label: "Confirmed",
    color: "ink",
    description: "Accepted, not yet being picked.",
  },
  processing: {
    label: "Processing",
    color: "ink",
    description: "Being picked and packed.",
  },
  shipped: {
    label: "Shipped",
    color: "gray",
    description: "With the courier. Waiting on them, not on us.",
  },
  delivered: {
    label: "Delivered",
    color: "gray",
    description: "Finished.",
  },
  cancelled: {
    label: "Cancelled",
    color: "red",
    description: "Stock was returned to the shelf.",
  },
  return_requested: {
    label: "Return asked",
    color: "red",
    description: "The customer wants to send it back.",
  },
  returned: {
    label: "Returned",
    color: "red",
    description: "Came back. Stock was returned to the shelf.",
  },
} satisfies StatusToneMap<OrderStatus>;

export const PAYMENT_STATUS_TONES = {
  unpaid: { label: "Unpaid", color: "gray", description: "Nothing received." },
  partial: {
    label: "Part paid",
    color: "ink",
    description: "Some money in, not all of it.",
  },
  paid: { label: "Paid", color: "gray", description: "Settled in full." },
  refunded: {
    label: "Refunded",
    color: "red",
    description: "Money went back out.",
  },
} satisfies StatusToneMap<PaymentStatus>;

/**
 * All three grey. The channel is not a state and nothing is wrong with any of
 * them — the word is the whole of the information.
 */
export const CHANNEL_TONES = {
  online: {
    label: "Online",
    color: "gray",
    description: "Placed by the customer on the shop.",
  },
  phone: {
    label: "Phone",
    color: "gray",
    description: "Taken over the phone by staff.",
  },
  walk_in: {
    label: "Walk-in",
    color: "gray",
    description: "Taken at the counter.",
  },
} satisfies StatusToneMap<OrderChannel>;

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  bank_transfer: "Bank transfer",
  cod: "Cash on delivery",
  other: "Other",
};

// ─── The status machine ──────────────────────────────────────────────────────

/**
 * One edge of the machine.
 *
 * `driver` records who the contract says owns the edge — but a "customer" edge
 * **may also be driven by staff** (§5), which is how a phoned-in cancellation or
 * return request gets recorded. So it is not a permission; it is context for
 * the button's copy.
 */
export interface TransitionEdge {
  to: OrderStatus;
  /** The button's label. Names the act, never "Confirm". */
  label: string;
  driver: "staff" | "customer";
  /**
   * What the operator is told **before** pressing it.
   *
   * Every edge with a side effect the screen cannot show has one, because
   * `.claude/DESIGN.md` §1.10 asks a confirmation to explain consequences
   * rather than ask for certainty.
   */
  consequence?: string;
  /** Red button, and a confirmation. */
  destructive?: boolean;
}

/**
 * **The whole machine, in one place.**
 *
 * §5 lists the edges and the transition endpoint accepts **nothing else**. This
 * table is the single source for both the buttons and their confirm copy, so a
 * label and its consequence cannot disagree — and so that adding an edge is one
 * edit rather than a search.
 *
 * `cancelled` and `returned` are terminal: no key, so no buttons.
 *
 * > **Render only the edges reachable from the current status.** A stale screen
 * > posting an outdated transition gets a 400 and **never a double apply** — the
 * > order row is locked server-side — but offering an edge that cannot be taken
 * > is a button that exists to fail.
 */
export const TRANSITIONS: Partial<Record<OrderStatus, TransitionEdge[]>> = {
  pending: [
    { to: "confirmed", label: "Confirm the order", driver: "staff" },
    {
      to: "cancelled",
      label: "Cancel the order",
      driver: "customer",
      destructive: true,
      consequence: STOCK_RESTORED_CONSEQUENCE(),
    },
  ],
  confirmed: [
    { to: "processing", label: "Start picking", driver: "staff" },
    {
      to: "cancelled",
      label: "Cancel the order",
      driver: "customer",
      destructive: true,
      consequence: STOCK_RESTORED_CONSEQUENCE(),
    },
  ],
  processing: [
    { to: "shipped", label: "Mark as shipped", driver: "staff" },
    {
      to: "cancelled",
      label: "Cancel the order",
      driver: "staff",
      destructive: true,
      consequence: STOCK_RESTORED_CONSEQUENCE(),
    },
  ],
  shipped: [
    {
      to: "delivered",
      label: "Mark as delivered",
      driver: "staff",
      consequence:
        "The delivery date is stamped now and cannot be changed afterwards.",
    },
  ],
  delivered: [
    {
      to: "return_requested",
      label: "Record a return request",
      driver: "customer",
      consequence:
        "Use this when the customer asks to send it back by phone or at the counter. Nothing moves yet.",
    },
  ],
  return_requested: [
    {
      to: "returned",
      label: "Accept the return",
      driver: "staff",
      destructive: true,
      consequence: STOCK_RESTORED_CONSEQUENCE(),
    },
    {
      to: "delivered",
      label: "Reject the return",
      driver: "staff",
      consequence:
        "The order stands as delivered. The delivery date is left as it was.",
    },
  ],
};

/**
 * The cross-app side effect an operator cannot see from this screen.
 *
 * §7: entering `cancelled` or `returned` *"restores every line's stock in the
 * inventory ledger (reference = the order number), stamps `closed_at`, and
 * re-derives `payment_status`."*
 *
 * Three consequences in another app, from one button here. A confirmation that
 * did not name them would be asking for certainty about something invisible.
 *
 * A function rather than a constant only so it can be referenced above its own
 * declaration — the table reads better with the edges in machine order.
 */
function STOCK_RESTORED_CONSEQUENCE(): string {
  return "Every line goes back onto the shelf in the stock ledger, the payment status is worked out again, and the order closes for good — the closing date is stamped now and there is no transition back out. The customer sees this on their order.";
}

/** Whether an order has reached a state nothing can be driven from. */
export function isTerminal(status: OrderStatus): boolean {
  return !TRANSITIONS[status]?.length;
}

// ─── The things the screen has to say out loud ───────────────────────────────

/** Why the note field is not a scratchpad. */
export const TRANSITION_NOTE_LABEL = "Note — the customer sees this";

export const TRANSITION_NOTE_DESCRIPTION =
  "This lands on the order the customer can read. There is no internal note field on this action.";

/**
 * Why `vat_amount` is a parenthetical and not a line in the sum.
 *
 * §3: *"Displayed prices are VAT-inclusive; `vat_amount` is the extracted
 * 13/113 share of `subtotal` — an informational invoice line, **not tax
 * accounting**. `grand_total = subtotal + delivery_fee`."*
 */
export const VAT_NOTE = "included in the prices above, not added to them";

/** Why the fee field disappears, and what it does while it is there. */
export const FEE_UNLOCKED_NOTE =
  "Set while the order is pending or confirmed. It can be changed as often as needed until picking starts.";

export const FEE_LOCKED_NOTE = "The delivery fee is fixed once picking starts.";

/**
 * The consequence nobody predicts from a fee field.
 *
 * Adding a fee raises `grand_total`, and `payment_status` is re-derived from
 * the net against it — so a fully paid order becomes part-paid.
 */
export const FEE_REDERIVES_NOTE =
  "Adding a fee raises the total, so an order that was fully paid becomes part-paid.";

/** The whole of what a payment fact is, before anybody submits one. */
export const PAYMENT_IRREVERSIBLE_NOTE =
  "Payment records are permanent — there is no edit and no delete. A mistake is fixed by adding an opposite record, not by changing this one.";

export const PAYMENT_REFUND_NOTE =
  "A refund is a negative record. Choose Money out.";

/** `staff_note` renders, and cannot be written. */
export const STAFF_NOTE_READ_ONLY =
  "Set outside this console. There is no way to change it from here.";

/** `billing_address` is always null. */
export const BILLING_SAME_AS_SHIPPING = "Same as shipping";

/** `placed_by_username` is null on an online order. */
export const PLACED_BY_CUSTOMER = "Customer";

/** Why the queue has no date filter. */
export const NO_DATE_FILTER_NOTE =
  "There is no date filter yet — search by order number, customer name or email.";

/** Staff placement, and the two things about it that are not obvious. */
export const PLACEMENT_ADDRESS_NOTE =
  "Typed from what the caller says. A customer's saved addresses are deliberately not used for an order staff place.";

export const PLACEMENT_STOCK_NOTE =
  "If any line is short of stock the whole order is refused — nothing is placed and nothing is reserved.";

/** The bound §7 puts on a line. */
export const MAX_LINE_QUANTITY = 20;

// ─── Reading an error ────────────────────────────────────────────────────────

/** Every code the staff surface emits. From the digest's Error codes table. */
export type OrdersErrorCode =
  | "ORDERS_PLACE_ITEMS_INVALID"
  | "ORDERS_CART_QUANTITY_INVALID"
  | "ORDERS_CART_ITEM_UNAVAILABLE"
  | "ORDERS_CHECKOUT_STOCK_INSUFFICIENT"
  | "ORDERS_ORDER_FEE_LOCKED"
  | "ORDERS_ORDER_TRANSITION_INVALID"
  | "ORDERS_PAYMENT_AMOUNT_INVALID"
  | "VALIDATION_ERROR"
  | "PERMISSION_DENIED"
  | "AUTHENTICATION_FAILED"
  | "NOT_FOUND";

interface ApiErrorShape {
  response?: {
    data?: { error?: { code?: string; details?: ApiErrorDetails } };
  };
  error?: { code?: string; details?: ApiErrorDetails };
}

/**
 * The `error.code` from a rejection.
 *
 * Reads the Axios shape and the fixture shape, so every branch is exercised
 * under fixtures rather than first meeting real data at the cutover.
 */
export function ordersErrorCode(error: unknown): OrdersErrorCode | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  const code = shape?.response?.data?.error?.code ?? shape?.error?.code;
  return code as OrdersErrorCode | undefined;
}

export function ordersErrorDetails(
  error: unknown,
): ApiErrorDetails | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  return shape?.response?.data?.error?.details ?? shape?.error?.details;
}

/** Builds a rejection in the envelope's shape — used by the fixture server. */
export function ORDERS_ERROR(
  code: OrdersErrorCode,
  details: ApiErrorDetails = {},
): Error & ApiErrorShape {
  const error = new Error(code) as Error & ApiErrorShape;
  error.error = { code, details };
  return error;
}

/**
 * The sentence for a failed write.
 *
 * Two codes are deliberately absent, because a sentence is the wrong shape for
 * them: `ORDERS_CHECKOUT_STOCK_INSUFFICIENT` flags a **row** (and must say that
 * nothing was placed), and `ORDERS_ORDER_TRANSITION_INVALID` is a refresh
 * prompt, not a message about the operator's input.
 */
export function ordersRefusalFor(error: unknown): string {
  switch (ordersErrorCode(error)) {
    case "ORDERS_ORDER_FEE_LOCKED":
      return "The delivery fee is already fixed — this order has left pending.";
    case "ORDERS_PAYMENT_AMOUNT_INVALID":
      return "Enter an amount other than zero.";
    case "ORDERS_CART_QUANTITY_INVALID":
      return `Each line takes between 1 and ${MAX_LINE_QUANTITY}.`;
    case "ORDERS_CART_ITEM_UNAVAILABLE":
      return "One of the lines is no longer on sale.";
    case "ORDERS_PLACE_ITEMS_INVALID":
      return "Add at least one line the shop still sells.";
    case "NOT_FOUND":
      return "That order no longer exists.";
    case "PERMISSION_DENIED":
      return "You are not allowed to do that.";
    default:
      return "That could not be saved.";
  }
}
