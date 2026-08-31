"use client";

import { useFormInstance } from "@peppermint/admin";
import {
  Button,
  Group,
  Select,
  Skeleton,
  Stack,
  Text,
  Textarea,
  TextInput,
} from "@peppermint/ui";
import { WarningIcon } from "@peppermint/ui/icons";

import { forwardingDraftSchema } from "../../forwarding.schema";
import type {
  ForwardingDraftFormValues,
  ForwardingDraftPayload,
} from "../../forwarding.types";
import type { DraftFormProps } from "./draft-form.types";

/**
 * "New handoff · draft" — the fields and the three buttons beneath them.
 *
 * **The question this answers:** who is this going to, and what will they be
 * told? Nothing here sends anything — `onMarkReady` only advances the event
 * to `ready` and hands off to the caller for navigation; the actual send
 * happens two steps later, on the preview/confirm route this tab does not
 * own.
 *
 * Validates locally with `forwardingDraftSchema` before either submit
 * button's callback runs, rather than relying on `FormWrapper`'s own
 * `handleSubmit` — this form has **two** distinct submit destinations (ready
 * vs. save-and-return), and `FormWrapper` is built around one
 * `finalSubmitFn`. Both buttons still read from and write to the same
 * `useFormInstance` values, so nothing about the state model forks.
 *
 * Output contract:
 * - **Loading** — the destination select shows a skeleton while
 *   `useForwardingBodies` is in flight; subject/message have no server
 *   dependency and render immediately.
 * - **Request-failed** — inline retry under the destination field; the rest
 *   of the form stays fillable.
 * - **Empty** — N/A for the fields themselves (blank is the natural start
 *   state of a new draft, not a state requiring its own UI).
 * - **No-results** — N/A, not a list.
 * - **Permission-denied** — N/A, tab-gated above.
 * - **Read-only** — N/A here; a draft is always editable by definition. A
 *   `ready`/`sent` event does not render this form at all (see
 *   `forwarding.tsx`).
 * - **Archived** — N/A, owned by the workspace shell.
 * - **Conflicting edits** — a stale save surfaces as the mutation's own error
 *   notification (`useAppMutation`); nothing here assumes the write
 *   succeeded until the query invalidates.
 * - **Unsaved changes** — this form does not opt into `FormWrapper`'s
 *   `hasDirtCheck`/`FormShell` dirty banner (no `FormShell` is mounted per
 *   the module brief); "Save and come back" is the explicit, low-friction
 *   save action a two-button form of this size needs instead of a banner.
 */
export function DraftForm({
  bodies,
  isBodiesLoading,
  isBodiesError,
  onRetryBodies,
  canCancel,
  isSaving,
  isMarkingReady,
  isCancelling,
  onMarkReady,
  onSaveAndComeBack,
  onCancel,
  beforeActions,
}: DraftFormProps) {
  const { form } = useFormInstance<ForwardingDraftFormValues>();

  // The picker reads `isSendable`, never `status` — both `active` and
  // `verified` bodies are sendable and are not ordered relative to each
  // other (they are left in the directory's own order).
  const options = bodies
    .filter((body) => body.isSendable)
    .map((body) => ({
      value: body.id,
      // A body with no primary recipient stays visible but disabled, with
      // the reason stated on the option itself — never silently dropped and
      // never silently selectable. Adding the recipient is a console act,
      // out of scope for this screen.
      label: body.hasPrimaryRecipient
        ? `${body.nameEn} — ${body.nameNe}`
        : `${body.nameEn} — no primary recipient (add one in the console)`,
      disabled: !body.hasPrimaryRecipient,
    }));

  const runValidated = (
    callback: (payload: ForwardingDraftPayload) => void,
  ) => {
    const result = forwardingDraftSchema.safeParse(form.values);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string" && !(key in fieldErrors)) {
          fieldErrors[key] = issue.message;
        }
      }
      form.setErrors(fieldErrors);
      return;
    }
    callback(result.data);
  };

  const anyBusy = isSaving || isMarkingReady || isCancelling;

  return (
    <Stack gap="md">
      <Stack gap={2}>
        <Text c="dimmed" size="xs">
          Destination — sendable bodies only
        </Text>
        {isBodiesLoading ? (
          <Skeleton height={36} />
        ) : isBodiesError ? (
          <Group gap="xs" wrap="nowrap">
            <WarningIcon
              aria-hidden
              color="var(--mantine-color-red-6)"
              size={16}
            />
            <Text c="dimmed" size="sm">
              Couldn&apos;t load the body directory.
            </Text>
            <Button size="xs" variant="subtle" onClick={onRetryBodies}>
              Try again
            </Button>
          </Group>
        ) : (
          <Select
            data={options}
            placeholder="Choose a government body"
            searchable
            {...form.getInputProps("bodyId")}
          />
        )}
      </Stack>

      <TextInput label="Subject" {...form.getInputProps("subject")} />

      {/* Ten rows, and it grows. This is the referral itself — the whole
          message a government body will read — and a box that shows five lines
          of it invites five lines of it. `autosize` so a long one stops being
          read through a slot. */}
      <Textarea
        autosize
        description="Composed in English. The receiving body's Nepali name is used in the staff directory, not in the outbound message."
        label="Message"
        maxRows={24}
        minRows={10}
        {...form.getInputProps("message")}
      />

      {beforeActions}

      <Group gap="xs" mt="xs">
        <Button
          disabled={anyBusy && !isMarkingReady}
          loading={isMarkingReady}
          onClick={() => runValidated(onMarkReady)}
        >
          Mark ready
        </Button>
        <Button
          disabled={anyBusy && !isSaving}
          loading={isSaving}
          variant="default"
          onClick={() => runValidated(onSaveAndComeBack)}
        >
          Save and come back
        </Button>
        <Button
          color="red"
          disabled={!canCancel || (anyBusy && !isCancelling)}
          loading={isCancelling}
          variant="subtle"
          onClick={onCancel}
        >
          Cancel this handoff
        </Button>
      </Group>
    </Stack>
  );
}
