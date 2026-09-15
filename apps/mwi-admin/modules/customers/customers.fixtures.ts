import type { ListParams } from "@peppermint/admin";

import { CUSTOMERS_ERROR } from "./customers.constants";
import type {
  ActivityEventAdmin,
  Address,
  BlockInput,
  CustomerAdminDetail,
  CustomerAdminRow,
  RestoreInput,
} from "./customers.types";

/**
 * The stand-in for the `customers` admin oversight surface.
 *
 * **Delete in the same commit that swaps `customers.api.ts`'s bodies**
 * (Phase 10).
 *
 * It enforces the two refusals the contract documents — blocking an
 * already-blocked customer, restoring one that is not blocked — so both
 * `CUSTOMERS_CUSTOMER_ALREADY_BLOCKED` and `CUSTOMERS_CUSTOMER_NOT_BLOCKED`
 * are reachable by pressing a stale button, and it derives `blocked_reason`
 * exactly as `customers` §7 describes: set on block, cleared on restore.
 *
 * **`?q=`'s typo tolerance on the name is not reproduced.** §7 documents it
 * as a server-side property (almost certainly a trigram or fuzzy index) that
 * a substring filter cannot approximate honestly — reproducing "typo
 * tolerant" with, say, a Levenshtein distance of 1 would teach this module
 * to expect a specific algorithm the real backend may not use. The fixture
 * does a plain case-insensitive substring match instead, which exercises
 * every other part of the filter (name, email, phone) faithfully.
 *
 * State is module-scoped and in memory: it resets on reload.
 */

const uuid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `fixture-${Math.random().toString(36).slice(2, 10)}`;

function address(
  input: Omit<Address, "id" | "created_at" | "updated_at">,
): Address {
  return {
    id: uuid(),
    created_at: "2026-01-10T08:00:00Z",
    updated_at: "2026-01-10T08:00:00Z",
    ...input,
  };
}

const state = {
  customers: [
    {
      id: "c1000001-0000-4000-8000-000000000001",
      email: "sita@example.com",
      name: "Sita Sharma",
      phone: "9812345678",
      is_active: true,
      last_login_at: "2026-09-14T09:12:00Z",
      created_at: "2026-01-12T06:00:00Z",
      gender: "female",
      date_of_birth: "1994-03-21",
      newsletter_opt_in: true,
      marketing_opt_in: false,
      preferred_channel: "email",
      blocked_reason: "",
      addresses: [
        address({
          label: "Home",
          recipient_name: "Sita Sharma",
          phone: "9812345678",
          street: "Baluwatar-4",
          city: "Kathmandu",
          district: "Kathmandu",
          landmark: "Opposite the pharmacy",
          is_default_shipping: true,
          is_default_billing: true,
        }),
      ],
    },
    {
      id: "c1000001-0000-4000-8000-000000000002",
      email: "bikash@example.com",
      name: "Bikash Tamang",
      phone: "9807654321",
      is_active: true,
      // Never signed in — the fixture that exercises `emptyLabel`.
      last_login_at: null,
      created_at: "2026-08-30T11:20:00Z",
      gender: "male",
      date_of_birth: null,
      newsletter_opt_in: false,
      marketing_opt_in: false,
      preferred_channel: "sms",
      blocked_reason: "",
      addresses: [],
    },
    {
      id: "c1000001-0000-4000-8000-000000000003",
      email: "anita@example.com",
      // Devanagari, mixed with the Latin fields around it — `decisions.md` §0's
      // real-content context, exercised rather than assumed.
      name: "अनिता गुरुङ",
      phone: "9841122334",
      is_active: false,
      last_login_at: "2026-09-01T14:45:00Z",
      created_at: "2026-02-18T05:30:00Z",
      gender: "female",
      date_of_birth: "1990-11-02",
      newsletter_opt_in: true,
      marketing_opt_in: true,
      preferred_channel: "phone",
      // Non-empty only while blocked — the row `blockCustomer` writes and
      // `restoreCustomer` clears.
      blocked_reason:
        "Repeated failed COD pickups — flagged by the counter staff.",
      addresses: [
        address({
          label: "Home",
          recipient_name: "अनिता गुरुङ",
          phone: "9841122334",
          street: "Patan Dhoka",
          city: "Lalitpur",
          district: "Lalitpur",
          landmark: "",
          is_default_shipping: true,
          is_default_billing: false,
        }),
        address({
          label: "Office",
          recipient_name: "Anita Gurung",
          phone: "9841122334",
          street: "Pulchowk",
          city: "Lalitpur",
          district: "Lalitpur",
          landmark: "Third floor, blue gate",
          is_default_shipping: false,
          is_default_billing: true,
        }),
      ],
    },
    {
      id: "c1000001-0000-4000-8000-000000000004",
      email: "raju.thapa@example.com",
      name: "Raju Thapa",
      phone: "9860011223",
      is_active: true,
      last_login_at: "2026-09-13T18:02:00Z",
      created_at: "2026-06-05T09:00:00Z",
      gender: "unspecified",
      date_of_birth: null,
      newsletter_opt_in: false,
      marketing_opt_in: true,
      preferred_channel: "email",
      blocked_reason: "",
      addresses: [
        address({
          label: "Home",
          recipient_name: "Raju Thapa",
          phone: "9860011223",
          street: "New Road",
          city: "Pokhara",
          district: "Kaski",
          landmark: "",
          is_default_shipping: true,
          is_default_billing: true,
        }),
      ],
    },
  ] as CustomerAdminDetail[],

  activity: [
    // Sita — a full walk of the ordinary events, oldest to newest.
    {
      id: uuid(),
      customerId: "c1000001-0000-4000-8000-000000000001",
      event_type: "login",
      product: null,
      product_name: null,
      search_query: "",
      metadata: {},
      created_at: "2026-09-10T08:00:00Z",
    },
    {
      id: uuid(),
      customerId: "c1000001-0000-4000-8000-000000000001",
      event_type: "product_searched",
      product: null,
      product_name: null,
      search_query: "zephyrus",
      metadata: {},
      created_at: "2026-09-10T08:02:00Z",
    },
    {
      id: uuid(),
      customerId: "c1000001-0000-4000-8000-000000000001",
      event_type: "product_viewed",
      product: "3f8e2a10-6c1d-4b7a-9e52-8d4f0a1b2c3d",
      product_name: "ASUS ROG Zephyrus G14",
      search_query: "",
      metadata: {},
      created_at: "2026-09-10T08:03:00Z",
    },
    {
      id: uuid(),
      customerId: "c1000001-0000-4000-8000-000000000001",
      event_type: "wishlist_added",
      product: "3f8e2a10-6c1d-4b7a-9e52-8d4f0a1b2c3d",
      product_name: "ASUS ROG Zephyrus G14",
      search_query: "",
      metadata: {},
      created_at: "2026-09-10T08:04:00Z",
    },
    {
      id: uuid(),
      customerId: "c1000001-0000-4000-8000-000000000001",
      // The one documented `metadata` shape — a before/after pair.
      event_type: "consent_changed",
      product: null,
      product_name: null,
      search_query: "",
      metadata: {
        marketing_opt_in: { from: true, to: false },
      },
      created_at: "2026-09-12T10:30:00Z",
    },
    {
      id: uuid(),
      customerId: "c1000001-0000-4000-8000-000000000001",
      event_type: "order_placed",
      product: null,
      product_name: null,
      search_query: "",
      metadata: { order_number: "MW-2026-000041" },
      created_at: "2026-09-14T04:30:00Z",
    },
    {
      id: uuid(),
      customerId: "c1000001-0000-4000-8000-000000000001",
      event_type: "login",
      product: null,
      product_name: null,
      search_query: "",
      metadata: {},
      created_at: "2026-09-14T09:12:00Z",
    },

    // Anita — a review that explains why she was flagged, before the block.
    {
      id: uuid(),
      customerId: "c1000001-0000-4000-8000-000000000003",
      event_type: "review_submitted",
      product: "f5a6b7c8-d9ea-4fb0-8a10-2c3d4e5f6a7b",
      product_name: "Anker 7-in-1 USB-C Hub",
      search_query: "",
      metadata: {},
      created_at: "2026-08-20T12:00:00Z",
    },
    {
      id: uuid(),
      customerId: "c1000001-0000-4000-8000-000000000003",
      event_type: "wishlist_removed",
      product: "f5a6b7c8-d9ea-4fb0-8a10-2c3d4e5f6a7b",
      product_name: "Anker 7-in-1 USB-C Hub",
      search_query: "",
      metadata: {},
      created_at: "2026-09-01T14:45:00Z",
    },

    // Bikash — never signed in, so the only row is the account's own history.
    {
      id: uuid(),
      customerId: "c1000001-0000-4000-8000-000000000002",
      event_type: "product_viewed",
      product: "f5a6b7c8-d9ea-4fb0-8a10-2c3d4e5f6a7b",
      product_name: "Anker 7-in-1 USB-C Hub",
      search_query: "",
      metadata: {},
      created_at: "2026-08-30T11:25:00Z",
    },
  ] as (ActivityEventAdmin & { customerId: string })[],
};

function require(id: string): CustomerAdminDetail {
  const customer = state.customers.find((row) => row.id === id);
  if (!customer) throw CUSTOMERS_ERROR("NOT_FOUND");
  return customer;
}

/** Narrows a stored detail to exactly what the list endpoint returns — see `orders.fixtures.ts`'s `toRow` for why this is listed out rather than spread. */
function toRow(customer: CustomerAdminDetail): CustomerAdminRow {
  return {
    id: customer.id,
    email: customer.email,
    name: customer.name,
    phone: customer.phone,
    is_active: customer.is_active,
    last_login_at: customer.last_login_at,
    created_at: customer.created_at,
  };
}

function paginate<T>(
  rows: T[],
  page: number,
  pageSize: number,
): { rows: T[]; total: number } {
  const start = (page - 1) * pageSize;
  // An out-of-range page is a 404 on this backend, not an empty list —
  // `inventory` §9's DRF paginator behaviour, shared by every list here.
  if (page > 1 && start >= rows.length) throw CUSTOMERS_ERROR("NOT_FOUND");
  return { rows: rows.slice(start, start + pageSize), total: rows.length };
}

// ─── The queue ───────────────────────────────────────────────────────────────

export function listCustomers(params: ListParams): {
  rows: CustomerAdminRow[];
  total: number;
} {
  const filters = (params.filters ?? {}) as Record<string, unknown>;
  let rows = state.customers.map(toRow);

  // `?status=` is only ever `active` or `blocked` by the time it reaches
  // here — `customers.api.ts` never sends anything else — but the fixture
  // still narrows defensively rather than trusting the caller.
  if (filters.status === "active") rows = rows.filter((row) => row.is_active);
  if (filters.status === "blocked") rows = rows.filter((row) => !row.is_active);

  if (filters.q) {
    const q = String(filters.q).toLowerCase();
    rows = rows.filter(
      (row) =>
        row.name.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q) ||
        row.phone.includes(q),
    );
  }

  const pageSize = Number(filters.page_size ?? 20);
  return paginate(rows, params.page ?? 1, pageSize);
}

export function getCustomer(id: string): CustomerAdminDetail {
  return structuredClone(require(id));
}

// ─── Block / restore ─────────────────────────────────────────────────────────

export function blockCustomer(
  id: string,
  input: BlockInput,
): CustomerAdminDetail {
  const customer = require(id);
  if (!customer.is_active) {
    throw CUSTOMERS_ERROR("CUSTOMERS_CUSTOMER_ALREADY_BLOCKED");
  }
  customer.is_active = false;
  customer.blocked_reason = input.reason;
  return structuredClone(customer);
}

export function restoreCustomer(
  id: string,
  _input: RestoreInput,
): CustomerAdminDetail {
  const customer = require(id);
  if (customer.is_active) {
    throw CUSTOMERS_ERROR("CUSTOMERS_CUSTOMER_NOT_BLOCKED");
  }
  customer.is_active = true;
  customer.blocked_reason = "";
  return structuredClone(customer);
}

// ─── Activity ────────────────────────────────────────────────────────────────

export function listActivity(
  id: string,
  params: ListParams,
): { rows: ActivityEventAdmin[]; total: number } {
  require(id); // 404s an unknown customer before paging its (empty) activity.

  const filters = (params.filters ?? {}) as Record<string, unknown>;
  const pageSize = Number(filters.page_size ?? 20);

  const rows = state.activity
    .filter((event) => event.customerId === id)
    // Newest first (§7) — computed here rather than stored pre-sorted, so a
    // fixture edit that appends a row out of order still renders correctly.
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map(({ customerId: _customerId, ...event }) => event);

  return paginate(rows, params.page ?? 1, pageSize);
}
