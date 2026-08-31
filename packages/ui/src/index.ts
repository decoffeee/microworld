"use client";

/**
 * @peppermint/ui — the single door to Mantine.
 *
 * Everything an app or another package needs from Mantine is re-exported here,
 * so `@mantine/*` never appears in an import outside this package (enforced by
 * the `no-restricted-imports` rule in the shared ESLint config).
 *
 * Heavy domains are deliberately NOT in this barrel. Import them from their
 * subpath so they only enter the bundle of the route that uses them:
 *
 *   import { AreaChart } from "@peppermint/ui/charts";
 *   import { RichTextEditor } from "@peppermint/ui/editor";
 *   import { Carousel } from "@peppermint/ui/carousel";
 *   import { CodeHighlight } from "@peppermint/ui/code-highlight";
 *   import { Dropzone } from "@peppermint/ui/dropzone";
 *
 * Adding a component: re-export it here, then document it under
 * `packages/ui/docs/` and `usage-doc/ui/`.
 */

// Core components, hooks, theming, and the provider.
export * from "@mantine/core";

// Standalone hooks (useDisclosure, useDebouncedValue, useMediaQuery, …).
export * from "@mantine/hooks";

// Date and time inputs — used by nearly every admin form.
export * from "@mantine/dates";

// Form engine. Apps build on FormWrapper from @peppermint/admin, which wraps this.
export * from "@mantine/form";

// Notifications: the mandated channel for API errors and user-facing messages.
export * from "@mantine/notifications";

// Imperative modal manager (modals.open / openConfirmModal).
export * from "@mantine/modals";

// Command palette.
export * from "@mantine/spotlight";

// Route-transition progress bar. Mounted by AppWrapper; drive it with
// `nprogress.start()` / `nprogress.complete()` on navigation.
export * from "@mantine/nprogress";

// The shared design system. AppWrapper applies it — apps rarely import it.
export * from "./theme/index.js";

// Provider tree an app mounts at its root (AppWrapper, QueryClientWrapper).
export * from "./providers/index.js";

// First-party components layered on top of Mantine.
export * from "./components/index.js";
