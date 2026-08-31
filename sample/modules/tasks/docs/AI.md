# Tasks Module — AI Navigation Map

## Purpose

The `/tasks` workspace: a **List** and a **Board** (kanban) view over the
actor's real cross-case task set, aggregated client-side from the `work`
backend (no "my tasks" endpoint exists — see `@/lib/work/myTasks.ts`). Shared
toolbar (board filter, view switch, team-member filter, sort, group-by,
filter-by, columns, search). Create + lifecycle commands (start / complete /
block / unblock / return-uncompleted) are real backend mutations; there is no
task edit or delete in this module.

## Module type

`ContainedModule` — single route, no nested routes. `app/(app)/tasks/page.tsx`
re-exports `ModuleTasks`.

## Data & state (module root)

- `@/lib/work` (shared package, not module-local) — `useMyTasks()` (cross-case
  aggregation), `TaskWithWork` (`WorkTask` + resolved `.case` ref),
  `taskBoardColumn`/`TASK_BOARD_COLUMNS`/`freeDragCommandFor`/`isTaskBlocked`
  (`lib/work/taskBoard.ts`), lifecycle mutation hooks, `useActorDirectory`,
  error mapping. This module never hand-rolls a fetch — see
  `apps/mintflow/docs/api-contracts/work.md`.
- `kanban/KanbanDashboard.hooks.ts` — `useTasks(filter)` wraps `useMyTasks()` +
  the `all`/`mine` narrowing (`current_assignee === signed-in actor`);
  `useBoardCommands()` — the two free-drag mutations (start/complete), each
  reading the dropped task's own `.work` FK (tasks on the board span many
  cases, so no fixed `workId` can be bound at hook creation); `useKanbanBoard()`
  — owns the drag interaction rules (see below) and the single
  `TaskCommandModal` instance's open/close state.
- `general-view/GeneralViewDashboard.hooks.ts` — `useTeamMembers(tasks, actorDir)`:
  the roster is exactly the set of people currently assigned a top-level task
  (no team-directory endpoint exists), resolved via the actor directory.
- `Tasks.store.ts` — Zustand **view-prefs** store: `view`, `boardFilter`
  (`"all" | "mine"` only — no team/department, see Gaps), `search`,
  `selectedMemberId` (an actor id), `sortBy` (`"due"` default — no `"manual"`,
  see Gaps), `sortDir`, `groupBy` (`"status" | "priority" | "assignee" | "case"`),
  `filters` (`assignees` = actor ids), `visibleColumns` + setters, `clearFilters`
  / `resetAll`.
- `Tasks.hooks.ts` — `useDerivedTasks(tasks, actorName)`: the single filter →
  sort → group pipeline over `TaskWithWork[]`. Only top-level tasks
  (`parent_task === null`) are shown as rows/cards; every task's real children
  are grouped into `childrenByParent` for the completed/total count and the
  expandable sub-task list. Returns `board` (keyed by the 5
  `TaskBoardColumn`s), `list` (grouped by `groupBy`), `total`, `childrenByParent`.
- `Tasks.context.ts` — `TasksContext`/`useTasksContext()`: threads the actor
  directory (`Directory<DirectoryUser>`) to cards/rows without prop-drilling
  (board cards, list rows, and the detail modal all resolve `current_assignee`).
- `Tasks.types.ts` — the view vocabulary, re-exporting the real domain types
  (`TaskWithWork`, `WorkPriority`, `TaskStatus`, `TaskBoardColumn`) alongside
  `SortBy`/`GroupBy`/`TaskFilters`/`VisibleColumns`/`TaskGroup`/`DerivedTasks`/
  `TaskBoardFilter`.
- `taskPresentation.ts` — `PRIORITY_COLOR`/`PRIORITY_RANK`/`TASK_STATUS_COLOR`
  badge/sort maps keyed to the real enums.

## Board columns (5) and drag rules

`lib/work/taskBoard.ts` is the frozen mapping (shared with the Dashboard's
`TaskFlowBoard`): **To do** / **In progress** / **In review** / **Done** /
**Needs decision**. `blocked` is a flag on whichever card (always renders in
"In progress"), never its own column; `cancelled`/`archived` are excluded from
the board entirely (reachable only via the List view's status filter).

Drag interaction (`useKanbanBoard`'s `onColumnDrop`):

| Drag                                               | Result                                                                                                    |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| To do → In progress                                | `startTask` fires immediately                                                                             |
| In progress → Done                                 | `completeTask` fires immediately (review-required → "Submitted for review" notice, not "completed")       |
| In progress → Needs decision                       | Opens `TaskCommandModal` (`return`, reason+report+evidence); cancel snaps the card back (no mutation ran) |
| Anything else (into In review, Done → anywhere, …) | Illegal — silently rejected, card snaps back                                                              |

**Column membership alone never authorizes a command** — `in_progress` renders
`accepted`/`in_progress`/`blocked` together, so every branch above additionally
checks the dropped task's real status via `lib/work/taskBoard.ts`'s
`availableFreeActions`/`availableFormActions` before firing (e.g. a `blocked`
task dragged to Done or Needs decision is rejected, not fired blind — this was
a real bug caught in review before the module shipped).

Blocking/unblocking are **not** column-drag actions — they're a per-task
`TaskCommandModal` action opened from `TaskDetailModal`'s command buttons.

## Components

- `Tasks.tsx` (`ModuleTasks`) — orchestrator: header (+ New Task), resolves
  the actor directory + derives the pipeline, `<TasksToolbar>`, the board/list
  body, and the three modals (detail / create / command). Owns loading /
  **error+retry** / empty states.
- `components/TasksToolbar/` — all toolbar controls, wired to the store; board
  filter is `All Tasks` / `My Board` only.
- `general-view/components/TaskListView/` — column-aware list (header + groups
  - states); reads `visibleColumns`, threads `childrenByParent` down.
- `general-view/components/TaskGroupSection/` — one collapsible group; the 5
  board-column keys get a themed header (same palette as `KanbanColumn`), any
  other group key (priority/assignee/case) gets a neutral fallback.
- `general-view/components/TaskListRow/` — a read-only task row: caret +
  real subtask count, priority badge, case reference (click → `/cases/[id]`),
  due date, assignee avatar. Opens `TaskDetailModal` on click — there is no
  inline field editing (see Gaps).
- `general-view/components/TeamMembersPanel/` — the member-filter popover
  (real roster, no online-presence concept).
- `kanban/components/KanbanBoard|KanbanColumn|KanbanCard/` — the `@dnd-kit`
  board over the 5 real columns; `KanbanCard` shows the blocked flag, due
  date, priority, assignee avatar, case reference, and real subtask count.
- `kanban/components/CreateTaskModal/` — `FormWrapper`+Zod create form. First
  field is a required case picker (`Select` over the actor's active cases,
  from `useTasks()`'s `cases`); submits via `createTask(caseId, payload)`.
- `kanban/components/TaskDetailModal/` — read-only detail + case link +
  lifecycle action buttons (free: start/complete; form: block/unblock/return,
  routed through `TaskCommandModal`). No edit/delete.
- `kanban/components/TaskCommandModal/` — the single reason-collecting modal
  for block (`blocker_type`+`description`), unblock (`resolution_note`), and
  return-uncompleted (`reason`+`report`+optional `evidence`); scoped to the
  task's own `.work` FK.
- `kanban/components/TaskModalShared/` — shared modal chrome/sections reused by
  both modals (header, field row, status badge, description block, sub-task
  table).

## Common edit targets

| Task                                | Files                                                                                      |
| ----------------------------------- | ------------------------------------------------------------------------------------------ |
| Add/adjust a toolbar control        | `components/TasksToolbar/` + `Tasks.store.ts` (+ `Tasks.types.ts`)                         |
| Change filter / sort / group logic  | `Tasks.hooks.ts`                                                                           |
| Change a board drag rule            | `@/lib/work/taskBoard.ts` (mapping) + `kanban/KanbanDashboard.hooks.ts` (`useKanbanBoard`) |
| Change a lifecycle mutation         | `@/lib/work/mutations.ts` / `commands.ts` (shared — not module-local)                      |
| Change list columns / row cells     | `general-view/taskGrid.ts` + `general-view/components/TaskListRow/`                        |
| Change the create form              | `kanban/components/CreateTaskModal/`                                                       |
| Change the reason-collecting modals | `kanban/components/TaskCommandModal/`                                                      |

## State ownership

- Server/async (tasks + cases + mutations) → React Query, via `@/lib/work` and
  `useTasks(filter)` (no module-local fetch layer — everything reads/writes
  through the shared `work` package).
- View preferences (filters/sort/group/columns/search) → `useTasksStore` (Zustand).
- Board-drag + command-modal state → `useKanbanBoard()`.
- Selected task / create-open state → local `useState` in `Tasks.tsx` (holds
  ids, not object references, so the detail modal always reflects the latest
  refetched task).
- Actor name/initials resolution → `Tasks.context.ts` (`useActorDirectory`
  from `@/lib/work`, computed once in `Tasks.tsx`).

## Gaps / narrowed from the original mock (see `apps/mintflow/docs/GAPS.md`)

- **Board filter narrowed to `all`/`mine`** — the mock's `team`/`department`
  tabs are dropped; mintflow has no org/unit picker infrastructure to resolve
  either scope from real data.
- **No manual drag-reorder** — real task `sequence` is scoped to
  `(work, parent_task)`; the aggregated board mixes tasks from many cases, so
  cross-case manual ordering isn't meaningful. `SortBy` has no `"manual"`
  option; `"due"` is the default.
- **List rows are read-only** — no per-field inline-edit mutation (priority/
  due date) exists yet for a single task in isolation; all changes go through
  `TaskDetailModal`'s lifecycle actions or the create form.
- **No tags, free-form subtasks checklist, or attachments UI** — real
  `WorkTask` has none of these; "sub-tasks" are real child `WorkTask` rows
  (`parent_task` set to the parent's id), shown as a completed/total count.
  Attachments are backend-gated (`503`) per the contract — not built.
- Due-window filters (`overdue`/`week`/`month`) compare `due_at`'s LOCAL date
  (via `@/lib/work`'s `localDateOfIso`) against the real clock — never a raw
  `.slice(0, 10)` of the ISO string, which is the timestamp's UTC date and can
  land on the wrong side of a window near the actor's offset.
