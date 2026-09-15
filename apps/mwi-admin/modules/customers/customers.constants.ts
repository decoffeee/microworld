import type { StatusToneMap } from "@peppermint/admin";

import type { ApiErrorDetails } from "@/lib/types";

import type {
  ActivityEventType,
  CustomerAccessFilter,
  Gender,
  PreferredChannel,
} from "./customers.types";

/**
 * The customers domain's vocabulary — labels, tones, and how to read a
 * rejection. Same shape as `orders.constants.ts` and `stock.constants.ts`.
 */

export const CUSTOMERS_HEADING = "Customers";

export const CUSTOMERS_LEAD =
  "Who is this shopper, and should they still be able to buy?";

// ─── Tones ───────────────────────────────────────────────────────────────────
//
// `design-system.md` §1 / `decisions.md` §1: three tones, word always the
// discriminator. **A blocked customer is the one named `urgent-red` example**
// in `decisions.md` §1's table — active reads as the ordinary, settled state.

/**
 * Derived, never sent — `is_active` on the wire, this word on screen. The
 * queue's `booleanColumn` reads `is_active` directly and needs no tone map;
 * this one is for the profile header's `StatusBadge`, which wants a word.
 */
export const CUSTOMER_ACCESS_TONES = {
  active: {
    label: "Active",
    color: "gray",
    description: "Can sign in and buy.",
  },
  blocked: {
    label: "Blocked",
    color: "red",
    description:
      "Cannot sign in. Every session was revoked when this happened.",
  },
} satisfies StatusToneMap<"active" | "blocked">;

/**
 * The eight activity events (`customers` §5). None of them is "bad news" in
 * the sense the red tone reserves — this is a history, not a queue — so the
 * word and the icon carry "what happened" and colour is used only to mark
 * the two events worth a second look: a submitted review (feeds the
 * moderation queue) and a placed order (the commercial fact the whole app
 * revolves around). Everything else is the ordinary shape of browsing.
 */
export const ACTIVITY_EVENT_TONES = {
  product_viewed: {
    label: "Viewed a product",
    color: "gray",
    description: "Opened a product page.",
  },
  product_searched: {
    label: "Searched",
    color: "gray",
    description: "Ran a search on the shop.",
  },
  wishlist_added: {
    label: "Added to wishlist",
    color: "gray",
    description: "Saved a product for later.",
  },
  wishlist_removed: {
    label: "Removed from wishlist",
    color: "gray",
    description: "Took a product off the wishlist.",
  },
  review_submitted: {
    label: "Submitted a review",
    color: "ink",
    description: "Wrote a review. It waits in the moderation queue.",
  },
  consent_changed: {
    label: "Changed a consent",
    color: "ink",
    description: "Changed a newsletter, marketing, or contact preference.",
  },
  login: {
    label: "Signed in",
    color: "gray",
    description: "Signed in to their account.",
  },
  order_placed: {
    label: "Placed an order",
    color: "ink",
    description: "Placed an order — the origin of every order record.",
  },
} satisfies StatusToneMap<ActivityEventType>;

export const GENDER_LABELS: Record<Gender, string> = {
  male: "Male",
  female: "Female",
  other: "Other",
  unspecified: "Unspecified",
};

export const PREFERRED_CHANNEL_LABELS: Record<PreferredChannel, string> = {
  email: "Email",
  sms: "SMS",
  phone: "Phone",
};

/**
 * The status control's only two options.
 *
 * §7/§9: `?status=` is **not validated** — any other value, and an omitted
 * one, silently mean "all". A free-text box or a third option would fail
 * open and read as a broken filter, so this is a closed list, not a
 * `statusOptions()` projection of a bigger enum.
 */
export const STATUS_FILTER_OPTIONS: {
  label: string;
  value: CustomerAccessFilter;
}[] = [
  { label: "Active", value: "active" },
  { label: "Blocked", value: "blocked" },
];

// ─── Block / restore ────────────────────────────────────────────────────────

/** §7: block revokes every live session — not visible anywhere else on the screen. */
export const BLOCK_CONSEQUENCE =
  "The customer is signed out everywhere within seconds, and cannot sign back in until restored. The reason is recorded against the account.";

/**
 * §7: restore clears the block reason *and* any login-lockout state, but
 * does not bring sessions back. The lockout clearing is the part an
 * operator reaching for "restore" is usually actually after, and nothing
 * else on this screen would say so.
 */
export const RESTORE_CONSEQUENCE =
  "The customer can sign in again. Any login lockout is cleared along with the block reason. Their old sessions do not come back — they sign in fresh.";

export const NO_WISHLIST_OR_REVIEWS_NOTE =
  "There is no admin view of this customer's wishlist or reviews — the account only exposes profile, addresses, and activity.";

/** The YELLOW composition: no per-customer order endpoint, but the order queue's `?q=` covers customer email. */
export function ordersForCustomerHref(email: string): string {
  return `/orders?q=${encodeURIComponent(email)}`;
}

// ─── Reading an error ────────────────────────────────────────────────────────

/** Every code the admin oversight surface emits (§9's Error codes table). */
export type CustomersErrorCode =
  | "CUSTOMERS_CUSTOMER_ALREADY_BLOCKED"
  | "CUSTOMERS_CUSTOMER_NOT_BLOCKED"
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

/** Reads both the Axios shape and the fixture shape — see `orders.constants.ts`'s twin. */
export function customersErrorCode(
  error: unknown,
): CustomersErrorCode | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  const code = shape?.response?.data?.error?.code ?? shape?.error?.code;
  return code as CustomersErrorCode | undefined;
}

export function customersErrorDetails(
  error: unknown,
): ApiErrorDetails | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  return shape?.response?.data?.error?.details ?? shape?.error?.details;
}

/** Builds a rejection in the envelope's shape — used by the fixture server. */
export function CUSTOMERS_ERROR(
  code: CustomersErrorCode,
  details: ApiErrorDetails = {},
): Error & ApiErrorShape {
  const error = new Error(code) as Error & ApiErrorShape;
  error.error = { code, details };
  return error;
}

/**
 * The sentence for a failed block/restore.
 *
 * Both `ALREADY_BLOCKED` and `NOT_BLOCKED` mean the same thing on screen —
 * someone else already moved the record — so both say "refresh", matching
 * the requirements doc's Error → UI Behavior table exactly.
 */
export function customersRefusalFor(error: unknown): string {
  switch (customersErrorCode(error)) {
    case "CUSTOMERS_CUSTOMER_ALREADY_BLOCKED":
      return "Someone already blocked this customer. Refresh to see the current state.";
    case "CUSTOMERS_CUSTOMER_NOT_BLOCKED":
      return "This customer is not blocked. Refresh to see the current state.";
    case "NOT_FOUND":
      return "That customer no longer exists.";
    case "PERMISSION_DENIED":
      return "You are not allowed to do that.";
    default:
      return "That could not be saved.";
  }
}
