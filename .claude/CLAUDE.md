# Peppermint Frontend Architecture

Turborepo monorepo. UI lives in `@peppermint/ui` (Mantine wrapper) and is consumed by apps. Apps will be Next.js using the App Router.

## Task Sizing Gate — evaluate this FIRST, before reading anything else

State the tier in the first line of your response (e.g. `Tier 0 — quick edit`). The user
may override with "treat this as tier N". When genuinely between two tiers, pick the
lower one and say why.

**Tier 0 — quick edit.** Touches ≤2 existing files AND creates no new surface: no new
file, no new export from a package, no new query/mutation, no new route, no change to a
package public API.
_Typical:_ copy/label changes, styling tweaks, bug fixes, adding a prop to an existing
component, reordering columns, changing a validation message.

- **Read:** only the files you are editing. Nothing else.
- **Do NOT read:** `STANDARDS.md`, `.claude/DESIGN.md`, `.claude/LIFECYCLE.md`,
  `rules.md`, any `docs/AI.md`, any `docs/design/*`.
- **Do NOT run:** `/design-decisions`, `/form-builder`, `/design-check`, `/simplify`,
  `/update-ai-map`, `/visual-review`. No `.todo` file. No phase commits. No review ask.
- **Verify:** `pnpm format`; plus `pnpm check-types` if any `.ts`/`.tsx` changed.
- The `anti-pattern-gate.sh` PreToolUse hook still applies — it is never bypassed.

**Tier 1 — feature edit.** Existing module, ≤5 files, new behaviour/state/fields, but no
new module, no new route, and no package public-API change.

- **Read:** the files you are editing + that module's own `docs/AI.md` + the specific
  `STANDARDS.md` section for the area touched — not the whole file.
- **Run:** `/form-builder` only when adding or removing form fields — not for editing an
  existing field's label, validation text, or default.
- **Verify:** `pnpm format && pnpm check-types && pnpm lint`.
- `.todo` file only if the work spans 3+ phases. No review ask unless requested.

**Tier 2 — build.** New module/sub-module/page, new package component, a change to a
package public API, API-boundary or auth work, or anything explicitly framed as a build.

- The full pipeline: `/design-decisions` → `/plan-module` → build → `.todo` file →
  phase commits → post-phase review ask (`PARALLEL.md` §7) → `/verify`.
- All read-before-write protocols in `STANDARDS.md` apply in full.
- `.claude/LIFECYCLE.md` is the create/edit/delete reference for this tier.

Every "always / any / whenever" elsewhere in this file and in `STANDARDS.md` is scoped by
this gate. Where they disagree, **this gate wins**.

## Monorepo Structure

**Packages:**

- `@peppermint/ui` — Mantine component wrapper (shared UI). Heavy Mantine domains are opt-in subpath exports: `@peppermint/ui/{charts,editor,carousel,code-highlight,dropzone,icons}` (not in the main barrel — import them from the subpath). Phosphor icons come from `@peppermint/ui/icons` — never from `@phosphor-icons/react` directly.
- `@peppermint/api-client` — HTTP client factory. `configureApiClient(config)` returns the app's Axios instance (auth-header injection, `{ success, data, meta }` envelope unwrap, single-flight 401 refresh).
- `@peppermint/admin` — admin shells (`AdminShell`, `DataTableShell`, `ModalTableShell`, `FormShell`), wrappers, auth pages, and the framework primitives under `src/{data,columns,actions,feedback}` — see [Framework Primitives](#framework-primitives).
- `@peppermint/utils` — shared utility functions

**Reserved packages** — these exist in the workspace with a `package.json` but are
currently **empty** (`src/index.ts` exports nothing). They are intentional placeholders;
do not import from, populate, or delete them except under explicit package-scoped work.

- `@peppermint/kanban` — reserved for kanban UI components (dependency direction below reflects the intended, not current, surface)
- `@peppermint/config` — reserved for shared config values
- `@peppermint/docs` — reserved

Apps live in `apps/` — see [App Structure](#app-structure) below. When creating an app, use Next.js with the App Router.

**Package dependency direction — do not violate this:**

```
apps/*  →  any @peppermint/* package
@peppermint/admin   →  @peppermint/ui, @peppermint/utils, @peppermint/api-client
@peppermint/kanban  →  @peppermint/ui, @peppermint/utils
@peppermint/ui      →  (no internal package imports)
@peppermint/utils   →  (no internal package imports)
packages must never import from apps/
```

`react`, `react-dom`, `@tanstack/react-query`, and `zustand` are `peerDependencies`
(not `dependencies`) in `@peppermint/ui` and `@peppermint/admin`, so the app supplies a
single copy. When adding one of these to a library package, use `peerDependencies` +
`devDependencies`, never `dependencies`.

## Stack Rules

**Framework versions (updated 2026-08-07):**

| Package               | Version             | Notes                     |
| --------------------- | ------------------- | ------------------------- |
| Next.js               | 16.3.0 (App Router) |                           |
| React                 | 19.2.8              |                           |
| Mantine               | 9.5.1               |                           |
| @tanstack/react-query | 5.101.4             |                           |
| Zustand               | 5.0.14              |                           |
| Framer Motion         | 13.0.0              | not yet installed         |
| TypeScript            | 6.0.3               | **held back** — see below |
| ESLint                | 9.39.5              | **held back** — see below |
| Turborepo             | 2.10.8              |                           |

Everything is at its latest release except **TypeScript** (latest 7.0.2) and **ESLint**
(latest 10.8.0), both held back because the lint stack breaks on them. Full reasoning:
`docs/architecture/decisions.md`.

Check these before assuming an API signature. Use `next/navigation` not `next/router`. Check Mantine 9 docs for prop names — they differ from v7.

**`@peppermint/ui`** — always import Mantine components from here, never from `@mantine/*` directly.

**Forms** — build module forms on **`FormWrapper`** from `@peppermint/admin` (the state / Zod-validation / dirty / submit engine, which wraps `@mantine/form`) — read fields via `useFormInstance()`, submit via `useFormControls()`. Do **not** hand-roll `useForm` for a module form. Add **`FormShell`** (which must sit inside `FormWrapper`) for full-page / multi-step form routes; a modal form (inside `ModalTableShell`) uses `FormWrapper` only, with `finalSubmitFn` handing values to the shell's mutation. Never use React Hook Form or other form libraries. Full API: `usage-doc/admin/FormWrapper.md` + `FormShell.md`. Run **`/form-builder`** for Tier 1+ form work — a new form surface, or adding/removing fields — since it owns the fillability/control-choice/ordering/disclosure reasoning that decides _what_ the form should be. A Tier 0 edit to an existing field's label, placeholder, validation text, or default does not need it.

**`@peppermint/api-client`** — the app calls `configureApiClient({ baseURL, refreshEndpoint })` once in `lib/api.ts` and exports the returned Axios instance (auth-header injection, `{ success, data, meta }` envelope unwrap, and single-flight 401 refresh are built in). Always import that instance from the app's `lib/api.ts` — never call `configureApiClient` or instantiate Axios inline in a component.

**React Query + Axios** — all server state goes through React Query. No fetching in `useEffect`. Query functions live in the component's `.hooks.ts` file, or in a `queries/` folder at the module root when shared across multiple components. Query keys live next to their query function. All mutations use `useMutation` — never call Axios directly in event handlers. Mutation functions follow the same co-location rule as query functions.

**State ownership:**

- Server/async data → React Query (`useQuery` / `useMutation`)
- Global client state → Zustand — colocate in `<Component>.store.ts`, or `stores/` at the app root for state shared across multiple components
- Scoped subtree state → React Context
- Local component state → `useState`

**Server vs Client Components** — default to Server Components. Add `"use client"` only when the component uses browser APIs, React hooks, or event handlers. Never add `"use client"` to `app/` layout or page files (those are re-exports only). When a module needs interactivity, the `app/` file stays a Server Component and imports from a `"use client"` module. All components in `@peppermint/*` packages require `"use client"` — Mantine depends on hooks.

**Routing** — Next.js App Router. `app/` pages and layouts are re-export files only — no logic lives there. Special files (`loading.tsx`, `error.tsx`, `not-found.tsx`) may contain minimal markup but must import their visual content from `layouts/` or `modules/`. No client-side router libraries.

**Styling** — pick in this order:

1. Mantine component props (`color`, `size`, `p`, `m`, etc.) — use these first.
2. Mantine `style` prop — for one-off values not covered by props.
3. CSS Modules (`.module.css`) — for complex selectors, pseudo-elements, or animations that can't be expressed inline.

Never use the `sx` prop (deprecated). Never apply global CSS classes to Mantine components.

**Modals** — the app theme sets the `Modal` body padding to `0` globally, so modal content renders edge-to-edge by default. **Always confirm this first** by checking the app's Mantine component overrides at `apps/<app>/config/theme/theme.mantine.components.tsx` (the `Modal.extend` → `styles.body.padding` value) before deciding how to add padding back. Whenever you open a modal you must restore the padding yourself:

- `Modal` / `Modals` (component or `modals.open`) — **do not reach for `styles`.** Contain the body content in structural elements — `Box`, `Stack`, `Modal.Section` — and set padding via the `p` prop on those containers. Padding lives on the content wrapper, never on the modal's own `styles`.
- `useConfirmModal` / `modals.openConfirmModal` — here you **do** use `styles`: add padding through `inner` (the inner content wrapper), so the confirm body and actions aren't flush against the edges.

Never ship a modal whose content sits flush against the modal edges.

**Images** — use Next.js `<Image>` (from `next/image`) for all images in `assets/img/`. Use a plain `<img>` only for externally-hosted images where the source domain can't be added to `next.config`.

**Error handling:**

- API errors and user-facing messages → Mantine notifications (via `@peppermint/ui`)
- Unexpected runtime errors → React error boundaries, placed at the module level (not the app root)
- Never swallow errors silently

**Phosphor Icons** — only icon library. Default weight `regular`. Always include `aria-label` on meaningful icons.

**Framer Motion** — for intentional animations only. Any animation with duration > 300ms or that shifts layout must check `useReducedMotion()` and skip or reduce motion when true.

**Accessibility** — semantic HTML first: use the right element before reaching for ARIA. No div-soup. Target WCAG 2.1 AA — covers contrast, keyboard navigation, and screen reader support.

## Naming Conventions

**Folders:** `kebab-case`  
**Component files:** `PascalCase` (e.g., `UserProfileCard.tsx`)  
**Non-component files:** `camelCase` (e.g., `queryKeys.ts`)  
**Layouts:** folder `kebab-case`, export `PascalCase` matching the folder (e.g., `root-layout` → `LayoutRoot`)  
**Modules:** folder `kebab-case`, export prefixed with `Module` (e.g., `dashboard` → `ModuleDashboard`)

## TypeScript

- Strict mode. No `any`, no `@ts-ignore` without a comment explaining why.
- Functional components only. Props typed as `[Name]Props` above the component.
- Shared props for components within `@peppermint/*` packages use local `.types.ts` files colocated with the component. If `@peppermint/types` is ever created under `/packages/types`, migrate shared types there — but do not create the package speculatively.

## Component Structure

This is the base structure for **any component anywhere** in the monorepo — packages, layouts, modules, or apps.

```
<ComponentName>/              # folder in kebab-case
├── <ComponentName>.tsx       # required — main component
├── <ComponentName>.types.ts  # required — props and component-specific types
├── <ComponentName>.module.css    # if not using Mantine defaults
├── <ComponentName>.context.ts    # if component owns a React context
├── <ComponentName>.store.ts      # if component needs complex Zustand state
├── <ComponentName>.hooks.ts      # reusable hooks extracted from the component
├── <ComponentName>.utils.ts      # one-off helpers
├── <ComponentName>.stories.tsx   # when Storybook is relevant
├── <ComponentName>.test.tsx      # when tests are added
└── index.ts                      # required — barrel export
```

- Props and types go in `.types.ts`, not in the main component file
- Complex state → `.store.ts`. Simple UI state → `useState`
- Reusable logic → `.hooks.ts`. One-off helpers → `.utils.ts`
- Export everything relevant in `index.ts`: `import { UserCard, type UserCardProps } from '@peppermint/ui'`

Extract thresholds for `.hooks.ts` / `.store.ts` / `.context.ts` / `.utils.ts` /
`components/`: `.claude/rules.md` (also in `.claude/LIFECYCLE.md`).

## Lifecycle Rules

> Creating, editing, renaming, and deleting packages, package components, and app
> modules/layouts — plus the packages-vs-apps distinction and the documentation
> lifecycle — live in **`.claude/LIFECYCLE.md`**. Tier 2 work only.

## Development Workflow

**Before writing any code — run this checklist:**

1. Size the task with the [Task Sizing Gate](#task-sizing-gate--evaluate-this-first-before-reading-anything-else) and state the tier.
2. Check `@peppermint/ui` exports AND the `@peppermint/admin` [Framework Primitives](#framework-primitives) — don't hand-roll a resource API, query keys, a mutation-with-notification, a status/date column, a row-action menu, a reason-confirm modal, or a list module when a primitive already exists.
3. **(Tier 2)** For a module/sub-module build, run `/design-decisions` (pre-build design reasoning — pages, form/column/icon order, feasibility) before `/plan-module`, and identify the module type (`.claude/LIFECYCLE.md → Module Types`) before touching files.
4. **(Tier 1+)** If the task adds or removes form fields, or builds a new form surface, run `/form-builder` before writing fields.
5. **(Tier 2)** If the task spans more than five files, write a plan first.
6. If the task doesn't fit a pattern described in this file — stop and ask. Don't invent a new pattern.

**General rules:**

- Do not work on the main branch. Always create a new branch: `dev/<work-name>` and push it at the end.
- Use pnpm, not npm.
- Verification scales with tier — see the gate above. Full risk tiers and category list: `STANDARDS.md → Verification & Testing Standards`.
- Do not read the full folder structure speculatively — only read what the task requires.
- **(Tier 1 with 3+ phases, or Tier 2)** Track the work in `.todo/<task-name>-todo.md` at the repo root (`kebab-case`, derived from the feature name): every planned step as a `- [ ]` checkbox organized into **Phases**, checked off immediately as each completes. It is the single source of truth — not memory or conversation context. When work is dispatched to parallel agents, only the main session writes it. Delete it once the task is complete. Tier 0 does not use a `.todo` file.

**Parallel Agent Dispatch & Phase Workflow** (full protocol: `.claude/PARALLEL.md`):

- When a task contains 2+ **independent** units — modules/sub-modules to build, or verification scopes to run — dispatch subagents concurrently in a single message (`module-builder` per module, `verifier` per scope; definitions in `.claude/agents/`). Sequential execution is reserved for genuinely dependent work.
- File ownership: dispatched agents write only inside their assigned folder. The orchestrator (main session) owns all shared wiring (group/parent barrels, `app/` routes, parent `docs/AI.md`), the `.todo` file, all fixes, and all git operations.
- After each phase (applies to single-task work too): `git add` + `git commit` the phase's changes with a clear message in the repo commit format.
- After each phase, **ask before running** a post-phase adversarial code review — never launch one unprompted. Ask two things in one go: whether to review this phase at all, and if so **dual** (`mcp__codex__codex` + one `adversarial-reviewer`) or **Claude-only** (one `adversarial-reviewer`). Recommend based on risk — dual for package-API / cross-cutting / security-sensitive phases, Claude-only otherwise — but the answer is the user's. Then apply the fixes as the orchestrator, and commit. Full triggers: `.claude/PARALLEL.md` §7.
- Refactor when it genuinely improves clarity or reduces duplication — not as a side effect of unrelated tasks.
- Split long files and components when they're doing too much, not just when they're long.
- No new dependencies that overlap the existing stack without flagging it first.
- Be concise in responses. Don't explain what you're about to do — just do it.
- Do not create extra documents beyond what is specified in the Lifecycle Rules.

## Code Quality

**Formatting** — run `pnpm format` before committing. The repo has no Prettier config file; it uses all Prettier v3 defaults (80-char print width, 2-space indent, double quotes, trailing commas). Never commit unformatted code.

**Import order** (top to bottom, each group separated by a blank line):

1. React / Next.js
2. Third-party packages
3. `@peppermint/*` packages
4. App-level aliases (`@/*`)
5. Relative imports (`./`, `../`)

**Function length** — if a function exceeds ~40 lines, extract the excess into a named helper. Prefer many small named functions over one large one.

**Conditional depth** — max 2 levels of nested ternaries. Beyond that, use an early return or a named variable.

**Logical grouping** — within a component, keep hooks together at the top, derived values next, handlers after, and JSX last. Do not interleave them.

## Bug Finding & Fixing

**Before writing any fix:**

1. Reproduce the bug with a minimal case. If you can't reproduce it, don't fix it.
2. Classify the bug type before touching code:
   - **Render bug** — wrong output for given props/state → check component logic and conditional rendering
   - **State bug** — stale or incorrect data → check React Query cache, Zustand store, useState initialization
   - **Async bug** — race condition, missing loading/error state, double-fetch → check useQuery deps, useMutation flow, component lifecycle
   - **Type bug** — runtime shape mismatch → check DTO types vs API response, check type narrowing
   - **Layout bug** — visual only, no logic error → check Mantine props, CSS modules, responsive breakpoints
3. Read the error message completely before searching for a fix. Stack traces tell you where, not just what.
4. Make the smallest possible diff. A bug fix that also refactors is two separate things — split them.
5. After fixing: verify the original repro no longer triggers, and check adjacent code paths for the same class of bug.

**Do not:** Patch the symptom when the root cause is findable. Wrap in try/catch to silence an error. Add a `|| []` fallback without understanding why the value is undefined.

## App Structure

Apps live in `/apps/<app-name>/`. **There is no `src/` directory** — every folder sits at the app root, and `@/*` maps to `./*`. The `app/` directory is thin — it only imports from `layouts/` and `modules/`. All components follow the [Component Structure](#component-structure) above.

> Full directory tree: `.claude/LIFECYCLE.md → App Structure`.

**Server vs client at the app root.** `@peppermint/ui` carries `"use client"` on
its barrel, so in a Server Component its exports may be **rendered** (components)
but never **read** (objects, helpers, functions) — a read yields a
client-reference proxy. Keep the Mantine theme on the client side of the
boundary: a `"use client"` providers component imports it, and the Server
Component layout imports only type-safe constants. See
`apps/gunaso/docs/AI.md` → "The client boundary".

**Naming rule:** layout folders use `kebab-case` and export a `PascalCase` named export matching the folder name (e.g. `root-layout` → `LayoutRoot`). Module folders follow the same pattern (e.g. `dashboard` → `ModuleDashboard`, prefixed with `Module`). Pages and layouts in `app/` only re-export from `layouts/` or `modules/` — no logic lives there.

`app/layout.tsx`

```tsx
import { LayoutRoot } from "../layouts/root-layout";
export default LayoutRoot;
```

`app/page.tsx`

```tsx
import { ModuleDashboard } from "../modules/dashboard";
export default ModuleDashboard;
```

## Framework Primitives

`@peppermint/admin` provides building blocks that absorb the boilerplate a list/CRUD
module used to hand-write. **Reach for these before hand-rolling.** Full API +
examples: `usage-doc/admin/primitives.md`.

- **Data** — `createResourceApi` (typed `list/get/create/update/remove/action`, with the `meta.count → total` remap and DRF `ordering`), `createQueryKeys` (typed array-form keys — never stringly-typed `"resource.list"`), `useAppMutation` (+ `configureAppMutations`) for mutation + notification + invalidation in one call.
- **Columns** — `StatusBadge`, `statusColumn`, `dateColumn`, `booleanColumn`. Each returns a `DataTableShellColumn<T>`.
- **Row actions** — `RowActionsMenu`, `rowActionsColumn`, `openReasonConfirmModal`.
- **Forms** — `FormWrapper` (engine: state, Zod validation, dirty tracking, multi-step, submit — read fields with `useFormInstance()`, submit with `useFormControls()`), `FormShell` (full-page header/stepper/footer/dirty-banner chrome; must sit inside `FormWrapper`). Modal forms use `FormWrapper` only.
- **Feedback** — `ModuleErrorBoundary`, the mandated module-level error boundary (wrap module content, pass `resetKeys`).
- **List modules** — `createListModule(config)` from `@/components/createListModule` collapses `RequireStaff → ModuleHeader → ModalPaper → ModalTableShell` into a config. Use it for staff CRUD list pages.

**Shell type contract** — `ModalTableShell<TRow, TCreate = TRow, TEdit = TCreate>` and `ModalFormComponentProps<TRecord, TFormValues = TRecord>`: a form's value shape is a **separate generic** from the table row, so `onSubmit`/`onCreateApi`/`onEditApi` are typed to the form values — **no `as unknown as` casts**. Specify the generics at the call site (e.g. `<ModalTableShell<Grant, GrantFormValues>>`).

**Domain row types** — the shells constrain `T extends object`, so a table/form row type is a **plain interface**. Do **not** add `extends Record<string, unknown>` to a domain entity to satisfy a shell (only React-Flow node data legitimately needs it).

## Module Types

> The four types (`ContainedModule` / `MultiPageModule` / `ModalModule` / `RouteModule`),
> the decision flow, and where each lives: `.claude/rules.md` (quick table) and
> `.claude/LIFECYCLE.md → Module Types` (full). Pick one before writing any Tier 2 code.

## Anti-Patterns

Things that look right but are wrong in this codebase. These apply at **every tier**.

**Hard-blocked by `anti-pattern-gate.sh` — the write will be rejected:**

- Importing from `@mantine/*` directly — add the re-export to `@peppermint/ui` first
- Fetching in `useEffect` — always `useQuery`
- Calling Axios inline — use `useMutation` with the app's `lib/api.ts` instance
- `"use client"` or any logic in an `app/` page or layout file (re-export only)
- `extends Record<string, unknown>` on a domain row type — shells constrain `T extends object`

**Not blocked, still wrong:**

- Importing `@peppermint/api-client` directly in a component — use the app's `lib/api.ts`
- Importing across the wrong package boundary (see dependency direction above)
- `as unknown as` at the modal/form boundary — specify the shell generics instead
- Props typed inline instead of in `.types.ts`
- Creating a new Zustand store before checking whether one already owns that state
- Sibling `<module>-<sub>/` folders — sub-modules nest inside their parent
- Hand-rolling what a Framework Primitive already owns
- Unnecessary `"use client"` in an app module — default to Server Components
- A `components/` subfolder for tidiness rather than the documented threshold
- Inventing a new pattern when uncertain — stop and ask

> Full annotated list with rationale: `.claude/rules.md → Anti-patterns`.

## Git Commit Format

```
[<package-name or app-name>/<component-name or file-name>] <update-type>: <description>
```

Note: Square brackets are a part of the commit message.

**Update types:** `add` · `fix` · `update` · `remove` · `docs`

Examples:

- `[@peppermint/ui/UserCard] add: new UserCard component`
- `[@peppermint/auth] fix: handle logout errors gracefully`
- `[admin-app/dashboard] update: improve layout responsiveness`

---

## Frontend Agentic Standards

> Full standards live in `.claude/STANDARDS.md` — component quality, UI states, responsive, accessibility, motion, performance, state ownership, forms, API contracts, data fetching, documentation, verification, and git workflow. **Read it per the Task Sizing Gate**: not at all for Tier 0, the relevant section only for Tier 1, in full for Tier 2.

**Key rules (all tiers):**

- Handle all UI states: loading, empty, error, success, disabled, pending mutation.
- No raw hex colors, arbitrary spacing, or one-off visual values — use design tokens.
- Every data-driven component must use `useQuery`. No `useEffect` fetching.
- One PR per task/feature. Use `/pre-pr` to prepare.

**Tier 1+ only:**

- Read `apps/<app>/docs/AI.md` and the module's `docs/AI.md` before touching code.
- Read design docs (`design-system.md`, `motion-system.md`, `DESIGN.md`) before visual work; when a Tier 2 surface needs a direction those docs do not answer, run `/ui-ux-pro-max` (search + translate only; `/sync-design` remains the token writer).
- Update `docs/AI.md` whenever module structure changes. Use `/update-ai-map`.
- Backend docs arrived or changed → `/sync-api <app> <domain>` (canonical intake: `docs/backend/<domain>/`; never guess DTO shapes a contract digest answers).
- Design guidelines arrived or changed → `/sync-design <app>` (produces `docs/design/` + theme tokens).

`/visual-review <route>` runs **only when the user asks for it by name**. Do not run it proactively after visual work, and do not offer to install its tooling unprompted. When it has not run, say so plainly in the completion report — the rendered result is unverified, not merely unmentioned.

> Build-time reference — package/module create-edit-delete lifecycle, documentation
> lifecycle, module types, the app directory tree, AI-map authoring, and governance
> failure logging: **`.claude/LIFECYCLE.md`**.
