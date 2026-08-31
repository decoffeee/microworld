"use client";

import {
  Box,
  Checkbox,
  Group,
  Modal,
  ScrollArea,
  Stack,
  Text,
} from "@peppermint/ui";

import { StatusPill } from "@/components";
import { tokens } from "@/config/design";
import { PRIORITY_STYLE } from "../../../../module.api";
import type { FocusPickerOption, FocusPickerProps } from "./FocusPicker.types";

function OptionRow({
  option,
  selected,
  disabled,
  onToggle,
}: {
  option: FocusPickerOption;
  selected: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  const prio = PRIORITY_STYLE[option.priority];
  return (
    <Group
      gap={12}
      wrap="nowrap"
      align="center"
      p={12}
      style={{
        borderRadius: 12,
        border: `1px solid ${tokens.line}`,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <Checkbox
        checked={selected}
        disabled={disabled}
        onChange={onToggle}
        aria-label={`${selected ? "Remove" : "Add"} "${option.title}" ${selected ? "from" : "to"} today's focus`}
      />
      <Box
        style={{ flex: 1, minWidth: 0 }}
        onClick={disabled ? undefined : onToggle}
      >
        <Text fz="13px" fw={600} c={tokens.ink} truncate>
          {option.title}
        </Text>
        <Group gap={8} mt={4} wrap="wrap" align="center">
          <Group gap={6} wrap="nowrap" style={{ minWidth: 0 }}>
            <Box
              w={8}
              h={8}
              style={{
                borderRadius: 3,
                background: option.file.swatch,
                flex: "0 0 auto",
              }}
            />
            <Text fz="11.5px" fw={600} c={tokens.muted2} truncate>
              {option.file.name}
            </Text>
          </Group>
          <StatusPill fg={prio.fg} bg={prio.bg}>
            {prio.label}
          </StatusPill>
          <Text ff="monospace" fz="11px" c={tokens.muted}>
            {option.due}
          </Text>
        </Group>
      </Box>
    </Group>
  );
}

/**
 * Lightweight modal — the manual "choose up to three focus tasks" picker
 * (spec §5's focus is a client-side pick, not auto-derived). Offers only
 * tasks in the `todo`/`in_progress` board column, soonest due date first.
 */
export function FocusPicker({
  opened,
  onClose,
  options,
  selectedIds,
  maxSelected,
  onToggle,
}: FocusPickerProps) {
  const selectedCount = selectedIds.length;
  const full = selectedCount >= maxSelected;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Choose focus tasks"
      centered
      radius={tokens.radius.card}
      size="md"
    >
      <Box p="md">
        <Stack gap={12}>
          <Text fz="12.5px" fw={500} c={tokens.muted2}>
            {selectedCount}/{maxSelected} selected — pick up to {maxSelected}{" "}
            tasks to commit to today.
          </Text>

          {options.length === 0 ? (
            <Text fz="13px" fw={500} c={tokens.muted2} ta="center" py={24}>
              No eligible tasks — everything is either in review, done, or needs
              a decision.
            </Text>
          ) : (
            <ScrollArea.Autosize mah={380}>
              <Stack gap={8}>
                {options.map((option) => {
                  const selected = selectedIds.includes(option.id);
                  return (
                    <OptionRow
                      key={option.id}
                      option={option}
                      selected={selected}
                      // A full picker only blocks NEW picks — an already-
                      // selected task must always stay toggleable off.
                      disabled={full && !selected}
                      onToggle={() => onToggle(option.id)}
                    />
                  );
                })}
              </Stack>
            </ScrollArea.Autosize>
          )}
        </Stack>
      </Box>
    </Modal>
  );
}
