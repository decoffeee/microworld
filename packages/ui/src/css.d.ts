/**
 * `tsc` has no loader for stylesheets, so a side-effect CSS import would fail to
 * resolve. This declares them as untyped modules.
 *
 * Only `AppWrapper` needs it today — it imports `@peppermint/ui/styles.css` so
 * that mounting the provider tree also loads the base styles.
 *
 * Not emitted to `dist`: ambient declarations are compile-time only. Consumers
 * never see this file; their bundler resolves the emitted CSS import through
 * this package's `exports` map.
 */
declare module "*.css";
