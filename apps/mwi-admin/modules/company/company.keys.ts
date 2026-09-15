import { createQueryKeys } from "@peppermint/admin";

/**
 * Two keys, because there are two resources — and neither is a list.
 *
 * The profile is an enforced singleton and the hours are always the whole week,
 * so nothing here is ever parameterised. `detail("profile")` rather than a bare
 * string because `createQueryKeys` is the app's only key factory and a
 * stringly-typed key is the thing it exists to prevent.
 */
export const companyKeys = createQueryKeys("company");
export const hoursKeys = createQueryKeys("company-hours");
