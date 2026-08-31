/**
 * `PasswordCard` takes no props. It owns `useChangePassword` itself — the
 * mutation, its form, and its consequence notice are one cohesive act with
 * nothing above it that needs to know about the attempt in progress, the
 * same way `ModulePasswordRenewal` owns its own call to the same hook.
 */
export {};
