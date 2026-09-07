Run `bash .claude/scripts/config-check.sh` and fix every finding it reports — a path
that does not exist, an identifier the docs mandate that no package exports, an app
name that is not under `apps/`, a slash command with no file, a hook that is missing.

Fix the **doc** unless the finding proves the doc was right and the code drifted (then
say so and stop — that is a code change with its own tier). Re-run until it prints OK.
If a fix reconciles two contradictory rules, add the row to `.claude/FAILURE-LOG.md`.
