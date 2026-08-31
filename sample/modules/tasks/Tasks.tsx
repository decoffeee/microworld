"use client";

import { useCallback, useMemo, useState } from "react";
import {
  AccessMenu,
  Box,
  Button,
  Group,
  ManageHeader,
  ModalPaper,
  ModuleHeader,
  Stack,
  Text,
} from "@peppermint/ui";
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/csr/WarningCircle";

import { actorLabel, useActorDirectory } from "@/lib/work";

import { KanbanBoard } from "./kanban/components/KanbanBoard";
import { TaskDetailModal } from "./kanban/components/TaskDetailModal";
import { CreateTaskModal } from "./kanban/components/CreateTaskModal";
import { TaskCommandModal } from "./kanban/components/TaskCommandModal";
import { TaskListView } from "./general-view/components/TaskListView";
import { TasksToolbar } from "./components/TasksToolbar";
import { useTasks, useKanbanBoard } from "./kanban/KanbanDashboard.hooks";
import { useTeamMembers } from "./general-view/GeneralViewDashboard.hooks";
import { useDerivedTasks } from "./Tasks.hooks";
import { useTasksStore } from "./Tasks.store";
import { TasksContext } from "./Tasks.context";
import type { TaskWithWork } from "./Tasks.types";

const BREADCRUMB = [{ label: "Tasks", href: "/tasks" }];
const TASKS_SUBHEADING =
  "View and filter tasks across boards, team members, and status.";

export function ModuleTasks() {
  const view = useTasksStore((s) => s.view);
  const boardFilter = useTasksStore((s) => s.boardFilter);
  const search = useTasksStore((s) => s.search);
  const selectedMemberId = useTasksStore((s) => s.selectedMemberId);
  const filters = useTasksStore((s) => s.filters);
  const resetAll = useTasksStore((s) => s.resetAll);

  // Card detail + create form state stays local to the module.
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const { tasks, cases, isLoading, isError, partialErrorCaseCount, refetch } =
    useTasks(boardFilter);

  const actorDir = useActorDirectory(tasks.map((t) => t.current_assignee));
  const actorName = useCallback(
    (id: string | null | undefined) => actorLabel(id, actorDir),
    [actorDir],
  );

  const derived = useDerivedTasks(tasks, actorName);
  const { members, taskCountByMember } = useTeamMembers(tasks, actorDir);
  const {
    onColumnDrop,
    openCommand,
    command,
    closeCommand,
    start,
    complete,
    actionPending,
  } = useKanbanBoard();

  const selectedTask = useMemo<TaskWithWork | null>(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId],
  );
  const selectedSubtasks = selectedTaskId
    ? (derived.childrenByParent[selectedTaskId] ?? [])
    : [];

  const handleCardClick = useCallback(
    (task: TaskWithWork) => setSelectedTaskId(task.id),
    [],
  );
  const handleCloseModal = useCallback(() => setSelectedTaskId(null), []);

  const hasActiveFilters =
    search.length > 0 ||
    selectedMemberId !== null ||
    filters.assignees.length > 0 ||
    filters.priorities.length > 0 ||
    filters.due !== null;

  return (
    <TasksContext.Provider value={{ actorDir }}>
      <ModuleHeader
        breadcrumbItems={BREADCRUMB}
        right={
          <Group gap="xs" mr="sm">
            <AccessMenu data={{ accounts: [], roles: [] }} />
            <Button
              size="xs"
              leftSection={<PlusIcon size={16} aria-label="Add task" />}
              onClick={() => setCreateOpen(true)}
            >
              New Task
            </Button>
          </Group>
        }
      />

      <ModalPaper withBorder>
        <Stack gap={0} h="100%" style={{ overflow: "hidden" }}>
          <Box px="md">
            <ManageHeader
              title="Tasks"
              count={isLoading ? undefined : derived.total}
              description={TASKS_SUBHEADING}
            />
          </Box>

          <TasksToolbar
            members={members}
            taskCountByMember={taskCountByMember}
          />

          {!isError && partialErrorCaseCount > 0 ? (
            <Group gap={6} px="md" py={6} bg="yellow.0">
              <WarningCircleIcon
                size={14}
                weight="fill"
                color="var(--mantine-color-yellow-7)"
                aria-label="Some tasks couldn't load"
              />
              <Text size="xs" c="yellow.9">
                Couldn&rsquo;t load tasks for {partialErrorCaseCount}{" "}
                {partialErrorCaseCount === 1 ? "case" : "cases"}.{" "}
                <Text
                  component="button"
                  onClick={() => refetch()}
                  size="xs"
                  fw={600}
                  c="yellow.9"
                  style={{
                    textDecoration: "underline",
                    background: "none",
                    border: 0,
                    cursor: "pointer",
                  }}
                >
                  Retry
                </Text>
              </Text>
            </Group>
          ) : null}

          {isError ? (
            <Stack align="center" justify="center" flex={1} gap="xs" p="md">
              <Text size="sm" fw={600}>
                Couldn&rsquo;t load tasks
              </Text>
              <Text size="xs" c="dimmed">
                Something went wrong fetching this board.
              </Text>
              <Button
                size="xs"
                variant="light"
                mt={4}
                onClick={() => refetch()}
              >
                Retry
              </Button>
            </Stack>
          ) : view === "board" ? (
            <Box
              p="md"
              style={{
                flex: 1,
                minHeight: 0,
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
              }}
            >
              {isLoading ? (
                <Text c="dimmed" size="sm">
                  Loading tasks…
                </Text>
              ) : (
                <KanbanBoard
                  board={derived.board}
                  childrenByParent={derived.childrenByParent}
                  onColumnDrop={onColumnDrop}
                  onCardClick={handleCardClick}
                  onAddTask={() => setCreateOpen(true)}
                />
              )}
            </Box>
          ) : (
            <TaskListView
              groups={derived.list}
              childrenByParent={derived.childrenByParent}
              isLoading={isLoading}
              total={derived.total}
              hasActiveFilters={hasActiveFilters}
              onReset={resetAll}
              onOpenTask={handleCardClick}
            />
          )}
        </Stack>
      </ModalPaper>

      <TaskDetailModal
        task={selectedTask}
        subtasks={selectedSubtasks}
        actionPending={actionPending}
        onClose={handleCloseModal}
        onStart={start}
        onComplete={complete}
        onCommand={openCommand}
      />
      <CreateTaskModal
        opened={createOpen}
        cases={cases}
        onClose={() => setCreateOpen(false)}
      />
      <TaskCommandModal
        command={command?.kind ?? null}
        task={command?.task ?? null}
        onClose={closeCommand}
      />
    </TasksContext.Provider>
  );
}
