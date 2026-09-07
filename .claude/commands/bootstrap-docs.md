You are bootstrapping the documentation structure for an app.

Arguments: $ARGUMENTS (app name, e.g. "mojito-app"). If empty, ask which app. Do not guess.

## Step 1 — Create only what the apps actually use

Under `apps/$ARGUMENTS/docs/` (skip anything that already exists):

```
docs/
├── AI.md                    # the app map — author per .claude/AI-AUTHORING.md
├── design/
│   ├── design-system.md     # tokens: written by /sync-design, never by hand
│   ├── motion-system.md
│   └── DESIGN.md            # app personality on top of .claude/DESIGN.md
├── api-contracts/           # one <domain>.md per backend domain, written by /sync-api
└── decisions/               # decisions that must not be re-decided (one .md each)
```

Placeholder content for the three design files: a title, one line saying
"Populated by `/sync-design <app>` — do not invent tokens", and the section headings
from `.claude/skills/mint-design-sync/SKILL.md` §3. Empty directories get a `.gitkeep`.

Do **not** create `components/`, `modules/`, `utils/`, or `patterns/` doc folders —
`docs/AI.md` and each module's `docs/AI.md` are the map (`.claude/AI-AUTHORING.md`).

## Step 2 — `AI.md`

If `docs/AI.md` is missing, write it from the app's real routes and modules using the
shape of `apps/mojito-app/docs/AI.md` (purpose, the one thing to know first, read-by-task
table, routes, layouts, modules, state, do-not-do). Never leave it as a stub.

## Step 3 — Report

List the files created, and remind the user that `design/` holds placeholders until
`/sync-design <app>` runs.
