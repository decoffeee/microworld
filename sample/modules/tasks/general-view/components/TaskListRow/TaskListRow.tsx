"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Avatar,
  Badge,
  Box,
  Collapse,
  Text,
  UnstyledButton,
} from "@peppermint/ui";
import { CaretRightIcon } from "@phosphor-icons/react/dist/csr/CaretRight";
import { CaretDownIcon } from "@phosphor-icons/react/dist/csr/CaretDown";
import { FolderIcon } from "@phosphor-icons/react/dist/csr/Folder";
import { TreeStructureIcon } from "@phosphor-icons/react/dist/csr/TreeStructure";

import {
  actorInitials,
  avatarColorForId,
  formatGregorian,
  resolveTitle,
  TASK_STATUS_LABEL,
  WORK_PRIORITY_LABEL,
  type TaskWithWork,
} from "@/lib/work";

import { useTasksContext } from "../../../Tasks.context";
import { PRIORITY_COLOR, TASK_STATUS_COLOR } from "../../../taskPresentation";
import { useTasksStore } from "../../../Tasks.store";
import { taskGridStyle } from "../../taskGrid";
import type { TaskListRowProps } from "./TaskListRow.types";
import tableClasses from "../../TaskTable.module.css";

export function TaskListRow({ task, subtasks, onOpenTask }: TaskListRowProps) {
  const [expanded, setExpanded] = useState(false);
  const router = useRouter();
  const { actorDir } = useTasksContext();
  const columns = useTasksStore((s) => s.visibleColumns);
  const gridStyle = taskGridStyle(columns);

  const hasSubtasks = subtasks.length > 0;
  const doneSubtasks = subtasks.filter((s) => s.status === "completed").length;
  const assigneeId = task.current_assignee;
  const dueLabel = formatGregorian(task.due_at);

  function openCase(e: React.MouseEvent) {
    e.stopPropagation();
    router.push(`/cases/${task.case.id}`);
  }

  return (
    <>
      <div
        className={`${tableClasses.grid} ${tableClasses.row}`}
        style={gridStyle}
        onClick={() => onOpenTask(task)}
      >
        {/* Col 1: caret (toggles real sub-tasks) + sequence */}
        <div className={tableClasses.leftCell}>
          {hasSubtasks ? (
            <UnstyledButton
              className={tableClasses.expandIcon}
              style={{ cursor: "pointer" }}
              aria-label={expanded ? "Collapse subtasks" : "Expand subtasks"}
              aria-expanded={expanded}
              onClick={(e) => {
                e.stopPropagation();
                setExpanded((v) => !v);
              }}
            >
              {expanded ? (
                <CaretDownIcon size={11} />
              ) : (
                <CaretRightIcon size={11} />
              )}
            </UnstyledButton>
          ) : (
            <span className={tableClasses.expandIcon} />
          )}
          <span className={tableClasses.idText}>#{task.sequence}</span>
        </div>

        {/* Col 2: name (opens detail) + real subtask count chip */}
        <div className={tableClasses.nameCell}>
          <UnstyledButton
            className={tableClasses.nameText}
            onClick={(e) => {
              e.stopPropagation();
              onOpenTask(task);
            }}
          >
            {resolveTitle(task)}
          </UnstyledButton>
          {hasSubtasks && (
            <span className={tableClasses.subtaskChip}>
              <TreeStructureIcon size={9} weight="fill" />
              {doneSubtasks}/{subtasks.length}
            </span>
          )}
        </div>

        {/* Col 3: priority */}
        {columns.priority && (
          <div>
            <Badge
              variant="light"
              color={PRIORITY_COLOR[task.priority]}
              size="xs"
              radius="sm"
            >
              {WORK_PRIORITY_LABEL[task.priority]}
            </Badge>
          </div>
        )}

        {/* Col 4: case (replaces the mock's free-form list) */}
        <div
          className={`${tableClasses.listCell} ${tableClasses.inlineCell}`}
          onClick={openCase}
        >
          <FolderIcon
            size={11}
            weight="fill"
            color="var(--mantine-color-gray-5)"
          />
          <span className={tableClasses.listText}>
            {task.case.reference_number}
          </span>
        </div>

        {/* Col 5: due date */}
        {columns.due && (
          <div>
            {dueLabel ? (
              <span className={tableClasses.dueText}>{dueLabel}</span>
            ) : (
              <span className={tableClasses.duePlaceholder}>No due date</span>
            )}
          </div>
        )}

        {/* Col 6: assignee */}
        {columns.assignee && (
          <div className={tableClasses.assigneeCell}>
            {assigneeId ? (
              <Avatar
                size="xs"
                color={avatarColorForId(assigneeId)}
                radius="xl"
              >
                {actorInitials(assigneeId, actorDir)}
              </Avatar>
            ) : (
              <Text size="xs" c="dimmed">
                Unassigned
              </Text>
            )}
          </div>
        )}
      </div>

      {hasSubtasks && (
        <Collapse expanded={expanded}>
          <Box className={tableClasses.subtaskBlock}>
            {subtasks.map((sub, i) => (
              <SubtaskRow key={sub.id} subtask={sub} index={i} />
            ))}
          </Box>
        </Collapse>
      )}
    </>
  );
}

function SubtaskRow({
  subtask,
  index,
}: {
  subtask: TaskWithWork;
  index: number;
}) {
  const columns = useTasksStore((s) => s.visibleColumns);
  const gridStyle = taskGridStyle(columns);
  const dueLabel = formatGregorian(subtask.due_at);

  return (
    <div
      className={`${tableClasses.grid} ${tableClasses.row} ${tableClasses.subtaskRow}`}
      style={gridStyle}
    >
      <div className={tableClasses.leftCell}>
        <span className={tableClasses.expandIcon} />
        <span className={tableClasses.subtaskIdText}>S-{index + 1}</span>
      </div>
      <div className={tableClasses.nameCell}>
        <span className={tableClasses.subtaskNameText}>
          {resolveTitle(subtask)}
        </span>
      </div>
      {columns.priority && (
        <div>
          <Badge
            variant={subtask.status === "completed" ? "filled" : "light"}
            color={TASK_STATUS_COLOR[subtask.status]}
            size="xs"
            radius="sm"
          >
            {TASK_STATUS_LABEL[subtask.status]}
          </Badge>
        </div>
      )}
      <div className={tableClasses.listCell} />
      {columns.due && (
        <div>
          {dueLabel ? (
            <span className={tableClasses.dueText}>{dueLabel}</span>
          ) : (
            <span className={tableClasses.duePlaceholder}>—</span>
          )}
        </div>
      )}
      {columns.assignee && <div />}
    </div>
  );
}
