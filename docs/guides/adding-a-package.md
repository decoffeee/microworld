# Adding a Package

Before starting: is a new package actually right? A package is justified when the
code is shared by two or more consumers **and** has a boundary worth enforcing.
Code used by one app belongs in that app. Code that is "shared helpers" with no
boundary belongs in `@peppermint/utils`.

Do **not** populate `@peppermint/kanban`, `config`, or `docs` to avoid creating a
package — those are reserved and stay empty. See
[reserved packages](../packages/reserved.md).

## Steps

**1. Create the directory.**

```bash
mkdir -p packages/<pkg-name>/src packages/<pkg-name>/docs
```

**2. `package.json`.** Copy an existing package and change the name. The shape
that matters:

```jsonc
{
  "name": "@peppermint/<pkg-name>",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "sideEffects": false,
  "exports": {
    ".": { "types": "./dist/index.d.ts", "default": "./dist/index.js" },
  },
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "files": ["dist"],
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "check-types": "tsc -p tsconfig.json --noEmit",
    "lint": "eslint src",
    "clean": "rm -rf dist .turbo *.tsbuildinfo",
  },
  "devDependencies": { "typescript": "6.0.3" },
}
```

If the package renders React, add `react` / `react-dom` — and
`@tanstack/react-query` / `zustand` if it uses them — to **both**
`peerDependencies` and `devDependencies`, never to `dependencies`. The reasoning
is in [packages.md](../architecture/packages.md#peer-dependencies).

**3. `tsconfig.json` and `eslint.config.mjs`** — two lines each, extending the
root configs. Copy them from `packages/utils/`.

**4. `src/index.ts`** — the public API barrel. Nothing is public unless it is
exported here.

**5. Workspace registration.** None needed — `pnpm-workspace.yaml` already globs
`packages/*`. Run `pnpm install` so the workspace link is created.

**6. Update the dependency direction table** in
[`.claude/CLAUDE.md`](../../.claude/CLAUDE.md) and in
[architecture/packages.md](../architecture/packages.md). A package that is not in
the table has undefined boundaries, which is how the graph rots.

**7. Verify the edges.** If the new package imports other internal packages,
check the direction rule holds. In particular nothing may import from `apps/`,
and nothing may be added as a dependency of `@peppermint/ui`.

**8. Documentation.** Add `docs/packages/<pkg-name>.md` and link it from
[docs/README.md](../README.md). Components inside it follow
[adding a component](adding-a-component.md).

## Check it worked

```bash
pnpm install
pnpm build
pnpm --filter @peppermint/<pkg-name> check-types
```

Then confirm a consumer can actually import it — the barrel smoke test in
[verification](verification.md#smoke-test) catches export problems that `tsc`
does not.
