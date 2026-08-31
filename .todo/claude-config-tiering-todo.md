# Task Sizing Gate — making `.claude` proportional to task size

## Phase 1 — Task Sizing Gate

- [x] Insert the Task Sizing Gate at the top of `.claude/CLAUDE.md`
- [x] Retier the Forms rule (`/form-builder` no longer absolute)
- [x] Retier Development Workflow checklist items 2, 4, 5, 6
- [x] Retier the "Key rules (always apply)" pointer block

## Phase 2 — Split build-time content out of CLAUDE.md

- [x] Create `.claude/LIFECYCLE.md`
- [x] Move Lifecycle Rules → LIFECYCLE.md, leave pointer
- [x] Move Module Types → LIFECYCLE.md, leave pointer
- [x] Move App Structure tree → LIFECYCLE.md, keep the prose rules
- [x] Move extract-thresholds table → LIFECYCLE.md, leave pointer
- [x] Move AI Map Authoring + Governance Failure Logging → LIFECYCLE.md
- [x] Condense Anti-Patterns to hard rules + pointer to `rules.md`
- [x] Condense Framework Primitives to a names-only index
- [x] Move TS/ESLint holdback rationale to its existing decisions doc reference
- [x] Update `.claude/rules.md` cross-references to LIFECYCLE.md
- [x] Measure the new CLAUDE.md size

## Phase 3 — Narrow skill triggers

- [ ] Narrow `design-decisions` description + add negative triggers
- [ ] Narrow `form-builder` description + add negative triggers

## Phase 4 — Hook reconciliation

- [ ] Make `stop-reminder.sh` size-aware (<15 changed lines → `/verify` only)
- [ ] Remove `/visual-review` from the hook's gate list
- [ ] Log the `rule_contradictory` row in `.claude/FAILURE-LOG.md`

## Phase 5 — Cleanup + verification

- [ ] Archive shipped rows from `FAILURE-LOG.md` into `FAILURE-LOG-ARCHIVE.md`
- [ ] Run hook verification steps 1–3
- [ ] Run content-integrity checks 4–5
- [ ] Commit each phase
