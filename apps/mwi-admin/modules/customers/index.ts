/**
 * The customers module's public surface.
 *
 * `orders` (Phase 5, built before this module) links each order's customer
 * to `/orders?q=<email>` — a plain `href`, not an import — so this barrel
 * carries nothing for that. What is exported here is for this module's own
 * two routes.
 */

export { ModuleCustomers } from "./customers";
export { ModuleCustomerView } from "./pages/view";

export {
  useBlockCustomer,
  useCustomer,
  useRestoreCustomer,
} from "./customers.hooks";

export { customerActivityKeys, customerKeys } from "./customers.keys";

export {
  ACTIVITY_EVENT_TONES,
  CUSTOMER_ACCESS_TONES,
  customersErrorCode,
  customersErrorDetails,
  customersRefusalFor,
  GENDER_LABELS,
  ordersForCustomerHref,
  PREFERRED_CHANNEL_LABELS,
  STATUS_FILTER_OPTIONS,
} from "./customers.constants";

export type { CustomersErrorCode } from "./customers.constants";

export type {
  ActivityEventAdmin,
  Address,
  BlockInput,
  CustomerAccessFilter,
  CustomerAdminDetail,
  CustomerAdminRow,
  CustomerListFilters,
  Gender,
  PreferredChannel,
  RestoreInput,
} from "./customers.types";

/** Exposed for the command palette, which searches customers by `?q=`. */
export { listCustomers } from "./customers.api";
