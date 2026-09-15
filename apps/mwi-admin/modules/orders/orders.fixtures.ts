import type { ListParams } from "@peppermint/admin";

import {
  compareMoney,
  multiplyMoney,
  sumMoney,
  toMoneyString,
} from "@/lib/money";

import { ORDERS_ERROR, TRANSITIONS } from "./orders.constants";
import type {
  CustomerOption,
  FeeInput,
  OrderAdminDetail,
  OrderAdminRow,
  OrderStatus,
  PaymentInput,
  PaymentRecord,
  PaymentStatus,
  PlaceInput,
  TimelineEntry,
  TransitionInput,
  VariantOption,
} from "./orders.types";

/**
 * The stand-in for the `orders` staff surface.
 *
 * **Delete in the same commit that swaps the `orders.api.ts` bodies** (Phase 10).
 *
 * ## It runs the machine, derives the money, and refuses like the real one
 *
 * A fixture that accepted everything would leave every consequence unexercised —
 * and the consequences are the whole domain here. This one:
 *
 * - **enforces the status machine** from `TRANSITIONS`, so
 *   `ORDERS_ORDER_TRANSITION_INVALID` is reachable by pressing a stale button;
 * - **derives `payment_status`** by §5's four rules on every write, so the
 *   *"a fee makes a paid order part-paid"* behaviour actually happens;
 * - **writes a timeline row** per transition and per fee change — including the
 *   `from_status === to_status` row a fee produces, which is the one the UI has
 *   to render as a fee event rather than a bogus transition;
 * - **restores stock and stamps `closed_at`** on `cancelled`/`returned`;
 * - **refuses a fee** once the order leaves `pending`/`confirmed`;
 * - **refuses a placement** whose line exceeds stock, creating nothing.
 *
 * | Exercise | How |
 * | --- | --- |
 * | the whole machine | walk MW-2026-000041 pending → delivered |
 * | `ORDERS_ORDER_FEE_LOCKED` | set a fee on the processing order |
 * | fee flips paid → part-paid | pay MW-2026-000042 in full, then add a fee |
 * | `refunded` | cancel MW-2026-000042, then add a negative payment |
 * | `ORDERS_CHECKOUT_STOCK_INSUFFICIENT` | place 20 of the low-stock variant |
 * | `ORDERS_PAYMENT_AMOUNT_INVALID` | submit a zero amount |
 * | a fee row on the timeline | set a fee twice |
 *
 * State is module-scoped and in memory: it resets on reload.
 */

const uuid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `fixture-${Math.random().toString(36).slice(2, 10)}`;

/**
 * A Bikram Sambat twin.
 *
 * **Not a conversion.** `lib/bs.ts` converts nothing on purpose — BS↔AD is a
 * published lookup table, not an algorithm — and neither does this. It returns
 * a plausible fixed twin so the two-line date cell is exercised, and the real
 * values come from the server at the cutover.
 */
const bs = (day: number) => ({
  year: 2083,
  month: 5,
  day,
  month_name: "Bhadra",
  display: `2083 Bhadra ${day}`,
});

const money = (value: number) => value.toFixed(2);

/** The 13/113 extraction, exactly as §3 describes it. */
/**
 * The informational 13/113 share of the subtotal (§4) — a share, not a sum, so
 * it is the one money value here that genuinely divides. Rounded to two places
 * at the end, which is what the backend serialises.
 */
const vatOf = (subtotal: string) => money((Number(subtotal) * 13) / 113);

// ─── Seed ────────────────────────────────────────────────────────────────────

const V_ZEPHYRUS_16 = "e4f5a6b7-c8d9-4ea0-9f10-2b3c4d5e6f70";
const V_ZEPHYRUS_32 = "e4f5a6b7-c8d9-4ea0-9f10-2b3c4d5e6f71";
const V_HUB = "f5a6b7c8-d9ea-4fb0-8a10-2c3d4e5f6a70";

const CUSTOMERS: CustomerOption[] = [
  {
    id: "c1000001-0000-4000-8000-000000000001",
    name: "Sita Sharma",
    email: "sita@example.com",
    phone: "9812345678",
  },
  {
    id: "c1000001-0000-4000-8000-000000000002",
    name: "Bikash Tamang",
    email: "bikash@example.com",
    phone: "9807654321",
  },
  {
    id: "c1000001-0000-4000-8000-000000000003",
    name: "अनिता गुरुङ",
    email: "anita@example.com",
    phone: "9841122334",
  },
];

/** Stock on hand per variant, so a placement can actually be refused. */
const stock: Record<string, number> = {
  [V_ZEPHYRUS_16]: 4,
  [V_ZEPHYRUS_32]: 1,
  [V_HUB]: 40,
};

const VARIANTS: VariantOption[] = [
  {
    variant: V_ZEPHYRUS_16,
    product_name: "ASUS ROG Zephyrus G14",
    variant_suffix: "16GB / 1TB / Eclipse Grey",
    sku: "ZEP-G14-16-1TB-EG",
    unit_price: "250000.00",
    stock_cached: stock[V_ZEPHYRUS_16]!,
  },
  {
    variant: V_ZEPHYRUS_32,
    product_name: "ASUS ROG Zephyrus G14",
    variant_suffix: "32GB / 1TB / Moonlight White",
    sku: "ZEP-G14-32-1TB-MW",
    unit_price: "298000.00",
    stock_cached: stock[V_ZEPHYRUS_32]!,
  },
  {
    variant: V_HUB,
    product_name: "Anker 7-in-1 USB-C Hub",
    variant_suffix: "",
    sku: "ANK-HUB-7",
    unit_price: "6500.00",
    stock_cached: stock[V_HUB]!,
  },
];

const PRODUCTS = [
  {
    id: "3f8e2a10-6c1d-4b7a-9e52-8d4f0a1b2c3d",
    name: "ASUS ROG Zephyrus G14",
    variant_count: 2,
    variants: [V_ZEPHYRUS_16, V_ZEPHYRUS_32],
  },
  {
    id: "f5a6b7c8-d9ea-4fb0-8a10-2c3d4e5f6a7b",
    name: "Anker 7-in-1 USB-C Hub",
    variant_count: 1,
    variants: [V_HUB],
  },
];

const ADDRESS = {
  label: "Home",
  recipient_name: "Sita Sharma",
  phone: "9812345678",
  street: "Baluwatar-4",
  city: "Kathmandu",
  district: "Kathmandu",
  landmark: "Opposite the pharmacy",
};

function seedOrder(input: {
  number: string;
  status: OrderStatus;
  channel: OrderAdminRow["channel"];
  customerIndex: number;
  day: number;
  lines: { variant: string; quantity: number }[];
  delivery_fee?: string;
  payments?: PaymentRecord[];
  placed_by?: string | null;
  staff_note?: string;
}): OrderAdminDetail {
  const customer = CUSTOMERS[input.customerIndex]!;
  const items = input.lines.map((line) => {
    const variant = VARIANTS.find((row) => row.variant === line.variant)!;
    return {
      id: uuid(),
      variant: line.variant,
      product_name: variant.product_name,
      variant_suffix: variant.variant_suffix,
      sku: variant.sku,
      unit_price: variant.unit_price,
      quantity: line.quantity,
      line_total: multiplyMoney(variant.unit_price, line.quantity),
    };
  });

  const subtotal = sumMoney(items.map((item) => item.line_total));
  const fee = input.delivery_fee ?? "0.00";
  const payments = input.payments ?? [];

  const order: OrderAdminDetail = {
    id: uuid(),
    order_number: input.number,
    status: input.status,
    payment_status: "unpaid",
    grand_total: sumMoney([subtotal, fee]),
    item_count: items.length,
    placed_at: `2026-09-${String(input.day).padStart(2, "0")}T04:30:00Z`,
    placed_at_bs: bs(input.day - 13),
    customer: customer.id,
    customer_email: customer.email,
    customer_name: customer.name,
    channel: input.channel,
    shipping_address: ADDRESS,
    billing_address: null,
    subtotal,
    vat_amount: vatOf(subtotal),
    delivery_fee: toMoneyString(fee),
    customer_note: "",
    delivered_at: null,
    delivered_at_bs: null,
    closed_at: null,
    closed_at_bs: null,
    items,
    timeline: [
      {
        from_status: "",
        to_status: "pending",
        actor_type: input.channel === "online" ? "customer" : "staff",
        actor_label:
          input.channel === "online"
            ? customer.email
            : (input.placed_by ?? "ram"),
        note: "",
        created_at: `2026-09-${String(input.day).padStart(2, "0")}T04:30:00Z`,
        created_at_bs: bs(input.day - 13),
      },
    ],
    amount_paid: sumMoney(payments.map((payment) => payment.amount)),
    staff_note: input.staff_note ?? "",
    placed_by_username: input.placed_by ?? null,
    payments,
  };

  order.payment_status = derivePaymentStatus(order);
  return order;
}

const state = {
  orders: [] as OrderAdminDetail[],
};

state.orders = [
  // Pending, online, unpaid — the intake case, and the whole machine walkable.
  seedOrder({
    number: "MW-2026-000041",
    status: "pending",
    channel: "online",
    customerIndex: 0,
    day: 14,
    lines: [{ variant: V_ZEPHYRUS_16, quantity: 1 }],
  }),
  // Confirmed, phone, part-paid — the fee is still settable, so the
  // "paid becomes part-paid" behaviour is reachable here.
  seedOrder({
    number: "MW-2026-000042",
    status: "confirmed",
    channel: "phone",
    customerIndex: 1,
    day: 13,
    lines: [
      { variant: V_ZEPHYRUS_32, quantity: 1 },
      { variant: V_HUB, quantity: 2 },
    ],
    delivery_fee: "500.00",
    placed_by: "ram",
    payments: [
      {
        id: uuid(),
        amount: "100000.00",
        method: "cash",
        reference: "",
        recorded_by_username: "ram",
        created_at: "2026-09-13T05:10:00Z",
      },
    ],
    // Set outside the API — which is the point of rendering it read-only.
    staff_note: "Customer will collect from the counter on Friday.",
  }),
  // Processing — the fee is locked, so ORDERS_ORDER_FEE_LOCKED is reachable.
  seedOrder({
    number: "MW-2026-000043",
    status: "processing",
    channel: "walk_in",
    customerIndex: 2,
    day: 12,
    lines: [{ variant: V_HUB, quantity: 3 }],
    delivery_fee: "0.00",
    placed_by: "sita.owner",
  }),
  // Delivered and fully paid — the terminal-good case, and where a return
  // request can be recorded.
  seedOrder({
    number: "MW-2026-000044",
    status: "delivered",
    channel: "online",
    customerIndex: 0,
    day: 8,
    lines: [{ variant: V_HUB, quantity: 1 }],
    payments: [
      {
        id: uuid(),
        amount: "6500.00",
        method: "cod",
        reference: "",
        recorded_by_username: "ram",
        created_at: "2026-09-09T11:00:00Z",
      },
    ],
  }),
];

/** §5's four rules, in order. The order matters. */
function derivePaymentStatus(order: OrderAdminDetail): PaymentStatus {
  const net = sumMoney(order.payments.map((payment) => payment.amount));
  const closed = order.status === "cancelled" || order.status === "returned";
  const nothingNet = compareMoney(net, "0.00") <= 0;

  if (nothingNet && order.payments.length > 0 && closed) return "refunded";
  if (nothingNet) return "unpaid";
  if (compareMoney(net, order.grand_total) < 0) return "partial";
  return "paid";
}

function recompute(order: OrderAdminDetail): void {
  const subtotal = sumMoney(order.items.map((item) => item.line_total));
  order.subtotal = subtotal;
  order.vat_amount = vatOf(subtotal);
  order.grand_total = sumMoney([subtotal, order.delivery_fee]);
  order.amount_paid = sumMoney(order.payments.map((payment) => payment.amount));
  order.payment_status = derivePaymentStatus(order);
}

function require(id: string): OrderAdminDetail {
  const order = state.orders.find((row) => row.id === id);
  if (!order) throw ORDERS_ERROR("NOT_FOUND");
  return order;
}

/**
 * Narrow a stored order to exactly what `GET /orders/` returns.
 *
 * The fields are listed out rather than spread. `{ ...order }` would satisfy
 * the return type — `OrderAdminDetail` extends `OrderAdminRow` — while handing
 * the queue every detail-only field as well: addresses, payments, the timeline.
 * Nothing could *read* them without a type error, but the fixture would be
 * quietly more generous than the endpoint, and the one job of this layer is to
 * behave like the endpoint. A queue that renders from a field the real list
 * response does not carry should break here, not at the Phase 10 cutover.
 */
function toRow(order: OrderAdminDetail): OrderAdminRow {
  return {
    id: order.id,
    order_number: order.order_number,
    status: order.status,
    payment_status: order.payment_status,
    grand_total: order.grand_total,
    item_count: order.item_count,
    placed_at: order.placed_at,
    placed_at_bs: order.placed_at_bs,
    customer: order.customer,
    customer_email: order.customer_email,
    customer_name: order.customer_name,
    channel: order.channel,
  };
}

function appendTimeline(
  order: OrderAdminDetail,
  entry: Omit<TimelineEntry, "created_at" | "created_at_bs">,
): void {
  order.timeline.push({
    ...entry,
    created_at: new Date().toISOString(),
    created_at_bs: bs(15),
  });
}

// ─── The queue ───────────────────────────────────────────────────────────────

export function listOrders(params: ListParams): {
  rows: OrderAdminRow[];
  total: number;
} {
  const filters = (params.filters ?? {}) as Record<string, unknown>;
  let rows = state.orders.map(toRow);

  if (filters.status) {
    rows = rows.filter((row) => row.status === filters.status);
  }
  if (filters.payment_status) {
    rows = rows.filter((row) => row.payment_status === filters.payment_status);
  }
  if (filters.q) {
    // Order number, customer email and customer name — exactly the three §3
    // names, so the "paste a number and it opens" path is exercisable.
    const q = String(filters.q).toLowerCase();
    rows = rows.filter(
      (row) =>
        row.order_number.toLowerCase().includes(q) ||
        row.customer_email.toLowerCase().includes(q) ||
        row.customer_name.toLowerCase().includes(q),
    );
  }

  // Newest first, fixed. There is no ordering param.
  rows.sort((a, b) => b.placed_at.localeCompare(a.placed_at));

  const pageSize = Number(filters.page_size ?? 20);
  const page = params.page ?? 1;
  const start = (page - 1) * pageSize;

  // An out-of-range page is a 404 on this backend, not an empty list — so the
  // fixture behaves that way and `isPageOutOfRange` is exercised.
  if (page > 1 && start >= rows.length) throw ORDERS_ERROR("NOT_FOUND");

  return { rows: rows.slice(start, start + pageSize), total: rows.length };
}

export function getOrder(id: string): OrderAdminDetail {
  return structuredClone(require(id));
}

// ─── The machine ─────────────────────────────────────────────────────────────

export function transitionOrder(
  id: string,
  input: TransitionInput,
): OrderAdminDetail {
  const order = require(id);

  const allowed = TRANSITIONS[order.status]?.some(
    (edge) => edge.to === input.to_status,
  );
  if (!allowed) throw ORDERS_ERROR("ORDERS_ORDER_TRANSITION_INVALID");

  const from = order.status;
  order.status = input.to_status;

  appendTimeline(order, {
    from_status: from,
    to_status: input.to_status,
    actor_type: "staff",
    actor_label: "ram",
    note: input.note ?? "",
  });

  if (input.to_status === "delivered" && from === "shipped") {
    order.delivered_at = new Date().toISOString();
    order.delivered_at_bs = bs(15);
  }

  if (input.to_status === "cancelled" || input.to_status === "returned") {
    // The cross-app side effect: every line goes back on the shelf.
    for (const item of order.items) {
      stock[item.variant] = (stock[item.variant] ?? 0) + item.quantity;
    }
    order.closed_at = new Date().toISOString();
    order.closed_at_bs = bs(15);
  }

  recompute(order);
  return structuredClone(order);
}

export function setDeliveryFee(id: string, input: FeeInput): OrderAdminDetail {
  const order = require(id);

  if (order.status !== "pending" && order.status !== "confirmed") {
    throw ORDERS_ERROR("ORDERS_ORDER_FEE_LOCKED");
  }
  if (compareMoney(input.delivery_fee, "0.00") < 0) {
    throw ORDERS_ERROR("VALIDATION_ERROR", {
      delivery_fee: ["A delivery fee cannot be negative."],
    });
  }

  order.delivery_fee = toMoneyString(input.delivery_fee);

  // A fee change appears as a timeline row whose from and to are the same —
  // the row the UI must render as a fee event and not a transition.
  appendTimeline(order, {
    from_status: order.status,
    to_status: order.status,
    actor_type: "staff",
    actor_label: "ram",
    note: input.note ?? "",
  });

  // Recompute *after* the fee lands: this is what flips a paid order to
  // part-paid, and it is the behaviour the fee form warns about.
  recompute(order);
  return structuredClone(order);
}

export function addPayment(id: string, input: PaymentInput): PaymentRecord {
  const order = require(id);

  if (compareMoney(input.amount, "0.00") === 0) {
    throw ORDERS_ERROR("ORDERS_PAYMENT_AMOUNT_INVALID");
  }

  const record: PaymentRecord = {
    id: uuid(),
    amount: toMoneyString(input.amount),
    method: input.method,
    reference: input.reference ?? "",
    recorded_by_username: "ram",
    created_at: new Date().toISOString(),
  };

  // Oldest first — the right order for a ledger.
  order.payments.push(record);
  recompute(order);

  // Only the record comes back. The caller must invalidate the order, which is
  // the asymmetry `orders.api.ts` documents.
  return record;
}

export function placeOrder(input: PlaceInput): OrderAdminDetail {
  if (input.items.length === 0) {
    throw ORDERS_ERROR("ORDERS_PLACE_ITEMS_INVALID", {
      items: ["Add at least one line."],
    });
  }

  for (const line of input.items) {
    const variant = VARIANTS.find((row) => row.variant === line.variant);
    if (!variant) {
      throw ORDERS_ERROR("ORDERS_PLACE_ITEMS_INVALID", {
        variant: [line.variant],
      });
    }
    if (line.quantity < 1 || line.quantity > 20) {
      throw ORDERS_ERROR("ORDERS_CART_QUANTITY_INVALID");
    }
    // The whole placement is refused, and nothing is created — which is the
    // part the error message has to say.
    if ((stock[line.variant] ?? 0) < line.quantity) {
      throw ORDERS_ERROR("ORDERS_CHECKOUT_STOCK_INSUFFICIENT", {
        sku: [variant.sku],
      });
    }
  }

  const customer = CUSTOMERS.find((row) => row.id === input.customer);
  if (!customer) throw ORDERS_ERROR("NOT_FOUND");

  const next = String(41 + state.orders.length + 1).padStart(6, "0");
  const order = seedOrder({
    number: `MW-2026-${next}`,
    status: "pending",
    channel: input.channel,
    customerIndex: CUSTOMERS.indexOf(customer),
    day: 15,
    lines: input.items,
    placed_by: "ram",
  });

  order.shipping_address = {
    label: input.shipping_address.label ?? "",
    recipient_name: input.shipping_address.recipient_name,
    phone: input.shipping_address.phone,
    street: input.shipping_address.street,
    city: input.shipping_address.city,
    district: input.shipping_address.district,
    landmark: input.shipping_address.landmark ?? "",
  };
  order.customer_note = input.customer_note ?? "";

  // Stock is consumed in the same transaction as the placement.
  for (const line of input.items) {
    stock[line.variant] = (stock[line.variant] ?? 0) - line.quantity;
  }

  state.orders.push(order);
  return structuredClone(order);
}

// ─── The two pickers ─────────────────────────────────────────────────────────

export function searchCustomers(q: string): CustomerOption[] {
  const term = q.trim().toLowerCase();
  if (!term) return CUSTOMERS;
  return CUSTOMERS.filter(
    (row) =>
      row.name.toLowerCase().includes(term) ||
      row.email.toLowerCase().includes(term) ||
      row.phone.includes(term),
  );
}

export function searchProducts(
  q: string,
): { id: string; name: string; variant_count: number }[] {
  const term = q.trim().toLowerCase();
  return PRODUCTS.filter(
    (product) =>
      !term ||
      product.name.toLowerCase().includes(term) ||
      // `?q=` matches a variant SKU too, which is how a shop actually looks
      // something up.
      product.variants.some((variant) =>
        VARIANTS.find(
          (row) =>
            row.variant === variant && row.sku.toLowerCase().includes(term),
        ),
      ),
  ).map(({ id, name, variant_count }) => ({ id, name, variant_count }));
}

export function listVariantsForProduct(productId: string): VariantOption[] {
  const product = PRODUCTS.find((row) => row.id === productId);
  if (!product) throw ORDERS_ERROR("NOT_FOUND");
  return product.variants.map((id) => {
    const variant = VARIANTS.find((row) => row.variant === id)!;
    // Live stock, so the picker shows what a placement will actually accept.
    return { ...variant, stock_cached: stock[id] ?? 0 };
  });
}
