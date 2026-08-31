/**
 * `SessionsCard` takes no props. It owns `useSessions` and
 * `useRevokeSession` itself — nothing outside this card needs the session
 * list or the act of ending one, so there is no reason to lift either up
 * through `settings.tsx` only to hand them straight back down.
 */
export {};
