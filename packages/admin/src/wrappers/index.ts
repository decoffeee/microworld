/**
 * Wrappers — the headless engines the admin shells render on top of.
 *
 * - `FormWrapper` — form state, Zod validation, dirty tracking, multi-step
 *   navigation, and submit. Every module form is built on it; never hand-roll
 *   `useForm`.
 * - `DataTableWrapper` — table query state (page / search / sort / filters /
 *   selection / column prefs) plus the React Query fetch, in client or server
 *   mode.
 *
 * `RequireStaff` and the shells that consume these live elsewhere and are not
 * implemented yet.
 */

export * from "./DataTableWrapper/index.js";
export * from "./FormWrapper/index.js";
