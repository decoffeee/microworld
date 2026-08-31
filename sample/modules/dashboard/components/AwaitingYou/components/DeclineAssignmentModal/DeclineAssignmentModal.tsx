"use client";

import { Box, Button, Group, Modal, Stack, Textarea } from "@peppermint/ui";
import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import { z } from "zod";

import {
  getWorkErrorMessage,
  useRespondTaskAssignment,
  useRespondWorkAssignment,
  type RespondAssignmentPayload,
} from "@/lib/work";

import type {
  DeclineAssignmentFormValues,
  DeclineAssignmentModalProps,
} from "./DeclineAssignmentModal.types";

const schema = z.object({ reason: z.string() });
const INITIAL: DeclineAssignmentFormValues = { reason: "" };

function DeclineFields({ onCancel }: { onCancel: () => void }) {
  const { form } = useFormInstance<DeclineAssignmentFormValues>();
  const { handleSubmit, isLoading } = useFormControls();
  return (
    <Stack gap="md">
      <Textarea
        label="Reason (optional)"
        placeholder="Why is this assignment out of scope?"
        autosize
        minRows={2}
        {...form.getInputProps("reason")}
      />
      <Group justify="flex-end" gap="sm" mt="xs">
        <Button variant="default" onClick={onCancel}>
          Cancel
        </Button>
        <Button color="red" loading={isLoading} onClick={handleSubmit}>
          Decline
        </Button>
      </Group>
    </Stack>
  );
}

/**
 * Confirms declining a pending assignment before firing
 * `decision: "reject_out_of_scope"` — a wrong click shouldn't silently reject
 * someone's assignment. Routes to the task- or work-level respond command
 * depending on whether the assignment carries a `task` id.
 */
export function DeclineAssignmentModal({
  assignment,
  onClose,
}: DeclineAssignmentModalProps) {
  const respondTask = useRespondTaskAssignment();
  const respondWork = useRespondWorkAssignment();

  async function submit(values: DeclineAssignmentFormValues) {
    if (!assignment) return { ok: false, message: "No assignment selected" };
    const payload: RespondAssignmentPayload = {
      decision: "reject_out_of_scope",
      reason: values.reason.trim() || undefined,
    };
    try {
      if (assignment.task) {
        await respondTask.mutateAsync({
          assignmentId: assignment.id,
          workId: assignment.work,
          payload,
        });
      } else {
        await respondWork.mutateAsync({
          assignmentId: assignment.id,
          workId: assignment.work,
          payload,
        });
      }
      onClose();
      return { ok: true };
    } catch (e) {
      return { ok: false, message: getWorkErrorMessage(e) };
    }
  }

  return (
    <Modal
      opened={assignment !== null}
      onClose={onClose}
      title="Decline assignment"
      centered
      radius="md"
      size={440}
      closeOnClickOutside={false}
    >
      <Box p="md">
        {/* key remounts a fresh form each time a new assignment is targeted */}
        <FormWrapper<DeclineAssignmentFormValues>
          key={assignment?.id ?? "closed"}
          initial={INITIAL}
          validation={[schema]}
          finalSubmitFn={submit}
        >
          <DeclineFields onCancel={onClose} />
        </FormWrapper>
      </Box>
    </Modal>
  );
}
