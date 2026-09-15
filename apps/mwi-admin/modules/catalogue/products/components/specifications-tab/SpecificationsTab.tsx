"use client";

import {
  Accordion,
  ActionIcon,
  Alert,
  Box,
  Button,
  Group,
  Stack,
  Text,
  TextInput,
  notifications,
} from "@peppermint/ui";
import {
  CaretDownIcon,
  CaretUpIcon,
  PlusIcon,
  TrashIcon,
  WarningIcon,
} from "@peppermint/ui/icons";
import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { getApiErrorMessage } from "@/lib/api";

import * as api from "../../products.api";
import { productKeys } from "../../products.keys";
import { SPEC_EMPTY_STATE, SPEC_REPLACE_LABEL } from "../../products.constants";
import { findDuplicateSpec, specRowsToGroups } from "../../products.utils";
import type {
  SpecGroupFormValue,
  SpecificationsFormValues,
} from "../../products.types";
import type { SpecificationsTabProps } from "./SpecificationsTab.types";

const specificationsSchema = z.object({
  groups: z.array(
    z.object({
      name: z.string().trim().min(1, "Name the group.").max(100),
      rows: z.array(
        z.object({
          label: z.string().trim().min(1, "Give the row a label.").max(150),
          value: z.string().max(500),
        }),
      ),
    }),
  ),
});

/**
 * Specifications — a repeatable group → rows editor (`forms.md` §2c). `PUT`
 * replaces the sheet wholesale, so the save is labelled "Replace
 * specifications" rather than "Save" — the merge a plain "Save" would imply
 * does not happen.
 *
 * `INVENTORY_PRODUCT_SPEC_DUPLICATE` fires on a repeated `group`+`label`
 * pair, and the whole payload is already in hand, so the duplicate is
 * flagged **before** submit rather than learned from a 400.
 */
export function SpecificationsTab({ product }: SpecificationsTabProps) {
  const queryClient = useQueryClient();
  const initial: SpecificationsFormValues = {
    groups: specRowsToGroups(product.specifications),
  };

  return (
    <FormWrapper<SpecificationsFormValues>
      finalSubmitFn={async (values) => {
        const duplicate = findDuplicateSpec(values.groups);
        if (duplicate) {
          return {
            ok: false,
            message:
              "Two rows repeat the same group and label — fix that row first.",
          };
        }
        try {
          await api.replaceSpecifications(product.id, values.groups);
          await queryClient.invalidateQueries({
            queryKey: productKeys.detail(product.id),
          });
          notifications.show({
            color: "ink",
            title: "Saved",
            message: "Specifications saved.",
          });
          return { ok: true };
        } catch (error) {
          return { ok: false, message: getApiErrorMessage(error) };
        }
      }}
      initial={initial}
      validation={[specificationsSchema]}
    >
      <SpecificationFields />
    </FormWrapper>
  );
}

function SpecificationFields() {
  const { form } = useFormInstance<SpecificationsFormValues>();
  const { handleSubmit, isLoading } = useFormControls();

  const duplicate = findDuplicateSpec(form.values.groups);

  const addGroup = () => {
    form.insertListItem("groups", {
      name: "",
      rows: [],
    } satisfies SpecGroupFormValue);
  };

  return (
    <Box p="md">
      <Stack gap="md">
        {form.values.groups.length === 0 ? (
          <Text c="dimmed" size="sm">
            {SPEC_EMPTY_STATE}
          </Text>
        ) : (
          <Accordion
            multiple
            defaultValue={form.values.groups.map((_, i) => String(i))}
          >
            {form.values.groups.map((group, groupIndex) => (
              <Accordion.Item key={groupIndex} value={String(groupIndex)}>
                <Accordion.Control>
                  {group.name || "Untitled group"} ({group.rows.length})
                </Accordion.Control>
                <Accordion.Panel>
                  <Stack gap="sm">
                    <Group align="flex-end" wrap="nowrap">
                      <TextInput
                        disabled={isLoading}
                        label="Group name"
                        maxLength={100}
                        style={{ flex: 1 }}
                        {...form.getInputProps(`groups.${groupIndex}.name`)}
                      />
                      {/*
                        Up and down, not drag.

                        `display_order` comes from array position, so the order
                        here *is* the order on the storefront's spec sheet —
                        which reads top to bottom and has a deliberate one.

                        Buttons rather than drag-and-drop because these are
                        **keyboard-reachable**, and a spec sheet is typed, not
                        pointed at: an operator already has both hands on the
                        keys. Drag would also have to work inside an accordion
                        panel inside a scrolling tab, which is where drag
                        targets go wrong.
                      */}
                      <ActionIcon
                        aria-label={`Move ${group.name || "group"} up`}
                        disabled={isLoading || groupIndex === 0}
                        onClick={() =>
                          form.reorderListItem("groups", {
                            from: groupIndex,
                            to: groupIndex - 1,
                          })
                        }
                        variant="subtle"
                      >
                        <CaretUpIcon size={14} />
                      </ActionIcon>
                      <ActionIcon
                        aria-label={`Move ${group.name || "group"} down`}
                        disabled={
                          isLoading ||
                          groupIndex === form.values.groups.length - 1
                        }
                        onClick={() =>
                          form.reorderListItem("groups", {
                            from: groupIndex,
                            to: groupIndex + 1,
                          })
                        }
                        variant="subtle"
                      >
                        <CaretDownIcon size={14} />
                      </ActionIcon>
                      <ActionIcon
                        aria-label="Remove group"
                        color="red"
                        disabled={isLoading}
                        onClick={() =>
                          form.removeListItem("groups", groupIndex)
                        }
                        variant="subtle"
                      >
                        <TrashIcon size={16} />
                      </ActionIcon>
                    </Group>

                    {group.rows.map((_row, rowIndex) => (
                      <Group align="flex-end" key={rowIndex} wrap="nowrap">
                        <TextInput
                          disabled={isLoading}
                          label="Label"
                          maxLength={150}
                          style={{ flex: 1 }}
                          {...form.getInputProps(
                            `groups.${groupIndex}.rows.${rowIndex}.label`,
                          )}
                        />
                        <TextInput
                          disabled={isLoading}
                          label="Value"
                          maxLength={500}
                          style={{ flex: 1 }}
                          {...form.getInputProps(
                            `groups.${groupIndex}.rows.${rowIndex}.value`,
                          )}
                        />
                        <ActionIcon
                          aria-label="Move row up"
                          disabled={isLoading || rowIndex === 0}
                          onClick={() =>
                            form.reorderListItem(`groups.${groupIndex}.rows`, {
                              from: rowIndex,
                              to: rowIndex - 1,
                            })
                          }
                          variant="subtle"
                        >
                          <CaretUpIcon size={14} />
                        </ActionIcon>
                        <ActionIcon
                          aria-label="Move row down"
                          disabled={
                            isLoading || rowIndex === group.rows.length - 1
                          }
                          onClick={() =>
                            form.reorderListItem(`groups.${groupIndex}.rows`, {
                              from: rowIndex,
                              to: rowIndex + 1,
                            })
                          }
                          variant="subtle"
                        >
                          <CaretDownIcon size={14} />
                        </ActionIcon>
                        <ActionIcon
                          aria-label="Remove row"
                          color="red"
                          disabled={isLoading}
                          onClick={() =>
                            form.removeListItem(
                              `groups.${groupIndex}.rows`,
                              rowIndex,
                            )
                          }
                          variant="subtle"
                        >
                          <TrashIcon size={16} />
                        </ActionIcon>
                      </Group>
                    ))}

                    <Button
                      disabled={isLoading}
                      leftSection={<PlusIcon size={14} />}
                      onClick={() =>
                        form.insertListItem(`groups.${groupIndex}.rows`, {
                          label: "",
                          value: "",
                        })
                      }
                      size="xs"
                      variant="subtle"
                    >
                      Add row
                    </Button>
                  </Stack>
                </Accordion.Panel>
              </Accordion.Item>
            ))}
          </Accordion>
        )}

        {duplicate ? (
          <Alert
            color="red"
            icon={<WarningIcon size={16} />}
            p="xs"
            radius="sm"
            variant="light"
          >
            Two rows repeat the same group and label.
          </Alert>
        ) : null}

        <Group justify="space-between">
          <Button
            disabled={isLoading}
            leftSection={<PlusIcon size={14} />}
            onClick={addGroup}
            size="xs"
            variant="light"
          >
            Add group
          </Button>
          <Button
            disabled={Boolean(duplicate)}
            loading={isLoading}
            onClick={handleSubmit}
            size="sm"
          >
            {SPEC_REPLACE_LABEL}
          </Button>
        </Group>
      </Stack>
    </Box>
  );
}
