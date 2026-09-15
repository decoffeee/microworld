import { DEFAULT_PAGE_SIZE } from "@/lib/pagination";

import { STOCK_ERROR } from "./stock.constants";
import type {
  Availability,
  LowStockVariant,
  StockMovement,
  StockMovementPayload,
} from "./stock.types";

/**
 * The stand-in for `inventory`'s three stock endpoints, plus the
 * fixture-only `getVariantSummary` — see `stock.api.ts`'s docblock on that
 * one for why it exists without a real endpoint behind it.
 *
 * Same posture as `taxonomy.fixtures.ts`: it enforces the rules the real API
 * enforces — `INVENTORY_STOCK_QUANTITY_INVALID`, `INVENTORY_STOCK_INSUFFICIENT`,
 * the reserved-reason `VALIDATION_ERROR`, and an out-of-range page's plain
 * `NOT_FOUND` (404) — so every branch the screens handle is reachable under
 * fixtures rather than first met at the Phase 10 cutover.
 *
 * ## The seed proves the three exclusion rules, not just the tones
 *
 * A draft product's variant, and an inactive variant of a published
 * product, are both seeded looking otherwise eligible (low stock, a real
 * threshold) — so "never appears in the queue" is something the fixture
 * actually has to get right, not just something the type system allows.
 * A fourth variant is comfortably in stock and excluded from the queue for
 * that reason alone, while still resolving through `getVariantSummary` —
 * the case a direct ledger link is most likely to hit.
 *
 * State is module-scoped and in memory: it resets on reload, which is what
 * a fixture server should do.
 */

const uuid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `fixture-${Math.random().toString(36).slice(2, 10)}`;

interface SeedProduct {
  id: string;
  name: string;
  status: "draft" | "published" | "archived";
}

interface SeedVariant {
  id: string;
  product_id: string;
  sku: string;
  name_suffix: string;
  /** Overwritten below, once every movement is seeded — see the bottom of this file. */
  stock_cached: number;
  low_stock_threshold: number;
  is_active: boolean;
}

// ─── Seed: a small, real-looking shop ─────────────────────────────────────────

const P_ZENBOOK = "p0000001-0000-4000-8000-000000000001";
const P_IPHONE = "p0000001-0000-4000-8000-000000000002";
const P_WATCH = "p0000001-0000-4000-8000-000000000003";
const P_MONITOR = "p0000001-0000-4000-8000-000000000004";
const P_HEADSET_DRAFT = "p0000001-0000-4000-8000-000000000005";
const P_CHARGER = "p0000001-0000-4000-8000-000000000006";

const products: SeedProduct[] = [
  { id: P_ZENBOOK, name: "Asus Zenbook 14 OLED", status: "published" },
  { id: P_IPHONE, name: "Apple iPhone 15", status: "published" },
  { id: P_WATCH, name: "Samsung Galaxy Watch 6", status: "published" },
  { id: P_MONITOR, name: "LG UltraGear 27GP850", status: "published" },
  // Draft — its variant must never reach the queue, however low its stock.
  { id: P_HEADSET_DRAFT, name: "Logitech G Pro X Headset", status: "draft" },
  { id: P_CHARGER, name: "Anker 65W GaN Charger", status: "published" },
];

const productsById = new Map(products.map((product) => [product.id, product]));

const V_ZENBOOK_16 = "v0000001-0000-4000-8000-000000000001";
const V_ZENBOOK_32 = "v0000001-0000-4000-8000-000000000002";
const V_IPHONE_128_BLACK = "v0000001-0000-4000-8000-000000000003";
const V_IPHONE_256_BLUE = "v0000001-0000-4000-8000-000000000004";
const V_WATCH_44_SILVER = "v0000001-0000-4000-8000-000000000005";
const V_MONITOR = "v0000001-0000-4000-8000-000000000006";
const V_HEADSET = "v0000001-0000-4000-8000-000000000007";
const V_CHARGER_INACTIVE = "v0000001-0000-4000-8000-000000000008";

let variants: SeedVariant[] = [
  {
    id: V_ZENBOOK_16,
    product_id: P_ZENBOOK,
    sku: "ZB14-OLED-16-512",
    name_suffix: "16GB / 512GB · Pine Grey",
    stock_cached: 0,
    low_stock_threshold: 5,
    is_active: true,
  },
  {
    id: V_ZENBOOK_32,
    product_id: P_ZENBOOK,
    sku: "ZB14-OLED-32-1024",
    name_suffix: "32GB / 1TB · Pine Grey",
    stock_cached: 0,
    low_stock_threshold: 5,
    is_active: true,
  },
  // Deep pagination and every reason live on this one — the ledger's main
  // exhibit.
  {
    id: V_IPHONE_128_BLACK,
    product_id: P_IPHONE,
    sku: "IP15-128-BLK",
    name_suffix: "128GB · Black",
    stock_cached: 0,
    low_stock_threshold: 10,
    is_active: true,
  },
  {
    id: V_IPHONE_256_BLUE,
    product_id: P_IPHONE,
    sku: "IP15-256-BLU",
    name_suffix: "256GB · Blue",
    stock_cached: 0,
    low_stock_threshold: 8,
    is_active: true,
  },
  // At the threshold exactly — `stock_cached <= low_stock_threshold` is
  // still low, not in.
  {
    id: V_WATCH_44_SILVER,
    product_id: P_WATCH,
    sku: "GW6-44-SIL",
    name_suffix: "44mm · Silver",
    stock_cached: 0,
    low_stock_threshold: 6,
    is_active: true,
  },
  // Comfortably in stock — absent from the queue, but its ledger is still
  // reachable by a direct link. See `stock.api.ts`'s note on
  // `getVariantSummary`.
  {
    id: V_MONITOR,
    product_id: P_MONITOR,
    sku: "UG27GP850",
    name_suffix: '27" · Nano IPS',
    stock_cached: 0,
    low_stock_threshold: 5,
    is_active: true,
  },
  // Draft product — excluded regardless of stock.
  {
    id: V_HEADSET,
    product_id: P_HEADSET_DRAFT,
    sku: "GPROX-HEADSET",
    name_suffix: "Black",
    stock_cached: 0,
    low_stock_threshold: 5,
    is_active: true,
  },
  // Inactive variant of a published product — excluded regardless of stock.
  {
    id: V_CHARGER_INACTIVE,
    product_id: P_CHARGER,
    sku: "ANKER-65W-GAN2",
    name_suffix: "GaN II",
    stock_cached: 0,
    low_stock_threshold: 5,
    is_active: false,
  },
];

function availabilityFor(variant: SeedVariant): Availability {
  if (variant.stock_cached <= 0) return "out_of_stock";
  if (variant.stock_cached <= variant.low_stock_threshold) return "low_stock";
  return "in_stock";
}

function toLowStockVariant(variant: SeedVariant): LowStockVariant {
  const product = productsById.get(variant.product_id);
  return {
    id: variant.id,
    sku: variant.sku,
    name_suffix: variant.name_suffix,
    stock_cached: variant.stock_cached,
    low_stock_threshold: variant.low_stock_threshold,
    availability: availabilityFor(variant),
    product_id: variant.product_id,
    product_name: product?.name ?? "",
  };
}

function requireVariant(id: string): SeedVariant {
  const variant = variants.find((row) => row.id === id);
  if (!variant) throw STOCK_ERROR("NOT_FOUND");
  return variant;
}

/**
 * DRF's own behaviour, reproduced: an out-of-range page is a plain 404 with
 * no body, so nothing here can report a total for it. `stock.api.ts` is the
 * one place that decides what an out-of-range page *means* to the screen.
 */
function paginate<T>(
  rows: T[],
  page: number,
  pageSize: number,
): { rows: T[]; total: number } {
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (page > totalPages) {
    throw STOCK_ERROR("NOT_FOUND");
  }
  const start = (page - 1) * pageSize;
  return { rows: rows.slice(start, start + pageSize), total };
}

// ─── Movements ────────────────────────────────────────────────────────────────

const movementsByVariant = new Map<string, StockMovement[]>();

function seedMovement(
  variantId: string,
  movement: Omit<StockMovement, "id">,
): void {
  const list = movementsByVariant.get(variantId) ?? [];
  list.push({ id: uuid(), ...movement });
  movementsByVariant.set(variantId, list);
}

function sumQuantity(rows: StockMovement[]): number {
  return rows.reduce((total, row) => total + row.quantity, 0);
}

// Zenbook 16/512 — sold through.
seedMovement(V_ZENBOOK_16, {
  quantity: 5,
  reason: "initial",
  reference: "",
  note: "Opening stock at launch.",
  created_by_username: "sunita.shop",
  created_at: "2026-05-01T03:00:00Z",
});
seedMovement(V_ZENBOOK_16, {
  quantity: -5,
  reason: "sale",
  reference: "ORD-10015",
  note: "",
  created_by_username: null,
  created_at: "2026-07-30T06:20:00Z",
});

// Zenbook 32/1024 — three left.
seedMovement(V_ZENBOOK_32, {
  quantity: 8,
  reason: "initial",
  reference: "",
  note: "Opening stock at launch.",
  created_by_username: "sunita.shop",
  created_at: "2026-05-01T03:00:00Z",
});
seedMovement(V_ZENBOOK_32, {
  quantity: -5,
  reason: "sale",
  reference: "ORD-10091",
  note: "",
  created_by_username: null,
  created_at: "2026-07-10T08:00:00Z",
});

// iPhone 15 · 128GB · Black — the deep ledger. Every one of the six reasons
// appears at least once, so `REASON_TONES` is exercised against real fixture
// data, not just its own definition. Newest-first is a read-time sort, so
// the seed order here does not have to be.
seedMovement(V_IPHONE_128_BLACK, {
  quantity: 25,
  reason: "initial",
  reference: "",
  note: "Opening stock at launch.",
  created_by_username: "sunita.shop",
  created_at: "2026-06-01T04:00:00Z",
});
seedMovement(V_IPHONE_128_BLACK, {
  quantity: 20,
  reason: "goods_received",
  reference: "PO-3381",
  note: "",
  created_by_username: "sunita.shop",
  created_at: "2026-06-18T05:30:00Z",
});
seedMovement(V_IPHONE_128_BLACK, {
  quantity: -30,
  reason: "sale",
  reference: "ORD-10042",
  note: "",
  created_by_username: null,
  created_at: "2026-06-20T09:12:00Z",
});
seedMovement(V_IPHONE_128_BLACK, {
  quantity: -2,
  reason: "damage",
  reference: "",
  note: "Two units water-damaged after a stockroom leak.",
  created_by_username: "sunita.shop",
  created_at: "2026-07-02T10:05:00Z",
});
seedMovement(V_IPHONE_128_BLACK, {
  quantity: -3,
  reason: "correction",
  reference: "",
  note: "Cycle count came up short. No clear cause found.",
  created_by_username: "prakash.admin",
  created_at: "2026-07-15T11:40:00Z",
});
seedMovement(V_IPHONE_128_BLACK, {
  quantity: -3,
  reason: "sale",
  reference: "ORD-10118",
  note: "",
  created_by_username: null,
  created_at: "2026-07-19T13:20:00Z",
});
seedMovement(V_IPHONE_128_BLACK, {
  quantity: 1,
  reason: "cancellation_return",
  reference: "ORD-10118",
  note: "",
  created_by_username: null,
  created_at: "2026-07-20T14:00:00Z",
});
seedMovement(V_IPHONE_128_BLACK, {
  quantity: -6,
  reason: "sale",
  reference: "ORD-10164",
  note: "",
  created_by_username: null,
  created_at: "2026-08-05T15:45:00Z",
});

// iPhone 15 · 256GB · Blue — sold out.
seedMovement(V_IPHONE_256_BLUE, {
  quantity: 8,
  reason: "initial",
  reference: "",
  note: "Opening stock at launch.",
  created_by_username: "sunita.shop",
  created_at: "2026-05-15T03:30:00Z",
});
seedMovement(V_IPHONE_256_BLUE, {
  quantity: -8,
  reason: "sale",
  reference: "ORD-10077",
  note: "",
  created_by_username: null,
  created_at: "2026-07-01T07:10:00Z",
});

// Galaxy Watch 6 · 44mm · Silver — sitting right at the threshold.
seedMovement(V_WATCH_44_SILVER, {
  quantity: 12,
  reason: "initial",
  reference: "",
  note: "Opening stock at launch.",
  created_by_username: "sunita.shop",
  created_at: "2026-05-20T03:00:00Z",
});
seedMovement(V_WATCH_44_SILVER, {
  quantity: -6,
  reason: "sale",
  reference: "ORD-10101",
  note: "",
  created_by_username: null,
  created_at: "2026-07-05T09:00:00Z",
});

// UltraGear monitor — comfortably in stock; not in the queue, but its
// ledger still resolves by direct link.
seedMovement(V_MONITOR, {
  quantity: 40,
  reason: "initial",
  reference: "",
  note: "Opening stock at launch.",
  created_by_username: "sunita.shop",
  created_at: "2026-05-10T03:00:00Z",
});

// Draft product's variant — a minimal ledger of its own; never surfaced by
// the queue while the product stays a draft.
seedMovement(V_HEADSET, {
  quantity: 5,
  reason: "initial",
  reference: "",
  note: "Opening stock, pre-launch.",
  created_by_username: "sunita.shop",
  created_at: "2026-05-01T03:00:00Z",
});

// Inactive variant of a published product — likewise excluded from the
// queue, by `is_active` rather than by the product's status.
seedMovement(V_CHARGER_INACTIVE, {
  quantity: 1,
  reason: "initial",
  reference: "",
  note: "",
  created_by_username: "sunita.shop",
  created_at: "2026-05-01T03:00:00Z",
});

// `stock_cached` is derived from its own movements, never set by hand
// (`inventory` §8: "starts at 0 and only ever changes through a stock
// movement") — so the seed can never drift from the ledger it seeds.
variants = variants.map((variant) => ({
  ...variant,
  stock_cached: sumQuantity(movementsByVariant.get(variant.id) ?? []),
}));

// ─── Low-stock queue ────────────────────────────────────────────────────────

/**
 * `GET /inventory/variants/low-stock/` — active variants of published
 * products, below or at their threshold, lowest stock first.
 */
export function listLowStockVariants(input: {
  page?: number;
  pageSize?: number;
}): { rows: LowStockVariant[]; total: number } {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? DEFAULT_PAGE_SIZE;

  const eligible = variants
    .filter((variant) => variant.is_active)
    .filter(
      (variant) => productsById.get(variant.product_id)?.status === "published",
    )
    .map(toLowStockVariant)
    .filter((variant) => variant.availability !== "in_stock")
    .sort((a, b) => a.stock_cached - b.stock_cached);

  return paginate(eligible, page, pageSize);
}

/**
 * No documented endpoint. Resolves `null` for an unknown id rather than
 * rejecting, so a bad or stale link renders a not-found state instead of a
 * thrown error. See `stock.api.ts`'s docblock on `getVariantSummary`.
 */
export function getVariantSummary(variantId: string): LowStockVariant | null {
  const variant = variants.find((row) => row.id === variantId);
  return variant ? toLowStockVariant(variant) : null;
}

// ─── Ledger ─────────────────────────────────────────────────────────────────

/** `GET /inventory/variants/<id>/stock-movements/` — newest first. */
export function listStockMovements(
  variantId: string,
  input: { page?: number; pageSize?: number },
): { rows: StockMovement[]; total: number } {
  // An unknown variant is a real missing resource — checked on every page,
  // not just page 1, the same distinction `isPageOutOfRange` draws.
  requireVariant(variantId);

  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? DEFAULT_PAGE_SIZE;

  const rows = [...(movementsByVariant.get(variantId) ?? [])].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
  return paginate(rows, page, pageSize);
}

const WRITABLE_REASONS = new Set([
  "initial",
  "goods_received",
  "correction",
  "damage",
]);

/**
 * `POST /inventory/variants/<id>/stock-movements/` → **201**.
 *
 * Row-locked and oversell-guarded in the real API (`inventory` §8) —
 * reproduced here as a simple synchronous check, since a fixture has no
 * concurrent requests to guard against.
 */
export function createStockMovement(
  variantId: string,
  payload: StockMovementPayload,
): StockMovement {
  const variant = requireVariant(variantId);

  if (!WRITABLE_REASONS.has(payload.reason)) {
    // Defensive only — the form never offers `sale`/`cancellation_return`.
    throw STOCK_ERROR("VALIDATION_ERROR", {
      reason: ["That reason is not accepted here."],
    });
  }

  if (payload.quantity === 0) {
    throw STOCK_ERROR("INVENTORY_STOCK_QUANTITY_INVALID");
  }

  const nextStock = variant.stock_cached + payload.quantity;
  if (nextStock < 0) {
    throw STOCK_ERROR("INVENTORY_STOCK_INSUFFICIENT", {
      on_hand: variant.stock_cached,
      requested: Math.abs(payload.quantity),
    });
  }

  variant.stock_cached = nextStock;

  const row: StockMovement = {
    id: uuid(),
    quantity: payload.quantity,
    reason: payload.reason,
    reference: payload.reference,
    note: payload.note,
    // Staff writes carry a username; only order-driven rows are null
    // (`inventory` §8). There is no signed-in operator in the fixture
    // world, so this stands in for "whoever is at the counter".
    created_by_username: "operator",
    created_at: new Date().toISOString(),
  };
  const list = movementsByVariant.get(variantId) ?? [];
  list.push(row);
  movementsByVariant.set(variantId, list);
  return row;
}
