# Packages & Dependency Direction

Seven packages. Four carry code, three are reserved and intentionally empty.

| Package                  | Role                                         | State   |
| ------------------------ | -------------------------------------------- | ------- |
| `@peppermint/ui`         | The single door to Mantine                   | Base    |
| `@peppermint/api-client` | HTTP client factory                          | Base    |
| `@peppermint/admin`      | Admin shells, wrappers, framework primitives | Partial |
| `@peppermint/utils`      | Framework-agnostic helpers                   | Base    |
| `@peppermint/kanban`     | Reserved for kanban UI                       | Empty   |
| `@peppermint/config`     | Reserved for shared runtime config values    | Empty   |
| `@peppermint/docs`       | Reserved                                     | Empty   |

Per-package detail: [ui](../packages/ui.md) · [api-client](../packages/api-client.md) ·
[admin](../packages/admin.md) · [utils](../packages/utils.md) ·
[reserved](../packages/reserved.md).

## Dependency direction

```
apps/*  ────────────────►  any @peppermint/* package

@peppermint/admin   ────►  ui, utils, api-client
@peppermint/kanban  ────►  ui, utils
@peppermint/ui      ────►  (nothing internal)
@peppermint/utils   ────►  (nothing internal)

packages/*  ──✗──►  apps/*        never, in any direction
```

Two rules do the real work:

**`@peppermint/ui` imports nothing internal.** It is the base of the graph. The
moment it depends on `utils` or `admin`, every consumer inherits that subtree and
the "just import a Button" cost stops being small.

**Packages never import from apps.** An app is a leaf. If a package needs
something an app has, that something belongs in the package.

Adding an edge to this graph means editing the table in CLAUDE.md as well —
the table is normative, this page is the explanation.

## Peer dependencies

`react`, `react-dom`, `@tanstack/react-query`, and `zustand` are
**peerDependencies** (plus devDependencies for local builds) in `ui` and
`admin` — never plain dependencies.

The reason is singleton state. Two copies of React means hooks throw; two copies
of React Query means two caches, so a mutation invalidates a key that the
component reading it never sees. Peer-declaring them forces the consuming app to
supply exactly one copy.

When you add one of these to a library package:

```jsonc
"peerDependencies": { "react": "^19.2.8" },
"devDependencies":  { "react": "19.2.8" }   // for building and typechecking here
```

Runtime-only libraries — Axios in `api-client`, Mantine in `ui` — are ordinary
dependencies. They hold no cross-tree state, so duplication is a size problem
rather than a correctness one.

## Package anatomy

Every package looks the same:

```
packages/<pkg>/
├── package.json          name, exports map, scripts
├── tsconfig.json         two lines, extends the root base
├── eslint.config.mjs     two lines, extends the root base
├── docs/                 implementation docs, one per component
└── src/
    ├── index.ts          the public API — nothing is public unless exported here
    └── <group>/          shells, data, columns, components, …
        └── <Name>/       the Component Structure from CLAUDE.md
```

Packages use a **three-level barrel chain**: component `index.ts` → group
`index.ts` → `src/index.ts`. Apps use two levels. See
[Imports & barrels](../conventions/imports-and-barrels.md).
