---
name: mint-module-builder
description: >
  Router + build guide for Peppermint monorepo apps. Read this before building any
  module or page. It carries the decision logic — Contained vs Not-Contained vs Custom,
  and single-page vs multi-page within Contained — plus the import map, then routes you
  to exactly ONE build-guide file under reference/. Read the matching reference file
  after deciding the path; do not build from this file alone. Use as a bootstrap when
  given a requirements document.
model: opus
---

# Peppermint Module Build Guide (Router)

The entry point for module work in the apps (`gunaso`, `mojito-app`). It holds the
routing decision and the import map, then sends you to **one** path-specific guide under
`reference/`. Everything universal — stack, naming, state ownership, component structure,
anti-patterns, commit format — is in `.claude/CLAUDE.md`, already in your context; this
file does not repeat it.

> **How to use:** decide the path (§1 → §2), open the single `reference/*.md` the table
> names, then follow its step order. Each reference is self-contained for one build.

---

## 1. Contained vs Not-Contained vs Custom

> Canonical module-type definitions: `.claude/LIFECYCLE.md → Module Types`. This is the
> build-routing view of them, not a second definition.

**Contained** — manages a list of records (with or without create / edit / delete). The
default for feature modules. Mounts `DataTableShell` or `ModalTableShell`.

> A _list of cards_ is still Contained. The cards exception does not extend to lists.

**Not-Contained** — ONLY a reporting page (charts, KPIs, no CRUD) or a page composed of
information cards. No admin shell; data still flows through React Query.

**Custom** — `ModalModule` (no route, opened via state) or `RouteModule` (owns its own
layout). Distinct types, not aliases. Built **inline by the orchestrator**, never
dispatched to a `module-builder` (`.claude/PARALLEL.md` §1); a dispatched builder that
receives `[CUSTOM]` stops and reports it.

## 2. Pick the pattern, then read one reference file

| Pattern             | Routes | Shell                                                | Use when                                                                |
| ------------------- | ------ | ---------------------------------------------------- | ----------------------------------------------------------------------- |
| **ContainedModule** | 1      | `ModalTableShell` (or `DataTableShell` if read-only) | Create & edit are short modal forms (≤ ~8 fields, no uploads, no steps) |
| **MultiPageModule** | 2–4    | `DataTableShell` + `FormWrapper` + `FormShell`       | Form with depth / steps / uploads, or a dedicated detail page           |

Both forms are built on `FormWrapper`; only the chrome differs (modal vs `FormShell`).

| Path                         | Read                                 |
| ---------------------------- | ------------------------------------ |
| Contained · **single** route | `reference/contained-single-page.md` |
| Contained · **2–4** routes   | `reference/contained-multi-page.md`  |
| **Not-Contained**            | `reference/not-contained.md`         |
| **Custom** (Modal / Route)   | `reference/custom-modules.md`        |

The **shell prop tables** are not in the references — they are in
`usage-doc/admin/{DataTableShell,ModalTableShell,FormWrapper,FormShell}.md`, and the data
primitives in `usage-doc/admin/primitives.md`, `columns.md`, `actions.md`. Read the one
you mount; never guess a prop.

## 3. Import map

```ts
// UI — the single door to Mantine (core, hooks, dates, form, notifications, modals)
import {
  Stack,
  TextInput,
  Select,
  Button,
  Badge,
  Text,
  VisuallyHidden,
} from "@peppermint/ui";
// Heavy domains are subpaths, never the barrel
import { LineChart } from "@peppermint/ui/charts";
import { Dropzone } from "@peppermint/ui/dropzone";
// Icons — the curated Phosphor barrel, never @phosphor-icons/react
import { UsersIcon, CheckCircleIcon } from "@peppermint/ui/icons";
// Table stylesheet — required in any route that renders a shell table
import "@peppermint/ui/styles/datatable.css";

// Admin shells, form engine, and primitives
import {
  DataTableShell,
  ModalTableShell,
  FormWrapper,
  FormShell,
  ModuleErrorBoundary,
  createQueryKeys,
  createResourceApi,
  useAppMutation,
  statusColumn,
  dateColumn,
  booleanColumn,
  rowActionsColumn,
  openReasonConfirmModal,
  useFormInstance,
  useFormControls,
} from "@peppermint/admin";
import type {
  DataTableShellColumn,
  DataTableShellTab,
  QueryParams,
  ModalFormComponentProps,
} from "@peppermint/admin";

// HTTP — the app's configured instance only
import { api, getApiErrorMessage } from "@/lib/api";
// Routing
import { useParams, useRouter } from "next/navigation";
```

## 4. Building from a requirements document — checklist

> The design decisions (surface, form order, columns, icons) and the field-level form
> design are already fixed in `docs/requirements/<feature>.md` by `/new-module`'s two
> rounds. Build them; do not re-decide them here.

0. **Contract digest** — if `apps/<app>/docs/api-contracts/<domain>.md` exists it is the
   authority on DTOs, endpoints, envelopes, and error codes. If `docs/backend/<domain>/`
   exists without a digest, stop and have the orchestrator run `/sync-api` first.
1. **Classify** (§1) → **pick the pattern** (§2) → **read the one reference**.
2. **Copy the reference module** the guide names before writing; match its file layout,
   naming, docblocks, and state handling. The apps are the convention.
3. **Entity** → plain interface; form values → `interface XFormValues extends
Record<string, unknown>`; create/update payloads separate from the read row.
4. **Tabs** → `DataTableShellTab<Row>[]` with `filter`, never `forceFilter`.
5. **Every `app/` page** is one named import + `export default`.
6. **Every route that renders a shell table** imports `@peppermint/ui/styles/datatable.css`.
7. **Every page** renders a `VisuallyHidden` `h1` — the shells emit no heading.
8. **Multiple independent modules** → one `module-builder` per `[CONTAINED]` /
   `[MULTI_PAGE]` row, dispatched concurrently per `.claude/PARALLEL.md`;
   `[NOT_CONTAINED]` / `[CUSTOM]` and dependent modules stay inline.
9. **As a dispatched builder** → write only inside your folder; report the outer barrel,
   `app/`, and parent `AI.md` lines (`.claude/agents/module-builder.md`); never git,
   dispatch, or review.
10. **After each phase** (orchestrator) → commit in repo format, then **ask** about the
    review per `.claude/PARALLEL.md` §7.
