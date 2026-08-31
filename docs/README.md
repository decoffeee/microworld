# Peppermint Documentation

The central index. Every document in the repo is reachable from here.

## Where documentation lives

There are four documentation surfaces, and each answers a different question.
Put a document in the wrong one and nobody finds it.

| Surface                         | Answers                                     | Audience                 |
| ------------------------------- | ------------------------------------------- | ------------------------ |
| `docs/` (this folder)           | How the repo is organised and why           | Everyone                 |
| `usage-doc/<pkg>/<Name>.md`     | How do I _use_ this exported component?     | Consumers of a package   |
| `packages/<pkg>/docs/<Name>.md` | How does this component work _inside_?      | Maintainers of a package |
| `apps/<app>/docs/AI.md`         | Navigation map for agents working in an app | Agents, new contributors |

`docs/` never duplicates the other three. It links to them.

The rules that govern all of this — lifecycle, anti-patterns, module types — live
in [`.claude/CLAUDE.md`](../.claude/CLAUDE.md), which is the authority. Documents
here explain and expand; where they disagree, CLAUDE.md wins.

## Start here

- [Getting started](guides/getting-started.md) — clone to green build
- [Repository tour](architecture/monorepo.md) — what is in the tree and why
- [Package overview](architecture/packages.md) — the seven packages at a glance

## Architecture

- [Monorepo layout & build graph](architecture/monorepo.md)
- [Packages and dependency direction](architecture/packages.md)
- [Decision log](architecture/decisions.md) — choices made during setup, with reasoning

## Conventions

- [Naming](conventions/naming.md)
- [TypeScript](conventions/typescript.md)
- [Imports, barrels & module boundaries](conventions/imports-and-barrels.md)
- [Git workflow & commit format](conventions/git.md)

## Guides

- [Getting started](guides/getting-started.md)
- [Adding a package](guides/adding-a-package.md)
- [Adding a component to a package](guides/adding-a-component.md)
- [Verification](guides/verification.md)

## Package references

| Package                                  | Status            | Reference                                             |
| ---------------------------------------- | ----------------- | ----------------------------------------------------- |
| `@peppermint/ui`                         | Base              | [docs/packages/ui.md](packages/ui.md)                 |
| `@peppermint/api-client`                 | Base              | [docs/packages/api-client.md](packages/api-client.md) |
| `@peppermint/admin`                      | Partial — see doc | [docs/packages/admin.md](packages/admin.md)           |
| `@peppermint/utils`                      | Base              | [docs/packages/utils.md](packages/utils.md)           |
| `@peppermint/kanban` · `config` · `docs` | Reserved, empty   | [docs/packages/reserved.md](packages/reserved.md)     |

Consumer-facing API docs for individual exports live in
[`usage-doc/`](../usage-doc/README.md).

## Intake folders

Two folders receive material from outside the frontend. They are inputs to a
sync command, not hand-maintained prose:

- [`docs/backend/`](backend/README.md) — backend contracts. Feeds `/sync-api`.
- [`docs/design/`](design/README.md) — design guidelines. Feeds `/sync-design`.

## Apps

| App      | Path          | AI map                                  | Status                                            |
| -------- | ------------- | --------------------------------------- | ------------------------------------------------- |
| `gunaso` | `apps/gunaso` | [docs/AI.md](../apps/gunaso/docs/AI.md) | scaffold — provider tree boots, no domain modules |

Every app puts its folders at the app root (no `src/`), with `@/*` → `./*`. Read the app's
`docs/AI.md` before touching its code.

## Current state

One app, scaffolded. Several `@peppermint/admin` primitives named in CLAUDE.md —
the shells, columns, actions, and `FormWrapper` — are **not built**; see
[docs/packages/admin.md](packages/admin.md) for exactly what exists today.

No backend contracts and no design guidelines have been ingested, so
[`docs/backend/`](backend/README.md) and [`docs/design/`](design/README.md) are
both empty and `gunaso` runs on a placeholder theme.
