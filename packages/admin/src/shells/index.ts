/**
 * Admin shells.
 *
 * `AdminShell` — the app chrome: header, collapsible sidenav, and the page.
 *
 * `DataTableShell` — the list/CRUD surface: page header, toolbar, and table.

`ModalTableShell` — the contained list surface: table plus create/edit in a modal.

`FormShell` — full-page form chrome (header, stepper, footer, dirty banner). It
must sit inside `FormWrapper`.

`AuthShell` — the pre-auth surface: a pinned brand panel and a form column. The
brand is a prop, so the portal and the console share the layout without sharing a
look.
 * Each gets its own folder here following the Component Structure in CLAUDE.md,
 * plus `packages/admin/docs/<Name>.md` and `usage-doc/admin/<Name>.md`.
 */

export * from "./AdminShell/index.js";
export * from "./AuthShell/index.js";
export * from "./DataTableShell/index.js";
export * from "./FormShell/index.js";
export * from "./ModalTableShell/index.js";
