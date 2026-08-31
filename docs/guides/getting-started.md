# Getting Started

## Requirements

- **Node** ≥ 20.19 (developed on 24.x)
- **pnpm** 10.10 — the repo pins it via `packageManager`; use `corepack enable`
  rather than a global install
- npm is not used. `package-lock.json` should never appear.

## Setup

```bash
pnpm install
pnpm build
```

`pnpm build` compiles every package to `dist/`. Do it once before anything else —
typechecking a package reads its dependencies' emitted `.d.ts`, not their source,
so an unbuilt workspace produces confusing "cannot find module" errors.

## Daily commands

| Command             | What it does                                   |
| ------------------- | ---------------------------------------------- |
| `pnpm build`        | compile all packages (Turbo-cached)            |
| `pnpm check-types`  | `tsc --noEmit` across the workspace            |
| `pnpm lint`         | ESLint across the workspace                    |
| `pnpm format`       | Prettier, write mode                           |
| `pnpm format:check` | Prettier, check only — for CI                  |
| `pnpm clean`        | remove `dist/`, `.turbo/`, and `node_modules/` |

Scope any of them to one package:

```bash
pnpm --filter @peppermint/admin check-types
pnpm --filter @peppermint/ui build
```

Turbo caches aggressively. If a result looks impossible, `pnpm clean && pnpm install`
first — but read [the build graph](../architecture/monorepo.md#task-graph) before
assuming the cache is wrong, since `globalDependencies` already covers the shared
configs.

## The tree in thirty seconds

```
packages/   the seven @peppermint/* packages — start at architecture/packages.md
apps/       Next.js apps — none exist yet
docs/       you are here
usage-doc/  API docs for individual package exports
.claude/    the rules: CLAUDE.md is the authority, STANDARDS.md the detail
```

## Before writing code

1. Read [`.claude/CLAUDE.md`](../../.claude/CLAUDE.md). It is normative and short.
2. Check what already exists — `@peppermint/ui` exports and the
   [admin primitives](../packages/admin.md) — before hand-rolling a fetch, a
   query key, a mutation-with-notification, or a status column.
3. For anything spanning more than two files, write a plan first, and create
   `.todo/<task-name>-todo.md` with phased checkboxes.
4. If the task does not fit a pattern in CLAUDE.md — stop and ask. Do not invent
   a new pattern.

## Adding the first app

There is no app yet. `apps/*` is already a workspace glob, so scaffolding one
needs no workspace change. What it does need is in
[monorepo.md](../architecture/monorepo.md#adding-an-app) and CLAUDE.md →
"App Structure".
