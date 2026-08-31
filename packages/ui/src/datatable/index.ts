"use client";

/**
 * Opt-in subpath: `@peppermint/ui/datatable`.
 *
 * `mantine-datatable` is the table engine behind `DataTableShell` in
 * `@peppermint/admin`. It sits on a subpath rather than in the main barrel so
 * that routes rendering no table do not carry it in their module graph — the
 * same reason charts, the editor, and the carousel live on subpaths.
 *
 * It is a Mantine-ecosystem package, so the single-door rule applies to it too:
 * import `DataTable` from here, never from `mantine-datatable` directly.
 *
 * Pair with `import "@peppermint/ui/styles/datatable.css";` in the consuming
 * route — the component ships unstyled without it.
 */
export * from "mantine-datatable";
