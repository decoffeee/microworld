/**
 * The error contract, as this app consumes it.
 *
 * Two rules from `core-INTEGRATION.md` §3 drive everything here:
 *
 * 1. **Branch on `error.code` only.** `error.message` is informative and is
 *    explicitly *not* contractual. It is a last-resort fallback for display, never
 *    a condition.
 * 2. **`details` is an open map of `unknown`.** The field-name-to-array-of-messages
 *    shape is the common case and not a guarantee — an app may put a richer value
 *    under a key. So every reader here narrows defensively.
 *
 * And one from `core-INTEGRATION.md` §3's own warning: an app may replace a global
 * code with its own, so there is no single global handler that fires everywhere.
 */

import { isErrorEnvelope } from "./envelope";

/** What every failed call in this app is normalised to before it reaches a module. */
export interface ApiError {
  code: string;
  /** Informative only. Show it only when no bespoke copy exists for the code. */
  message: string;
  details: Record<string, unknown>;
  /** `undefined` for a transport failure — no response ever arrived. */
  status?: number;
  /**
   * Seconds, parsed from the `Retry-After` header.
   *
   * Present on a true throttle trip. **Deliberately absent on
   * `CUSTOMERS_ACCOUNT_LOCKED`** — the login lockout is the one 429 in the whole
   * project that carries no `Retry-After` (`core` §5). Do not read the header for
   * it, and do not present "try again in N seconds" for a lockout.
   */
  retryAfterSeconds?: number;
  /** True when no response arrived at all: offline, DNS, CORS, timeout. */
  isNetworkError: boolean;
}

/* -------------------------------------------------------------------------- */
/* Codes this app branches on                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Global codes. `AUTHENTICATION_FAILED` predates the `APP_RESOURCE_REASON`
 * convention, which is why it reads differently from the rest.
 */
export const ERROR = {
  AUTHENTICATION_REQUIRED: "AUTHENTICATION_REQUIRED",
  AUTHENTICATION_FAILED: "AUTHENTICATION_FAILED",
  PERMISSION_DENIED: "PERMISSION_DENIED",
  NOT_FOUND: "NOT_FOUND",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  METHOD_NOT_ALLOWED: "METHOD_NOT_ALLOWED",
  RATE_LIMIT_EXCEEDED: "RATE_LIMIT_EXCEEDED",
  INTERNAL_SERVER_ERROR: "INTERNAL_SERVER_ERROR",

  /* customers — account & session */
  CUSTOMERS_EMAIL_TAKEN: "CUSTOMERS_EMAIL_TAKEN",
  CUSTOMERS_PASSWORD_WEAK: "CUSTOMERS_PASSWORD_WEAK",
  CUSTOMERS_PASSWORD_INCORRECT: "CUSTOMERS_PASSWORD_INCORRECT",
  CUSTOMERS_CREDENTIALS_INVALID: "CUSTOMERS_CREDENTIALS_INVALID",
  CUSTOMERS_ACCOUNT_LOCKED: "CUSTOMERS_ACCOUNT_LOCKED",
  CUSTOMERS_ACCOUNT_BLOCKED: "CUSTOMERS_ACCOUNT_BLOCKED",
  CUSTOMERS_REFRESH_INVALID: "CUSTOMERS_REFRESH_INVALID",
  CUSTOMERS_REFRESH_REUSED: "CUSTOMERS_REFRESH_REUSED",
  /** 409 on login, verify or refresh: a sign-in on the same device collided. */
  CUSTOMERS_SESSION_CONFLICT: "CUSTOMERS_SESSION_CONFLICT",
  /** 403 in staging/production: the session call came from a disallowed origin. */
  CUSTOMERS_ORIGIN_NOT_ALLOWED: "CUSTOMERS_ORIGIN_NOT_ALLOWED",

  /* customers — emailed sign-in code */
  /** 401 from login: the password was right; a code was emailed. */
  CUSTOMERS_OTP_REQUIRED: "CUSTOMERS_OTP_REQUIRED",
  CUSTOMERS_OTP_INVALID: "CUSTOMERS_OTP_INVALID",
  CUSTOMERS_CHALLENGE_INVALID: "CUSTOMERS_CHALLENGE_INVALID",
  /** 429 with no `Retry-After`: too many codes sent this hour. */
  CUSTOMERS_OTP_RATE_LIMITED: "CUSTOMERS_OTP_RATE_LIMITED",

  /* customers — owned resources */
  CUSTOMERS_ADDRESS_LIMIT_REACHED: "CUSTOMERS_ADDRESS_LIMIT_REACHED",
  CUSTOMERS_WISHLIST_DUPLICATE: "CUSTOMERS_WISHLIST_DUPLICATE",
  CUSTOMERS_WISHLIST_PRODUCT_UNAVAILABLE:
    "CUSTOMERS_WISHLIST_PRODUCT_UNAVAILABLE",
  CUSTOMERS_REVIEW_DUPLICATE: "CUSTOMERS_REVIEW_DUPLICATE",
  CUSTOMERS_REVIEW_PRODUCT_UNAVAILABLE: "CUSTOMERS_REVIEW_PRODUCT_UNAVAILABLE",

  /* orders — cart & checkout */
  ORDERS_CART_EMPTY: "ORDERS_CART_EMPTY",
  ORDERS_CART_ITEM_UNAVAILABLE: "ORDERS_CART_ITEM_UNAVAILABLE",
  ORDERS_CART_QUANTITY_INVALID: "ORDERS_CART_QUANTITY_INVALID",
  ORDERS_CHECKOUT_ADDRESS_INVALID: "ORDERS_CHECKOUT_ADDRESS_INVALID",
  ORDERS_CHECKOUT_PRICE_CHANGED: "ORDERS_CHECKOUT_PRICE_CHANGED",
  ORDERS_CHECKOUT_STOCK_INSUFFICIENT: "ORDERS_CHECKOUT_STOCK_INSUFFICIENT",

  /* orders — lifecycle */
  ORDERS_ORDER_TRANSITION_INVALID: "ORDERS_ORDER_TRANSITION_INVALID",
  ORDERS_ORDER_TRANSITION_FORBIDDEN: "ORDERS_ORDER_TRANSITION_FORBIDDEN",
} as const;

export type ErrorCode = (typeof ERROR)[keyof typeof ERROR];

/* -------------------------------------------------------------------------- */
/* Normalising an unknown throw                                               */
/* -------------------------------------------------------------------------- */

interface AxiosLikeError {
  response?: {
    status: number;
    data?: unknown;
    headers?: Record<string, unknown>;
  };
  message?: string;
}

/**
 * Parses `Retry-After`.
 *
 * The spec allows an HTTP-date as well as a delta in seconds; this backend sends
 * seconds (`core` §5), but a proxy in front of it may rewrite the header, so both
 * are handled rather than trusting the happy path.
 */
function parseRetryAfter(raw: unknown): number | undefined {
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0) return raw;
  if (typeof raw !== "string" || raw.trim() === "") return undefined;

  const seconds = Number(raw);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds;

  const timestamp = Date.parse(raw);
  if (Number.isNaN(timestamp)) return undefined;
  return Math.max(0, Math.round((timestamp - Date.now()) / 1000));
}

/** The shape every `catch` in this app can rely on. */
export function toApiError(thrown: unknown): ApiError {
  if (isApiError(thrown)) return thrown;

  const candidate = thrown as AxiosLikeError | undefined;
  const response = candidate?.response;

  if (!response) {
    return {
      code: "NETWORK_ERROR",
      message:
        candidate?.message ??
        "We could not reach the store. Check your connection and try again.",
      details: {},
      isNetworkError: true,
    };
  }

  const headers = response.headers ?? {};
  const retryAfter = parseRetryAfter(
    headers["retry-after"] ?? headers["Retry-After"],
  );

  if (isErrorEnvelope(response.data)) {
    return {
      code: response.data.error.code,
      message: response.data.error.message,
      details: response.data.error.details ?? {},
      status: response.status,
      retryAfterSeconds: retryAfter,
      isNetworkError: false,
    };
  }

  // A response that is not the envelope did not come from the API's exception
  // handler — a proxy 502, an HTML error page, a CORS preflight failure. Do not
  // invent a code for it.
  return {
    code: "UNEXPECTED_RESPONSE",
    message: "Something went wrong at our end. Please try again.",
    details: {},
    status: response.status,
    retryAfterSeconds: retryAfter,
    isNetworkError: false,
  };
}

export function isApiError(value: unknown): value is ApiError {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<ApiError>;
  return (
    typeof candidate.code === "string" &&
    typeof candidate.message === "string" &&
    typeof candidate.isNetworkError === "boolean"
  );
}

export function hasCode(thrown: unknown, ...codes: string[]): boolean {
  return isApiError(thrown) && codes.includes(thrown.code);
}

/* -------------------------------------------------------------------------- */
/* Narrowing `details`                                                        */
/* -------------------------------------------------------------------------- */

/**
 * Reads one `details` key as a single string.
 *
 * `orders` §3 declares its named payloads as field → list-of-strings, so
 * `details.current_total` arrives as `["252000.00"]`, not `"252000.00"`. Since §3
 * of the core contract refuses to guarantee even that, both shapes are accepted
 * and anything else yields `undefined` rather than a cast.
 */
export function detailString(
  details: Record<string, unknown>,
  key: string,
): string | undefined {
  const raw = details[key];
  if (typeof raw === "string") return raw;
  if (typeof raw === "number") return String(raw);
  if (Array.isArray(raw)) {
    const first = raw[0];
    if (typeof first === "string") return first;
    if (typeof first === "number") return String(first);
  }
  return undefined;
}

/**
 * Field-level validation messages, for rendering beside the inputs that caused
 * them rather than in a blanket toast.
 *
 * Only keys whose value really is a string or an array of strings are returned —
 * a key carrying a named payload (`current_total`, `sku`) is not a field error and
 * must not be rendered as one.
 */
export function fieldErrors(
  details: Record<string, unknown>,
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [key, raw] of Object.entries(details)) {
    if (typeof raw === "string") {
      out[key] = [raw];
    } else if (Array.isArray(raw)) {
      const messages = raw.filter(
        (entry): entry is string => typeof entry === "string",
      );
      if (messages.length === raw.length && messages.length > 0) {
        out[key] = messages;
      }
    }
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/* Codes that must not get a generic toast                                    */
/* -------------------------------------------------------------------------- */

/**
 * Codes with bespoke handling somewhere in the UI. A generic error toast must
 * check this before firing, or it will paper over a state the shopper has to act
 * on — a changed price, a blocked line, an existing review to edit.
 *
 * Each entry names where the handling lives, so a later reader can find it.
 */
export const BESPOKE_ERROR_CODES: Record<string, string> = {
  /* Re-render the total from `details.current_total` and make the shopper
     re-confirm. Omitting `expected_total` would have silently charged a
     different number. — modules/checkout */
  [ERROR.ORDERS_CHECKOUT_PRICE_CHANGED]: "modules/checkout",

  /* Name the offending line from `details.sku`. The whole placement rolled
     back — there is no partial order and no backorder. — modules/checkout */
  [ERROR.ORDERS_CHECKOUT_STOCK_INSUFFICIENT]: "modules/checkout",

  /* Also returned to the loser of a double submission, because the cart is
     locked for the duration of placement and the second request finds it
     already emptied. So it means "the order probably went through" — re-fetch
     /orders/mine/ before telling the shopper anything failed. — modules/checkout */
  [ERROR.ORDERS_CART_EMPTY]: "modules/checkout",

  /* Blocking state, not the generic rate-limit toast: this 429 carries no
     `Retry-After`, so there is no countdown to show. — modules/account/auth */
  [ERROR.CUSTOMERS_ACCOUNT_LOCKED]: "modules/account/auth",

  /* One refusal sentence: unknown email and wrong password look the same. */
  [ERROR.CUSTOMERS_CREDENTIALS_INVALID]: "modules/account/auth",
  /* A support path, not a retry. */
  [ERROR.CUSTOMERS_ACCOUNT_BLOCKED]: "modules/account/auth",

  /* The family is revoked; clear everything and go to sign-in. Never retry. */
  [ERROR.CUSTOMERS_REFRESH_REUSED]: "lib/api.ts",
  [ERROR.CUSTOMERS_REFRESH_INVALID]: "lib/api.ts",

  /* Not a failure: the sign-in hook turns it into the code step, carrying
     `details.challenge_id`. — modules/account/auth */
  [ERROR.CUSTOMERS_OTP_REQUIRED]: "modules/account/auth",
  /* Retype the code; a dead challenge goes back to the password step. */
  [ERROR.CUSTOMERS_OTP_INVALID]: "modules/account/auth",
  [ERROR.CUSTOMERS_CHALLENGE_INVALID]: "modules/account/auth",
  /* Hide "send a new code"; no `Retry-After` to count down. */
  [ERROR.CUSTOMERS_OTP_RATE_LIMITED]: "modules/account/auth",
  /* Retried once by the refresh; a sign-in surfaces it as "try again". */
  [ERROR.CUSTOMERS_SESSION_CONFLICT]: "lib/api.ts",

  /* Route to editing the existing review — a rejected review still occupies
     the one-per-product slot. — modules/product */
  [ERROR.CUSTOMERS_REVIEW_DUPLICATE]: "modules/product",

  /* Treat as success in the UI — the product is already wishlisted. */
  [ERROR.CUSTOMERS_WISHLIST_DUPLICATE]: "modules/product",

  /* Per-field messages belong beside the inputs, not in a toast. */
  [ERROR.VALIDATION_ERROR]: "the submitting form",

  /* Honour `Retry-After` and back off. */
  [ERROR.RATE_LIMIT_EXCEEDED]: "the calling surface",
};

export function hasBespokeHandling(code: string): boolean {
  return code in BESPOKE_ERROR_CODES;
}
