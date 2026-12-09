import { createQueryKeys } from "@peppermint/admin";

/**
 * One key, because there is one read: the profile carries the week as `hours`
 * (`company` 1.1.0) and there is no hours `GET`. `detail("profile")` rather
 * than a bare string because `createQueryKeys` is the app's only key factory.
 */
export const companyKeys = createQueryKeys("company");
