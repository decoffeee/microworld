# Lifecycle & Structure Reference

Build-time reference, split out of `CLAUDE.md` so it does not load into every session.

**Read this for Tier 2 work** (per the `CLAUDE.md` Task Sizing Gate): creating a package,
a package component, an app module/layout or sub-module; deleting or renaming any of
them; picking a module type; wiring `app/` routes; authoring `docs/AI.md`; or logging a
governance failure. Tier 0 and Tier 1 edits do not need this file.

---

## Extract thresholds

| File                    | Extract when…                                                                    |
| ----------------------- | -------------------------------------------------------------------------------- |
| `.hooks.ts`             | A hook is used in more than one place, or the hook body exceeds ~30 lines        |
| `.store.ts`             | State has more than 2 fields, or needs actions beyond simple setters             |
| `.context.ts`           | More than 2 child components need the same value without prop drilling           |
| `.utils.ts`             | A helper is called from more than one place in the component                     |
| `components/` subfolder | Parent component file exceeds ~200 lines, or a sub-component is reused elsewhere |

---

## Module Types

Every module belongs to one of four types. Pick before writing any code.

| Type              | Use when…                                        | Lives in                                                  |
| ----------------- | ------------------------------------------------ | --------------------------------------------------------- |
| `ContainedModule` | Single view, no nested routes, self-contained    | `modules/<group>/<name>/`                                 |
| `MultiPageModule` | Multiple sub-pages with their own routes         | `modules/<group>/<name>/` with `pages/` subfolder         |
| `ModalModule`     | Triggered from another module, overlays the page | `modules/<group>/<name>/` — opened via state, not a route |
| `RouteModule`     | Top-level route that needs its own layout shell  | `modules/<group>/<name>/` + own layout wired in `app/`    |

**Decision flow:**

1. Does it have its own URL segments? → No → `ContainedModule` or `ModalModule`
2. Is it triggered/opened by another module? → Yes → `ModalModule`
3. Does it need multiple nested routes? → Yes → `MultiPageModule`
4. Does it need a unique layout shell different from the app default? → Yes → `RouteModule`
5. Otherwise → `ContainedModule`

See `/usage-doc/module-patterns/` for full pattern docs.

---

## App Structure — directory tree

```
apps/<app-name>/
├── docs/AI.md              # navigation map — read this first
├── next.config.ts
├── tsconfig.json           # extends ../../tsconfig.base.json, overrides for Next
├── app/                    # Next.js App Router — only imports from layouts/ and modules/
│   ├── layout.tsx          # re-export only: export default from layouts/
│   ├── page.tsx            # re-export only: export default from modules/
│   ├── loading.tsx         # minimal markup — import skeleton from layouts/ or modules/
│   └── error.tsx           # minimal markup — import error UI from layouts/ or modules/
├── layouts/
│   └── <layout-name>/      # Component Structure applies here
│       ├── index.ts
│       ├── <layout-name>.tsx
│       ├── <layout-name>.types.ts
│       ├── <layout-name>.module.css
│       ├── <layout-name>.store.ts    # optional
│       ├── <layout-name>.context.tsx # optional
│       ├── <layout-name>.hooks.ts    # optional
│       └── components/
│           └── <component-name>/     # Component Structure applies here
├── modules/
│   └── <module-group>/
│       └── <module-name>/            # Component Structure applies here
│           └── <sub-module-name>/    # sub-modules nest inside their parent module folder
├── components/             # App-level shared components (Component Structure applies)
├── config/                 # App, framework, and env configs
│   └── <config-name>.ts
├── context/                # Global React context for this app (if needed)
│   └── <context-name>.tsx
├── stores/                 # Zustand stores shared across components
├── lib/
│   └── api.ts              # the app's single configured Axios instance
└── assets/
    ├── img/
    ├── svg/
    ├── fonts/
    ├── vid/
    └── ...
```

---

## Lifecycle Rules

### Packages vs Apps — key distinction

|                   | Packages (`/packages/*`)                                      | Apps (`/apps/*`)                                           |
| ----------------- | ------------------------------------------------------------- | ---------------------------------------------------------- |
| Barrel chain      | 3 levels: component → group → `src/index.ts`                  | 2 levels: component → module or layout group               |
| Public API        | Yes — consumed by other packages and apps                     | No — internal to the app only                              |
| Breaking changes  | High stakes — grep all consumers first                        | Low stakes — only affects the one app                      |
| Docs required     | `packages/<pkg>/docs/<Name>.md` + `usage-doc/<pkg>/<Name>.md` | None required (optional inline README for complex modules) |
| App Router wiring | N/A                                                           | `app/` page must re-export from `modules/` or `layouts/`   |

> **Canonical package-doc path (reconciled).** Package component implementation docs live at
> `packages/<pkg>/docs/<Name>.md` — this is canonical and wins over the colocated
> `packages/<pkg>/src/<group>/<Name>/docs/README.md` variant. It matches both the explicit rule
> above and the majority on-disk convention (`packages/{admin,api-client,ui,utils}/docs/*.md`). Two
> legacy outliers — `FormShell` and `ModalTableShell` (colocated `src/.../docs/README.md`) — should
> migrate to the canonical path on their next substantive edit. Do **not** create new colocated
> `docs/README.md` files for package components.

---

### Packages

#### Creating a new package

1. Create the directory under `packages/<pkg-name>/`.
2. Add `package.json` with `name: "@peppermint/<pkg-name>"`, `main`, `types`, and `exports` fields following the pattern of existing packages.
3. Add the package to the root `pnpm-workspace.yaml` if it is not auto-discovered.
4. Add `src/index.ts` as the public API barrel — nothing is public unless exported here.
5. Update the dependency direction table in this file to include the new package.
6. If the new package imports other internal packages, verify those imports respect the dependency direction rule.

#### Creating a package component

1. Create the component folder with required files (`.tsx`, `.types.ts`, `index.ts`).
2. Export from the component's own `index.ts`.
3. Add to the group barrel (e.g., `shells/index.ts`, `components/index.ts`).
4. Add to the package root `src/index.ts` if it is part of the public API.
5. Create `packages/<pkg>/docs/<Name>.md` — implementation reference (internals, key decisions).
6. Create `usage-doc/<pkg>/<Name>.md` — consumer reference (props, usage examples).
7. _Once `apps/storybook` exists_ (it does not yet — see `STANDARDS.md` cat 19, DORMANT): if the component is public-facing, add a story at `apps/storybook/stories/<pkg>/<Name>.stories.tsx` covering default, loading, empty, error, and disabled states. Skip until the app is scaffolded — do not create the app to satisfy this step.

#### Editing a package component

| What changed                        | Files that must also change                                                 |
| ----------------------------------- | --------------------------------------------------------------------------- |
| Prop added / removed / type changed | `.types.ts` · `packages/<pkg>/docs/<Name>.md` · `usage-doc/<pkg>/<Name>.md` |
| Sub-component added                 | `components/index.ts` · parent `index.ts` if now publicly exported          |
| Sub-component removed               | Remove from `components/index.ts` · check package root barrel               |
| Hook extracted to `.hooks.ts`       | Add `.hooks.ts` · export from component `index.ts`                          |
| Context extracted to `.context.ts`  | Add `.context.ts` · export from component `index.ts`                        |
| Component renamed                   | Rename folder + all files + update all 3 barrel levels + both doc files     |
| Internal refactor (no API change)   | No doc or barrel changes needed                                             |

#### Deleting a package component

1. **Grep first** — `grep -r "<ComponentName>" apps/ packages/` — do not delete if consumers exist; coordinate the removal instead.
2. Remove from all barrel levels: component `index.ts` → group `index.ts` → `src/index.ts`.
3. Delete `packages/<pkg>/docs/<Name>.md`.
4. Delete `usage-doc/<pkg>/<Name>.md`.
5. If `apps/storybook` exists (not yet — see cat 19 DORMANT), check `apps/storybook/stories/` for a story file and delete it with the component.
6. If the component owned a context or Zustand store, grep for consumers of those exports too before removing.

---

### Apps

#### Creating an app module or layout

1. Create the module/layout folder under `modules/<group>/<name>/` or `layouts/<name>/`.
2. Export the component from the folder's `index.ts`.
3. Add to the group barrel (`modules/<group>/index.ts` or `layouts/index.ts`).
4. Wire `app/` page or layout file to re-export from the module/layout — no logic in `app/`.
5. No usage-doc required. Add an inline `docs/README.md` only for modules complex enough that a new contributor would be lost without it.

**Sub-modules** belong inside their parent module folder, not as siblings. If `organization` has sub-modules like `accounts` or `roles`, they live at `modules/<group>/organization/accounts/` and `modules/<group>/organization/roles/` — never at `modules/<group>/organization-accounts/`. The group barrel exports all of them, and their internal imports resolve relative to the parent module folder.

**Sub-module routing rule:**

- If a parent module already has sub-modules, do not create or edit files at the parent level.
- Place all new work inside the appropriate sub-module folder (`modules/<group>/<module>/<sub-module>/`).
- If the user hasn't specified a sub-module, ask for its name before writing any code.
- Once confirmed, create the sub-module folder (if it doesn't exist) and implement there.

#### Editing an app module or layout

| What changed                       | Files that must also change                             |
| ---------------------------------- | ------------------------------------------------------- |
| Module moved to a different group  | Update `app/` re-export path + old group barrel         |
| Sub-component added under a layout | Add to `layouts/<name>/components/index.ts`             |
| Sub-component removed              | Remove from `layouts/<name>/components/index.ts`        |
| Module or layout renamed           | Rename folder + files + `app/` re-export + group barrel |
| Internal refactor                  | No structural changes needed                            |

#### Deleting an app module or layout

1. Check `app/` for any page or layout file re-exporting it — delete or replace those files first.
2. Remove from the group barrel (`modules/<group>/index.ts` or `layouts/index.ts`).
3. Delete the module/layout folder.
4. If an inline `docs/README.md` exists, delete it with the folder.

---

### Documentation lifecycle

**Packages — both doc files move together:**

| Event                  | `packages/<pkg>/docs/<Name>.md` | `usage-doc/<pkg>/<Name>.md`    |
| ---------------------- | ------------------------------- | ------------------------------ |
| Component created      | Create (implementation notes)   | Create (props, usage examples) |
| Public API changed     | Update                          | Update                         |
| Internal refactor only | No change needed                | No change needed               |
| Component deleted      | Delete                          | Delete                         |

**Apps:**

- No usage-doc.
- Inline `docs/README.md` is optional; only create for genuinely complex modules.
- If an inline README exists and the module is deleted, delete the README with it.

---

## AI Map Authoring

When creating or updating `docs/AI.md` files (app-level or module-level), read `.claude/AI-AUTHORING.md` for required structure, content rules, style guide, and examples.

**Navigation pattern:**

```
CLAUDE.md → apps/<app>/docs/AI.md → module docs/AI.md → source files
```

Read docs first. Only open source files when docs identify them as relevant or are missing/stale.

---

## Governance Failure Logging

When you observe a **real, in-session** governance failure — a rule that was missing,
contradictory, or ignored; a command that drifted; a hook that misfired; or a verification
gate that wasn't run — append one row to `.claude/FAILURE-LOG.md`, using exactly one cause
from the fixed list in that file.

- Record only observed failures. No hypothetical or "could-have" risks.
- A logged entry is the **only** thing that authorizes a new governance mechanism, and any
  corrective change is limited to the `justified-response` for that cause. See
  `.claude/GOVERNANCE.md` for the cause→justified-response table.
