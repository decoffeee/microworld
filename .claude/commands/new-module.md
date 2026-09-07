You are building one or more new Peppermint modules. This is the **single entry point**
for Tier 2 module work — it runs the whole pipeline and stops to ask you exactly twice
before code is written.

Arguments: $ARGUMENTS — a raw description, a path to a rough requirements doc, or a path
to an already-tuned `docs/requirements/<feature>.md` (then skip to Step 4).

Never work on `main`. Never dispatch a single builder. Never launch a review unprompted.

## Step 1 — Size and set up

State `Tier 2 — build`. Create `dev/<feature>` from the current branch and
`.todo/<feature>-todo.md` with the phases below as checkboxes. Read
`apps/<app>/docs/AI.md`; if `apps/<app>/docs/api-contracts/<domain>.md` exists read it;
if `docs/backend/<domain>/` exists without a digest, run `/sync-api <app> <domain>` first.

## Step 2 — Round 1: vision, types, surface (ONE question set)

Run, **without asking anything yet**:

1. `design-decisions` Phase 1 (frame: job, audience, entity inventory, tone, hierarchy,
   constraints). Tone comes from `apps/<app>/docs/design/`; run `/ui-ux-pro-max` only
   when those docs do not answer it **and** the user asked for a direction.
2. `design-decisions` Phase 2.1 (page inventory, independent-vs-nested, modal-vs-page
   score) — this fixes each module's shape.
3. `mint-requirements-tuner` Phase 1–2 (parse the ask; **record** the module-type tag
   each shape from step 2 implies — the tuner does not re-decide it).

Then ask **one** `AskUserQuestion` set (2–4 questions, each a fork with a
`(Recommended)` first option and a `preview` where spatial), covering: the module-type
table, surface/route shape, form depth and placement, density/fidelity, the one primary
action. Never ask what the repo already answers. Wait for the answers; if one redirects
the frame, revise and re-ask only the affected question.

## Step 3 — Round 2: the gap interview, then the document

Run `design-decisions` Phase 2.2–2.5 and Phase 3 with the confirmed direction, then the
tuner's Phase 3 gap analysis (Checklist A–M, section L from a real scan of the app).
Ask **one** batched interview for every flagged gap (tuner Phase 4 rules: zero
assumptions, one module at a time if many). When every gap is resolved, write
`docs/requirements/<feature>.md` in the tuner's Output Format — with the design
decisions folded into the Form / Columns / UI States sections — and run `/verify` Step
2c on it. Commit: `[<app>/<feature>] docs: tuned requirements`.

## Step 4 — Build

- Exactly one module → build **inline** per `mint-module-builder` (router → one
  reference file → `usage-doc/admin/<Shell>.md`).
- 2+ independent `[CONTAINED]` / `[MULTI_PAGE]` rows → pre-create any `_shared/` asset,
  then dispatch one `module-builder` per row **in a single message** using the
  `.claude/PARALLEL.md` §4 template. `[NOT_CONTAINED]` / `[CUSTOM]` and dependent rows
  build inline afterwards.
- Wiring pass (you, not the builders): group barrels, `app/` re-exports, parent and
  app `docs/AI.md` rows.

## Step 5 — Verify, commit, ask about review

`pnpm format` (agents idle), then `/verify` (inline for a normal-sized change). Fix
failures yourself. Check the `.todo` boxes, commit in the repo format, then put the
`.claude/PARALLEL.md` §7 question: review this phase at all, and dual or Claude-only?
Apply any fixes, commit.

## Step 6 — Report

What was built (modules, types, files), the requirements doc path, docs updated,
verification results, assumptions, follow-ups, and whether `/visual-review` ran (it
runs only when the user asks by name — say so if it did not).
