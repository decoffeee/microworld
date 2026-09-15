/**
 * The company module's public surface.
 *
 * One route and one export. Nothing else in the app reads the profile — the
 * storefront does, but that is a different app against a different endpoint.
 */

export { ModuleCompany } from "./company";

export { companyKeys, hoursKeys } from "./company.keys";

export type {
  BusinessHour,
  CompanyAdmin,
  HoursFormValues,
  MediaField,
  MediaMap,
  ProfileFormValues,
  ProfileUpdateInput,
} from "./company.types";
