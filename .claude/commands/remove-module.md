You are removing a module (or sub-module) from a Peppermint app. Tier 2 — this touches
barrels, routes, and maps. Follow `.claude/LIFECYCLE.md → Deleting an app module`.

Arguments: $ARGUMENTS — the module path (e.g. `apps/mojito-app/modules/core/stories`).
If empty, ask. Never guess a module from a name alone.

## Step 1 — Consumers

```bash
grep -rn "<module-folder-name>\|Module<Name>" apps packages --include='*.ts' --include='*.tsx' | grep -v "^<module path>/"
```

Also grep every type and constant the module's `index.ts` exports. If anything outside
the module imports them, **stop and report** the consumers — the user decides whether to
move the shared vocabulary to `_shared/` first. Do not delete a module with consumers.

## Step 2 — Unwire (orchestrator-owned files)

1. `app/`: delete every page/layout re-exporting the module (list them from
   `apps/<app>/docs/AI.md → Routes`).
2. Group barrel `modules/<group>/index.ts`: remove the `export * from "./<name>"` line.
3. Navigation: remove its rows from `layouts/*/**.navigation.ts` (or equivalent).
4. `apps/<app>/docs/AI.md`: remove the module's rows (Modules, Routes, Read-by-task);
   parent-domain `docs/AI.md` likewise.
5. `apps/<app>/docs/api-contracts/<domain>.md`: leave it — the contract outlives the UI;
   note "no consumer" at the top.

## Step 3 — Delete

`git rm -r <module path>` (includes its `docs/AI.md`). Delete any
`docs/requirements/<feature>.md` that described only this module.

## Step 4 — Verify and commit

`pnpm format && pnpm check-types && pnpm lint`. Fix every failure (a leftover import is
the usual one). Commit: `[<app>/<module>] remove: <what and why>` — stage explicit paths,
never `git add -A`.

## Step 5 — Report

What was removed, every wiring file touched, consumers found (if any, and what was
decided), verification results.
