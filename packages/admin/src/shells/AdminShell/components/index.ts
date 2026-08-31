/**
 * AdminShell sub-components.
 *
 * Internal to the shell. They take explicit props rather than reading the
 * shell contexts — the contexts are the *consumer* surface (`useAdminShell`),
 * and plumbing the shell's own parts through them would make the data flow
 * harder to follow, not easier.
 */

export * from "./admin-shell-account-switcher/index.js";
export * from "./admin-shell-breadcrumbs/index.js";
export * from "./admin-shell-color-scheme-toggle/index.js";
export * from "./admin-shell-header/index.js";
export * from "./admin-shell-nav/index.js";
export * from "./admin-shell-search/index.js";
export * from "./admin-shell-user-menu/index.js";
