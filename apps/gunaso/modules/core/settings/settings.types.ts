/**
 * `ModuleSettings` takes no props — it is wired directly to the `/settings`
 * route (see `app/settings/page.tsx`) and owns its own data through the auth
 * module's hooks (`useSessionUser`, `useSessions`, `useChangePassword`,
 * `useRevokeSession`). This file exists per the component-structure
 * convention even though there is nothing to type at the module root; the
 * three cards each carry their own `.types.ts` under `components/`.
 */
export {};
