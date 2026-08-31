"use client";

import {
  ActionIcon,
  Box,
  Group,
  Menu,
  Stack,
  Text,
  UnstyledButton,
} from "@peppermint/ui";
import { CheckIcon } from "@phosphor-icons/react/dist/csr/Check";
import { DotsThreeIcon } from "@phosphor-icons/react/dist/csr/DotsThree";
import { ListChecksIcon } from "@phosphor-icons/react/dist/csr/ListChecks";

import { tokens } from "@/config/design";
import {
  availableTaskActions,
  TASK_ACTION_LABEL,
  TASK_STATE_STYLE,
} from "../../caseView";
import type { TaskListProps, TaskRowProps } from "./TaskList.types";
import classes from "./TaskList.module.css";

/** State marker: a check for done, a filled dot otherwise — never color alone. */
function StateMarker({ done, color }: { done: boolean; color: string }) {
  if (done) {
    return (
      <Box
        w={16}
        h={16}
        style={{
          borderRadius: "50%",
          background: color,
          color: tokens.paper,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flex: "0 0 auto",
        }}
      >
        <CheckIcon size={10} weight="bold" />
      </Box>
    );
  }
  return (
    <Box
      w={8}
      h={8}
      mx={4}
      style={{ borderRadius: "50%", background: color, flex: "0 0 auto" }}
    />
  );
}

function TaskRow({ task, active, onToggle, onAction, pending }: TaskRowProps) {
  const state = TASK_STATE_STYLE[task.state];
  const done = task.state === "done";
  const actions = onAction ? availableTaskActions(task.status) : [];

  return (
    <Group
      gap={0}
      wrap="nowrap"
      className={classes.row}
      style={{ background: active ? tokens.brandSoft : undefined }}
    >
      <UnstyledButton
        className={classes.rowButton}
        onClick={() => onToggle(task.id)}
        aria-pressed={active}
        aria-label={`${task.title} — ${state.label}. Filter activity by this task`}
      >
        <StateMarker done={done} color={state.color} />
        <Text
          fz="14px"
          fw={active ? 700 : 600}
          c={tokens.ink}
          truncate
          style={{
            flex: 1,
            textDecoration: done ? "line-through" : undefined,
            opacity: done ? 0.65 : 1,
          }}
        >
          {task.title}
        </Text>
        <Text fz="11px" fw={600} c={state.color} style={{ flexShrink: 0 }}>
          {state.label}
        </Text>
      </UnstyledButton>

      {onAction && actions.length > 0 ? (
        <Menu shadow="sm" width={190} position="bottom-end" withinPortal>
          <Menu.Target>
            <ActionIcon
              variant="subtle"
              color="gray"
              size="sm"
              mx={8}
              loading={pending}
              aria-label={`${task.title} actions`}
            >
              <DotsThreeIcon size={16} weight="bold" />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            {actions.map((action) => (
              <Menu.Item
                key={action}
                color={action === "archive" ? "red" : undefined}
                onClick={() => onAction(action, task)}
              >
                {TASK_ACTION_LABEL[action]}
              </Menu.Item>
            ))}
          </Menu.Dropdown>
        </Menu>
      ) : (
        <Box w={32} style={{ flexShrink: 0 }} />
      )}
    </Group>
  );
}

/**
 * The one question this answers: "what are the steps on this case and where are
 * we?" One row per task (state marker + word, done = struck through); selecting
 * a row filters the activity feed, and its menu runs form-free lifecycle
 * commands.
 *
 * The Tasks panel of `WorkTabs` — the card surface, the task count and the
 * "New task" button all belong to that card's header, so this renders rows only
 * and keeps them flush with the card's edges.
 */
export function TaskList({
  tasks,
  selectedId,
  onToggle,
  onAction,
  pendingTaskId,
}: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <Stack align="center" gap={8} px={18} py={40}>
        <ListChecksIcon size={26} color={tokens.muted} aria-label="Tasks" />
        <Text fz="sm" c="dimmed">
          No tasks on this case yet.
        </Text>
        <Text fz="xs" c="dimmed" ta="center" maw={320}>
          Break the case into tasks to track who does what — each one shows its
          own activity here.
        </Text>
      </Stack>
    );
  }

  return (
    <Box>
      {tasks.map((task) => (
        <TaskRow
          key={task.id}
          task={task}
          active={task.id === selectedId}
          onToggle={onToggle}
          onAction={onAction}
          pending={pendingTaskId === task.id}
        />
      ))}
    </Box>
  );
}
