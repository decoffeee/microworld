# Custom Modules — Build Guide (ModalModule & RouteModule)

> Read this after the router (`SKILL.md`) has classified the work as **Custom**.
> ModalModule and RouteModule (`.claude/LIFECYCLE.md → Module Types`) are distinct types,
> not aliases of the Contained patterns. Neither is dispatched to a `module-builder`
> agent — both are **built inline by the orchestrator** (`.claude/PARALLEL.md` §1). A
> dispatched builder that receives `[CUSTOM]` must stop and report it.

## ModalModule — non-routed overlay

**Definition:** triggered from another module, overlays the page, opened via **state, not
a route**. No URL segment, no `app/` page.

**How it is wired**

- A parent (usually a layout) owns open/close with `useDisclosure` and mounts the modal
  **only while open**, so its queries do not fire until the user opens it.
- The trigger is an event on another component calling `open()` — never navigation.
- The module exports the modal component from `index.ts`; the parent mounts it. Do not
  add an `app/…/page.tsx`.

**File structure**

```
modules/<group>/<name>/
├── index.ts                 # exports <Name>Modal
├── <name>.tsx               # the modal (tabs/sections, or a single form)
├── <name>.types.ts          # { opened, onClose } + local unions
├── <name>.hooks.ts          # useQuery / useAppMutation, keys via createQueryKeys
├── components/
└── docs/AI.md               # states "Module type: ModalModule — not routed" + the trigger + "Do not re-add a route"
```

**Rules:** React Query for data; open/close in the parent (not a store); tab state local
`useState`; forms on `FormWrapper` without `FormShell`; restore modal padding on the
content container (`CLAUDE.md → Styling → Modals`); doctrine in `DESIGN.md` Part 5F.

## RouteModule — owns its own layout shell

**Definition:** a top-level route that needs its **own layout**, different from the app
default, wired in `app/`.

**Reference:** `apps/mojito-app/modules/core/auth/` (`/sign-in`, `/forgot-password`,
outside the `(admin)` group, no `AdminShell`, no auth gate) and
`apps/gunaso/modules/core/auth/`. Both predate the naming rule and use kebab-case
component files; new components follow `CLAUDE.md → Naming`.

**How it is wired**

- The route lives **outside** the layout group that carries the default chrome (in
  mojito-app, beside `app/(admin)/`), or under its own route group with its own
  `layout.tsx` re-export.
- The `app/` page is still a one-line re-export; the layout choice is what makes it a
  RouteModule.
- Shared chrome (an `auth-frame` component, `AuthShell` from `@peppermint/admin`) is
  reused before anything is composed from scratch.

**File structure**

```
modules/<group>/<name>/
├── index.ts                 # exports Module<Name>, Module<Name><Page>…
├── <name>.types.ts / .constants.ts / .schema.ts / .api.ts / .hooks.ts
├── components/              # <Name>Fields, provider buttons, frame
├── pages/<page>/<page>.tsx  # one folder per route
└── docs/AI.md               # "Module type: RouteModule — owns its own layout (<path>)"
app/<route>/page.tsx         # one-line re-export (orchestrator-owned)
app/<route>/layout.tsx       # only if the module needs its own layout file
```

**Rules:** `app/` files stay logic-free; React Query for server state (the one accepted
`useEffect` is an "already signed in → redirect" check, not a fetch); respect the backend
security posture (a sign-in never reveals which field was wrong).

## Orchestrator checklist for Custom work

- Build inline — never dispatch to a `module-builder`.
- No CRUD shell. If it manages a list with create/edit/delete, it is Contained — re-run
  the router.
- Wire the trigger (ModalModule) or the `app/` files (RouteModule) yourself.
- Author `docs/AI.md` and run `/update-ai-map`.
