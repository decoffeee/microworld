# Monorepo Layout & Build Graph

## The tree

```
justgriha/
├── .claude/              governance: CLAUDE.md, STANDARDS.md, agents, hooks, skills
├── .todo/                per-task checklists (transient — deleted when the task ships)
├── apps/                 Next.js apps — `gunaso` (App Router, everything under src/)
├── docs/                 this folder — the central documentation hub
├── packages/             the seven @peppermint/* packages
├── usage-doc/            consumer-facing API docs, one file per exported component
├── eslint.config.mjs     shared flat ESLint config, extended by every package
├── tsconfig.base.json    shared strict TypeScript config, extended by every package
├── turbo.json            task graph
└── pnpm-workspace.yaml   workspace globs: apps/*, packages/*
```

Apps put every folder at the app root — there is no `src/` — with `@/*` mapped
to `./*`. See
CLAUDE.md → "App Structure" for the full tree and
[`apps/gunaso/docs/AI.md`](../../apps/gunaso/docs/AI.md) for a worked example.

## Why the shared configs sit at the root

`tsconfig.base.json` and `eslint.config.mjs` are at the repo root rather than in
a `@peppermint/config` package, because `@peppermint/config` is **reserved and
must stay empty** (CLAUDE.md, "Reserved packages"). Root-level files also avoid a
bootstrap problem: a config package has to be built before anything can lint it.

Every package extends both with two lines:

```jsonc
// packages/<pkg>/tsconfig.json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": { "rootDir": "src", "outDir": "dist" },
}
```

```js
// packages/<pkg>/eslint.config.mjs
import base from "../../eslint.config.mjs";
export default base;
```

Package-local rules are _appended_ to that array. Never edit the root config to
solve one package's problem — `@peppermint/ui` shows the pattern, switching off
`no-restricted-imports` for itself alone.

## Task graph

Defined in `turbo.json`. Four tasks matter day to day:

| Task          | Depends on | Cached | Notes                                |
| ------------- | ---------- | ------ | ------------------------------------ |
| `build`       | `^build`   | yes    | `tsc` → `dist/`; skips `.md` changes |
| `check-types` | `^build`   | yes    | `tsc --noEmit`                       |
| `lint`        | `^build`   | yes    | ESLint over `src`                    |
| `dev`         | —          | no     | persistent                           |

`^build` means "build every workspace dependency first". Because
`@peppermint/admin` depends on `ui`, `utils`, and `api-client`, typechecking
admin builds those three first — it reads their emitted `.d.ts`, not their source.

`globalDependencies` lists `tsconfig.base.json` and `eslint.config.mjs`, so
editing either one busts the cache for every package. Without that, a stricter
compiler option would appear to change nothing.

## Build output

Each package compiles with plain `tsc` to `dist/` — no bundler. Consequences:

- `package.json` `exports` point at `./dist/*.js` and `./dist/*.d.ts`.
- CSS is _not_ compiled; `@peppermint/ui` exports its stylesheets straight from
  `src/styles/`, so those paths appear in the `files` array too.
- Relative imports inside a package must carry an explicit `.js` extension.
  See [Imports & barrels](../conventions/imports-and-barrels.md#why-js-extensions)
  for why this is enforced rather than conventional.

## Adding an app

`apps/*` is already in the workspace glob, so a new app needs no workspace edit.
It does need: `apps/<app>/docs/AI.md`, a `lib/api.ts` that calls
`configureApiClient` once, and the app-router structure in CLAUDE.md → "App
Structure". Nothing in `packages/` may import from it.
