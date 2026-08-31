# Reserved Packages

Three packages exist in the workspace with a `package.json` and a `src/index.ts`
that exports nothing:

| Package              | Reserved for                 |
| -------------------- | ---------------------------- |
| `@peppermint/kanban` | kanban board UI components   |
| `@peppermint/config` | shared runtime config values |
| `@peppermint/docs`   | (unspecified)                |

They are **intentional placeholders**. Per CLAUDE.md: do not import from them, do
not populate them, and do not delete them — except under explicit package-scoped
work.

## Why keep empty packages

Two reasons. The name is claimed, so nobody creates `@peppermint/kanban-ui`
alongside a future `@peppermint/kanban`. And the dependency direction is already
declared — `kanban → ui, utils` is in the table before any code exists, so the
first commit into it has a boundary to respect rather than to invent.

## They still build

Each has the same `tsconfig.json` and `eslint.config.mjs` as every other package
and participates in `pnpm build`, `check-types`, and `lint`. `src/index.ts` is
`export {}` with a comment explaining the reservation — an empty file would be
ambiguous with an unfinished one.

## Two things that are not what they look like

**`@peppermint/config` does not hold build config.** `tsconfig.base.json` and
`eslint.config.mjs` are at the repo root. Reasons in
[decision 1](../architecture/decisions.md#1-shared-build-config-lives-at-the-repo-root-not-in-peppermintconfig).

**`@peppermint/docs` does not hold documentation.** Written docs live in
[`docs/`](../README.md), [`usage-doc/`](../../usage-doc/README.md), and
`packages/<pkg>/docs/`.

## Populating one

Only under work explicitly scoped to that package. Then:

1. Confirm the intent — for `config` and `docs` especially, the reserved purpose
   is thin enough that "what is this for" is a real question worth asking first.
2. Follow [adding a package](../guides/adding-a-package.md) from step 4 onward;
   the manifest and configs already exist.
3. Update the dependency direction table in CLAUDE.md and in
   [architecture/packages.md](../architecture/packages.md) — the current entries
   describe an _intended_ surface, not a real one.
4. Move the package out of this document and give it its own page.
