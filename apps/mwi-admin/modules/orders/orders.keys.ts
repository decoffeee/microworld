import { createQueryKeys } from "@peppermint/admin";

/**
 * One factory, array form.
 *
 * `orderKeys.list(filters)` carries the queue's filters in the key, so moving
 * between status tabs is a cache hit on the way back. `orderKeys.detail(id)` is
 * what a transition, a fee change and a payment all invalidate — though **only
 * the payment actually needs to**, because the other two return the refreshed
 * order in their own response (§3).
 */
export const orderKeys = createQueryKeys("orders");

/**
 * The customer directory, as the placement form searches it.
 *
 * A separate namespace because it is `customers`' data, not `orders`' — Phase 6
 * builds the real module on the same endpoint, and two factories over one list
 * would mean two caches that disagree. When that module lands this key is
 * replaced by its export.
 */
export const orderCustomerKeys = createQueryKeys("order-customer-picker");

/** The variant search behind the add-item modal. Same reasoning. */
export const orderVariantKeys = createQueryKeys("order-variant-picker");
