# Peppermint

A Turborepo monorepo: shared UI and framework packages under `packages/`,
Next.js apps under `apps/`.

```bash
pnpm install
pnpm build
```

Requires Node ≥ 20.19 and pnpm 10.10 (`corepack enable`). npm is not used.

## Documentation

**→ [`docs/README.md`](docs/README.md)** is the index. Everything is reachable
from there.

Quick links: [getting started](docs/guides/getting-started.md) ·
[repository tour](docs/architecture/monorepo.md) ·
[packages](docs/architecture/packages.md) ·
[decision log](docs/architecture/decisions.md)

The rules are in [`.claude/CLAUDE.md`](.claude/CLAUDE.md) — normative, and short.
Read it before writing code.

## Packages

| Package                  | Role                                         | State   |
| ------------------------ | -------------------------------------------- | ------- |
| `@peppermint/ui`         | the single door to Mantine                   | base    |
| `@peppermint/api-client` | HTTP client factory                          | base    |
| `@peppermint/admin`      | admin shells, wrappers, framework primitives | partial |
| `@peppermint/utils`      | framework-agnostic helpers                   | base    |
| `@peppermint/kanban`     | reserved — intentionally empty               | —       |
| `@peppermint/config`     | reserved — intentionally empty               | —       |
| `@peppermint/docs`       | reserved — intentionally empty               | —       |

## Apps

| App      | Route base | Status                                            |
| -------- | ---------- | ------------------------------------------------- |
| `gunaso` | `/`        | scaffold — provider tree boots, no domain modules |

```bash
pnpm --filter gunaso dev
```

Read [`apps/gunaso/docs/AI.md`](apps/gunaso/docs/AI.md) before touching it.

## Commands

| Command            | Does                                   |
| ------------------ | -------------------------------------- |
| `pnpm build`       | compile all packages                   |
| `pnpm check-types` | typecheck the workspace                |
| `pnpm lint`        | lint the workspace                     |
| `pnpm format`      | Prettier, write mode                   |
| `pnpm clean`       | remove build output and `node_modules` |

Scope to one package with `pnpm --filter @peppermint/<pkg> <command>`.

Before committing: `pnpm format && pnpm check-types && pnpm lint && pnpm build`.
Full checklist in [verification](docs/guides/verification.md).

## Contributing

Never commit to `main` — branch as `dev/<work-name>`. Commit format and workflow:
[git conventions](docs/conventions/git.md).
