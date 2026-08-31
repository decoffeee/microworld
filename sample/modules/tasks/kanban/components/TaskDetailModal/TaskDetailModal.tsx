"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Avatar,
  Button,
  Divider,
  Group,
  Modal,
  Stack,
  Text,
} from "@peppermint/ui";
import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/csr/ArrowSquareOut";
import { CalendarBlankIcon } from "@phosphor-icons/react/dist/csr/CalendarBlank";
import { FolderIcon } from "@phosphor-icons/react/dist/csr/Folder";
import { SparkleIcon } from "@phosphor-icons/react/dist/csr/Sparkle";
import { UserIcon } from "@phosphor-icons/react/dist/csr/User";

import { AssignModal } from "@/components";
import {
  actorInitials,
  actorLabel,
  availableFormActions,
  availableFreeActions,
  avatarColorForId,
  formatDatePair,
  resolveTitle,
  TASK_STATUS_LABEL,
  type TaskWithWork,
} from "@/lib/work";

import { useTasksContext } from "../../../Tasks.context";
import { TASK_STATUS_COLOR } from "../../../taskPresentation";
import type { TaskCommandKind } from "../TaskCommandModal";
import {
  TaskDescriptionBlock,
  TaskModalBody,
  TaskModalFieldRow,
  TaskModalHeader,
  TaskStatusBadge,
  TaskSubtaskList,
  TASK_MODAL,
} from "../TaskModalShared";
import type { TaskDetailModalProps } from "./TaskDetailModal.types";

const FORM_ACTION_LABEL: Record<TaskCommandKind, string> = {
  block: "Block",
  unblock: "Unblock",
  return: "Return uncompleted",
};

function TaskDetailContent({
  task,
  subtasks,
  actionPending,
  onClose,
  onStart,
  onComplete,
  onCommand,
}: TaskDetailModalProps & { task: TaskWithWork }) {
  const router = useRouter();
  const { actorDir } = useTasksContext();

  // Assign is opened/closed entirely from within this task's own detail view —
  // unlike `command` (start/complete/block/unblock/return), it never needs to
  // coordinate with the Kanban board's drag handler, so plain local state is
  // enough (no need to lift it into `useKanbanBoard()`/`Tasks.tsx`).
  const [assignOpen, setAssignOpen] = useState(false);

  const freeActions = availableFreeActions(task.status);
  const formActions = availableFormActions(task.status);
  const dueLabel = formatDatePair(task.due_at, task.due_at_bs);
  const assigneeId = task.current_assignee;
  const canAssign = task.status !== "archived";

  function openCase() {
    onClose();
    router.push(`/cases/${task.case.id}`);
  }

  return (
    <Stack gap={0}>
      <TaskModalHeader
        parentLabel={task.case.reference_number}
        currentLabel={resolveTitle(task)}
        onClose={onClose}
      />

      <TaskModalBody>
        <Text fw={700} fz={24} lh={1.3}>
          {resolveTitle(task)}
        </Text>

        <Stack gap={TASK_MODAL.fieldGap}>
          <TaskModalFieldRow icon={<SparkleIcon size={14} />} label="Status">
            <TaskStatusBadge
              label={TASK_STATUS_LABEL[task.status]}
              color={TASK_STATUS_COLOR[task.status]}
            />
          </TaskModalFieldRow>

          <TaskModalFieldRow icon={<UserIcon size={14} />} label="Assignee">
            {assigneeId ? (
              <Group gap={8} wrap="nowrap">
                <Avatar
                  size={22}
                  color={avatarColorForId(assigneeId)}
                  radius="xl"
                >
                  <Text size="10px" fw={700}>
                    {actorInitials(assigneeId, actorDir)}
                  </Text>
                </Avatar>
                <Text size="xs">{actorLabel(assigneeId, actorDir)}</Text>
              </Group>
            ) : (
              <Text size="xs" c="dimmed">
                Unassigned
              </Text>
            )}
          </TaskModalFieldRow>

          {dueLabel && (
            <TaskModalFieldRow
              icon={<CalendarBlankIcon size={14} />}
              label="Due date"
            >
              <Text size="xs">{dueLabel}</Text>
            </TaskModalFieldRow>
          )}

          <TaskModalFieldRow icon={<FolderIcon size={14} />} label="Case">
            <Button
              variant="subtle"
              size="compact-xs"
              px={0}
              rightSection={<ArrowSquareOutIcon size={12} />}
              onClick={openCase}
            >
              {resolveTitle(task.case) || task.case.reference_number}
            </Button>
          </TaskModalFieldRow>
        </Stack>

        {task.description && (
          <TaskDescriptionBlock value={task.description} readOnly />
        )}

        <TaskSubtaskList subtasks={subtasks} />

        {(freeActions.length > 0 || formActions.length > 0 || canAssign) && (
          <>
            <Divider mt={TASK_MODAL.majorSectionGap} />
            <Group justify="flex-start" gap="sm">
              {freeActions.includes("start") && (
                <Button
                  size="xs"
                  loading={actionPending}
                  onClick={() => onStart(task)}
                >
                  Start task
                </Button>
              )}
              {freeActions.includes("complete") && (
                <Button
                  size="xs"
                  color="green"
                  loading={actionPending}
                  onClick={() => onComplete(task)}
                >
                  Complete
                </Button>
              )}
              {formActions.map((kind) => (
                <Button
                  key={kind}
                  size="xs"
                  variant="light"
                  color={kind === "return" ? "red" : "gray"}
                  onClick={() => onCommand(kind, task)}
                >
                  {FORM_ACTION_LABEL[kind]}
                </Button>
              ))}
              {canAssign && (
                <Button
                  size="xs"
                  variant="light"
                  color="gray"
                  onClick={() => setAssignOpen(true)}
                >
                  Assign
                </Button>
              )}
            </Group>
          </>
        )}
      </TaskModalBody>

      <AssignModal
        opened={assignOpen}
        onClose={() => setAssignOpen(false)}
        kind="task"
        id={task.id}
        entityLabel={resolveTitle(task)}
      />
    </Stack>
  );
}

export function TaskDetailModal(props: TaskDetailModalProps) {
  const { task, onClose } = props;
  return (
    <Modal
      opened={!!task}
      onClose={onClose}
      size={720}
      withCloseButton={false}
      radius="md"
    >
      {task && <TaskDetailContent key={task.id} {...props} task={task} />}
    </Modal>
  );
}
