"use client";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import {
  ActionIcon,
  Box,
  Button,
  Group,
  Stack,
  Text,
  TextInput,
} from "@peppermint/ui";
import { PlusIcon, XIcon } from "@peppermint/ui/icons";

import { MoveButtons } from "@/components";

import { SPEC_EMPTY_STATE } from "../../products.constants";
import type {
  ProductEditorValues,
  SpecGroupFormValue,
} from "../../products.types";
import { EditorCard } from "../editor-card";

/**
 * The spec sheet: named groups of label / value rows, typed straight in.
 *
 * Order is the order on the page — `display_order` is array position, never a
 * field. A repeated label within a group is refused by the page's schema
 * before any request, at the row that repeats it.
 */
export function SpecificationsCard() {
  const { form } = useFormInstance<ProductEditorValues>();
  const { isLoading } = useFormControls();

  const groups = form.values.groups;
  const setGroups = (next: SpecGroupFormValue[]) =>
    form.setFieldValue("groups", next);
  const rowCount = groups.reduce((sum, group) => sum + group.rows.length, 0);

  const addGroup = () =>
    setGroups([...groups, { name: "", rows: [{ label: "", value: "" }] }]);

  const moveGroup = (index: number, by: -1 | 1) => {
    const a = groups[index];
    const b = groups[index + by];
    if (!a || !b) return;
    const next = [...groups];
    next[index] = b;
    next[index + by] = a;
    setGroups(next);
  };

  const setRows = (groupIndex: number, rows: SpecGroupFormValue["rows"]) =>
    setGroups(
      groups.map((group, index) =>
        index === groupIndex ? { ...group, rows } : group,
      ),
    );

  return (
    <EditorCard
      action={
        rowCount > 0 ? (
          <Text c="dimmed" size="xs">
            {rowCount} {rowCount === 1 ? "row" : "rows"}
          </Text>
        ) : undefined
      }
      anchor="specifications"
      section="specifications"
      title="Specifications"
    >
      {groups.length === 0 ? (
        <Text c="dimmed" size="sm">
          {SPEC_EMPTY_STATE}
        </Text>
      ) : null}

      {groups.map((group, groupIndex) => {
        const groupName = group.name || `group ${groupIndex + 1}`;
        return (
          <Stack gap="xs" key={groupIndex}>
            <Group align="flex-start" gap="xs" wrap="nowrap">
              <TextInput
                aria-label={`Name of group ${groupIndex + 1}`}
                disabled={isLoading}
                flex={1}
                fw={600}
                maxLength={100}
                placeholder="Group — e.g. Display"
                {...form.getInputProps(`groups.${groupIndex}.name`)}
              />
              <Box pt={4}>
                <MoveButtons
                  disableDown={groupIndex === groups.length - 1}
                  disableUp={groupIndex === 0}
                  itemLabel={groupName}
                  pending={isLoading}
                  onDown={() => moveGroup(groupIndex, 1)}
                  onUp={() => moveGroup(groupIndex, -1)}
                />
              </Box>
              <ActionIcon
                aria-label={`Remove ${groupName} and its rows`}
                color="gray"
                disabled={isLoading}
                mt={4}
                onClick={() =>
                  setGroups(groups.filter((_, index) => index !== groupIndex))
                }
                size="sm"
                variant="subtle"
              >
                <XIcon size={14} />
              </ActionIcon>
            </Group>

            <Stack gap={6} pl="md">
              {group.rows.map((_, rowIndex) => (
                <Group align="flex-start" gap="xs" key={rowIndex} wrap="nowrap">
                  <TextInput
                    aria-label={`Label, ${groupName} row ${rowIndex + 1}`}
                    disabled={isLoading}
                    flex={2}
                    maxLength={150}
                    placeholder="Label — e.g. Refresh rate"
                    size="xs"
                    {...form.getInputProps(
                      `groups.${groupIndex}.rows.${rowIndex}.label`,
                    )}
                  />
                  <TextInput
                    aria-label={`Value, ${groupName} row ${rowIndex + 1}`}
                    disabled={isLoading}
                    flex={3}
                    maxLength={500}
                    placeholder="Value — e.g. 165 Hz"
                    size="xs"
                    {...form.getInputProps(
                      `groups.${groupIndex}.rows.${rowIndex}.value`,
                    )}
                  />
                  <ActionIcon
                    aria-label={`Remove row ${rowIndex + 1} of ${groupName}`}
                    color="gray"
                    disabled={isLoading}
                    mt={2}
                    onClick={() =>
                      setRows(
                        groupIndex,
                        group.rows.filter((__, index) => index !== rowIndex),
                      )
                    }
                    size="sm"
                    variant="subtle"
                  >
                    <XIcon size={14} />
                  </ActionIcon>
                </Group>
              ))}
              <Box>
                <Button
                  disabled={isLoading}
                  leftSection={<PlusIcon aria-hidden size={12} />}
                  onClick={() =>
                    setRows(groupIndex, [
                      ...group.rows,
                      { label: "", value: "" },
                    ])
                  }
                  size="compact-xs"
                  variant="subtle"
                >
                  Add row
                </Button>
              </Box>
            </Stack>
          </Stack>
        );
      })}

      <Box>
        <Button
          disabled={isLoading}
          leftSection={<PlusIcon aria-hidden size={14} />}
          onClick={addGroup}
          size="xs"
          variant="default"
        >
          Add group
        </Button>
      </Box>
    </EditorCard>
  );
}
