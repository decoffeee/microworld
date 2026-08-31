# Git Workflow

## Branches

Never work on `main`. Branch first:

```
dev/<work-name>
```

One branch, one PR, one task or feature.

## Commit format

```
[<package-name or app-name>/<component-name or file-name>] <update-type>: <description>
```

The square brackets are literal. Update types: `add` · `fix` · `update` ·
`remove` · `docs`.

```
[@peppermint/ui/UserCard] add: new UserCard component
[@peppermint/api-client] fix: handle refresh failure without retry loop
[admin-app/dashboard] update: improve layout responsiveness
[docs/architecture] docs: record moduleResolution decision
```

The scope is where the change lands, not what it touches incidentally. A change
to `@peppermint/admin` that also updates its usage doc is one commit scoped to
admin — not two.

## Commit rhythm

Commit at the end of each **phase**, not each file and not once at the end. A
phase is a coherent unit: "the tooling works", "utils and api-client exist",
"docs are written". Each commit should leave the repo in a state that builds.

For multi-step work the phases are the ones listed in
`.todo/<task-name>-todo.md`, which is the source of truth for progress and is
deleted when the task ships.

## Before you commit

```bash
pnpm format && pnpm check-types && pnpm lint && pnpm build
```

Prettier has no config file — the repo runs Prettier 3 defaults (80 columns,
2-space indent, double quotes, trailing commas). Do not commit unformatted code;
a formatting-only diff on the next person's PR hides their actual change.

Full checklist: [Verification](../guides/verification.md).

## After each phase

Run an adversarial review over the phase's diff before moving on — single
reviewer by default, dual for package-API, cross-cutting, or security-sensitive
phases. Skip it for docs-only or mechanical changes. Protocol:
[`.claude/PARALLEL.md`](../../.claude/PARALLEL.md) §7.

## Pushing

Push the branch at the end of the work, not continuously. `/pre-pr` prepares the
branch for review.
