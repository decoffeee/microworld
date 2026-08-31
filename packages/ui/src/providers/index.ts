/**
 * Provider components — the context tree an app mounts once, at its root.
 *
 * Distinct from `src/components/`, which holds rendered UI. A provider here
 * supplies context to a subtree rather than drawing anything itself.
 */
export * from "./AppWrapper/index.js";
export * from "./QueryClientWrapper/index.js";
