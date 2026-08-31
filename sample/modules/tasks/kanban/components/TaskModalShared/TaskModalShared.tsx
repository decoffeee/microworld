"use client";

import { ReactNode } from "react";
import {
  ActionIcon,
  Badge,
  Box,
  Divider,
  Group,
  Stack,
  Table,
  Text,
  Textarea,
} from "@peppermint/ui";
import { FileTextIcon } from "@phosphor-icons/react/dist/csr/FileText";
import { ListChecksIcon } from "@phosphor-icons/react/dist/csr/ListChecks";
import { PencilSimpleIcon } from "@phosphor-icons/react/dist/csr/PencilSimple";
import { XIcon } from "@phosphor-icons/react/dist/csr/X";

import {
  formatDatePair,
  resolveTitle,
  TASK_STATUS_LABEL,
  type TaskWithWork,
} from "@/lib/work";

import { TASK_STATUS_COLOR } from "../../../taskPresentation";
import {
  TASK_MODAL,
  descriptionInputStyles,
  headerActionStyle,
  tableStyles,
} from "./taskModal.styles";

export function TaskModalHeader({
  parentLabel,
  currentLabel,
  onClose,
  onEdit,
  showActions = true,
}: {
  parentLabel: string;
  currentLabel: string;
  onClose: () => void;
  onEdit?: () => void;
  showActions?: boolean;
}) {
  return (
    <>
      <Group
        justify="space-between"
        px={TASK_MODAL.headerPaddingX}
        py={TASK_MODAL.headerPaddingY}
      >
        <Text size="xs" c="dimmed" truncate>
          {parentLabel}
          <Text span c="dimmed" mx={6}>
            /
          </Text>
          <Text span c="dark">
            {currentLabel}
          </Text>
        </Text>
        {showActions && (
          <Group gap={6} wrap="nowrap">
            {onEdit && (
              <ActionIcon
                variant="default"
                size="md"
                aria-label="Edit"
                onClick={onEdit}
                style={headerActionStyle}
              >
                <PencilSimpleIcon size={14} />
              </ActionIcon>
            )}
            <ActionIcon
              variant="default"
              size="md"
              aria-label="Close"
              onClick={onClose}
              style={headerActionStyle}
            >
              <XIcon size={14} />
            </ActionIcon>
          </Group>
        )}
      </Group>
      <Divider />
    </>
  );
}

export function TaskModalFieldRow({
  icon,
  label,
  children,
  align = "center",
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
  align?: "center" | "flex-start";
}) {
  return (
    <Group gap={8} align={align} wrap="nowrap">
      <Box
        w={16}
        mt={align === "flex-start" ? 2 : 0}
        style={{ color: "var(--mantine-color-gray-5)", flexShrink: 0 }}
      >
        {icon}
      </Box>
      <Text
        size="xs"
        c="dimmed"
        w={TASK_MODAL.fieldLabelWidth}
        style={{ flexShrink: 0 }}
      >
        {label}
      </Text>
      <Box style={{ flex: 1, minWidth: 0 }}>{children}</Box>
    </Group>
  );
}

export function TaskStatusBadge({
  label,
  color,
}: {
  label: string;
  color: string;
}) {
  return (
    <Badge
      color={color}
      variant="light"
      size="sm"
      radius="xl"
      leftSection={
        <Box
          w={6}
          h={6}
          style={{
            borderRadius: "50%",
            background: `var(--mantine-color-${color}-6)`,
          }}
        />
      }
    >
      {label}
    </Badge>
  );
}

export function TaskDescriptionBlock({
  value,
  readOnly = true,
  onChange,
}: {
  value: string;
  readOnly?: boolean;
  onChange?: (value: string) => void;
}) {
  return (
    <Box mt={TASK_MODAL.majorSectionGap}>
      <Group gap={8} mb={6} align="center">
        <FileTextIcon size={14} color="var(--mantine-color-gray-6)" />
        <Text size="xs" fw={600}>
          Description
        </Text>
      </Group>
      <Textarea
        value={value}
        readOnly={readOnly}
        onChange={onChange ? (e) => onChange(e.currentTarget.value) : undefined}
        placeholder={readOnly ? undefined : "Add a description…"}
        autosize
        minRows={3}
        styles={descriptionInputStyles}
      />
    </Box>
  );
}

/**
 * Real sub-tasks: other `WorkTask` rows whose `parent_task` points at this task.
 * A completed/total count sits in the header; each row shows its status + due.
 */
export function TaskSubtaskList({ subtasks }: { subtasks: TaskWithWork[] }) {
  if (!subtasks.length) return null;
  const done = subtasks.filter((s) => s.status === "completed").length;

  return (
    <Box mt={TASK_MODAL.majorSectionGap}>
      <Group gap={8} mb={6}>
        <ListChecksIcon size={14} color="var(--mantine-color-gray-6)" />
        <Text size="xs" fw={600}>
          Sub-tasks
        </Text>
        <Badge size="xs" variant="light" color="gray" radius="sm">
          {done}/{subtasks.length}
        </Badge>
      </Group>
      <Table withTableBorder withColumnBorders styles={tableStyles}>
        <Table.Thead>
          <Table.Tr>
            <Table.Th w={48}>No</Table.Th>
            <Table.Th>Task</Table.Th>
            <Table.Th w={140}>Status</Table.Th>
            <Table.Th w={160}>Due date</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {subtasks.map((subtask, index) => (
            <Table.Tr key={subtask.id}>
              <Table.Td c="dimmed">{index + 1}</Table.Td>
              <Table.Td>{resolveTitle(subtask)}</Table.Td>
              <Table.Td>
                <Badge
                  color={TASK_STATUS_COLOR[subtask.status]}
                  variant={subtask.status === "completed" ? "filled" : "light"}
                  size="sm"
                  radius="xl"
                >
                  {TASK_STATUS_LABEL[subtask.status]}
                </Badge>
              </Table.Td>
              <Table.Td c="dimmed">
                {formatDatePair(subtask.due_at, subtask.due_at_bs) || "—"}
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Box>
  );
}

export function TaskModalBody({ children }: { children: ReactNode }) {
  return (
    <Box
      px={TASK_MODAL.contentPadding}
      py={TASK_MODAL.contentPadding}
      style={{ overflowY: "auto", maxHeight: "calc(90vh - 60px)" }}
    >
      <Stack gap={TASK_MODAL.sectionGap}>{children}</Stack>
    </Box>
  );
}
