"use client";

import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import {
  Alert,
  Box,
  Button,
  DateInput,
  Group,
  Paper,
  SegmentedControl,
  Stack,
  Text,
  Textarea,
  Title,
} from "@peppermint/ui";
import { InfoIcon } from "@peppermint/ui/icons";

import {
  DOUBLE_SUBMIT_NOTE,
  PORTAL_UNAVAILABLE_NOTE,
  QUOTED_TEXT_CAPTION,
  RECEIVED_AT_CAPTION,
  SUPPLEMENT_CHANNEL_DATA,
  VERBATIM_NOTE,
} from "../../communications-new.constants";
import { useRecordSupplement } from "../../communications-new.hooks";
import { supplementFormSchema } from "../../communications-new.schema";
import type { SupplementFormValues } from "../../communications-new.types";
import type { SupplementFormProps } from "./supplement-form.types";

/** Today, `YYYY-MM-DD`. Only ever used as the field's starting point — see the module doc below for why. */
function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Form A — the supplement.
 *
 * **The question this form exists to answer:** what did the complainant add,
 * and when did they actually say it — which is never the same instant as
 * when a clerk is transcribing it.
 *
 * ## Why `receivedAt` defaults to today but is not left there
 *
 * A clerk transcribing a week of phone calls on a Friday must not produce
 * five records that all look like Friday. Defaulting the field to today is
 * the honest starting point (most supplements *are* typed close to when
 * they happened) — but the field is rendered at full width with its own
 * caption immediately below it, not tucked into a corner, precisely because
 * the expected action on it is often "change this."
 *
 * ## Why there is no BS/AD conversion happening here
 *
 * `BsDate` (`@/components/bs-date`) is explicit that this codebase never
 * converts between the Bikram Sambat and Gregorian calendars client-side —
 * that conversion is a lookup table the server owns, and a browser-side
 * reimplementation would disagree with it on the days that matter. This
 * form therefore captures the AD date the clerk actually knows (today, or a
 * day they can point to on a Gregorian calendar) through `DateInput`; the
 * caption underneath says explicitly that the BS filing date is assigned by
 * the server from this value, rather than faking a second calendar's worth
 * of digits with no lookup table behind them. This is a deliberate
 * deviation from the wireframe's static `2083-04-19 · 2026-08-03` mock,
 * which is illustrative, not an instruction to fabricate a BS string on the
 * client.
 *
 * ## Verbatim, on purpose
 *
 * `quotedText` has no character limit, no trim-on-submit beyond whitespace,
 * and no "clean up" affordance — see `VERBATIM_NOTE`. Filtering a
 * complainant's own words, including ones critical of this office, is a
 * separate and *recorded* administrator decision elsewhere, never something
 * this form does quietly.
 *
 * ## Double-submit
 *
 * The submit button binds to `useFormControls().isLoading`, which
 * `FormWrapper` flips synchronously (a ref-guard, not just state) the
 * instant `handleSubmit` runs — see `packages/admin/.../FormWrapper.tsx`.
 * A second physical click inside the same event loop tick is therefore a
 * no-op, not a second POST.
 *
 * ## Output contract
 *
 * - **Loading** — N/A; this form has no server read of its own, only a write.
 * - **Empty** — N/A; every field starts at a defined value (today's date,
 *   the first channel, an empty transcript).
 * - **No-results** — N/A.
 * - **Request-failed** — `finalSubmitFn`'s `{ ok: false, message }` path
 *   surfaces as `useAppMutation`'s red notification; the form stays filled
 *   in so nothing typed is lost.
 * - **Permission-denied** — N/A for this component; routing/auth gates entry
 *   before the page mounts.
 * - **Read-only** — N/A; this form is never rendered read-only, unlike Form B.
 * - **Archived** — N/A; a soft-deleted complaint 404s before this page mounts.
 * - **Conflicting edits** — N/A; a supplement is create-only, never patched.
 * - **Unsaved changes** — deliberately **not** guarded with `hasDirtCheck` /
 *   a leave-confirmation. Cancel is a plain, immediate navigation back to
 *   the tab — losing an untranscribed supplement costs a re-type, which is
 *   a smaller failure than a false "are you sure?" trained into a workflow
 *   this frequent.
 */
export function SupplementForm({
  complaintId,
  onRecorded,
  onCancel,
}: SupplementFormProps) {
  const recordSupplement = useRecordSupplement(complaintId);

  return (
    <Paper p="md" radius="sm" withBorder>
      <FormWrapper<SupplementFormValues>
        initial={{
          receivedChannel: "phone",
          receivedAt: todayIso(),
          quotedText: "",
        }}
        validation={[supplementFormSchema]}
        finalSubmitFn={async (values) => {
          try {
            await recordSupplement.mutateAsync(values);
            onRecorded();
            return { ok: true };
          } catch (error) {
            return {
              ok: false,
              message:
                error instanceof Error
                  ? error.message
                  : "Could not record the supplement.",
            };
          }
        }}
      >
        <Stack gap="md">
          <Title order={6} tt="uppercase" c="dimmed" fz={12}>
            Supplementary information
          </Title>
          <SupplementFields />
          <Alert icon={<InfoIcon aria-hidden size={16} />} variant="light">
            {VERBATIM_NOTE}
          </Alert>
          <Group gap="sm">
            <SubmitButton />
            <Button variant="default" onClick={onCancel}>
              Cancel
            </Button>
          </Group>
          <Text c="dimmed" size="xs">
            {DOUBLE_SUBMIT_NOTE}
          </Text>
        </Stack>
      </FormWrapper>
    </Paper>
  );
}

function SupplementFields() {
  const { form } = useFormInstance<SupplementFormValues>();

  return (
    <Group align="flex-start" gap="lg" grow>
      <Box>
        <Text component="label" size="sm" c="dimmed" display="block" mb={4}>
          How did it reach us?
        </Text>
        <SegmentedControl
          data={SUPPLEMENT_CHANNEL_DATA}
          value={form.values.receivedChannel}
          onChange={(value) =>
            form.setFieldValue(
              "receivedChannel",
              value as SupplementFormValues["receivedChannel"],
            )
          }
          fullWidth
        />
        <Text c="dimmed" size="xs" mt={4}>
          {PORTAL_UNAVAILABLE_NOTE}
        </Text>
      </Box>

      <Box>
        <Text component="label" size="sm" c="dimmed" display="block" mb={4}>
          When did they tell us?{" "}
          <Text component="span" c="dimmed" fz="xs">
            — not when you are typing it
          </Text>
        </Text>
        <DateInput
          value={form.values.receivedAt}
          onChange={(value) => form.setFieldValue("receivedAt", value ?? "")}
          error={form.errors.receivedAt}
          maxDate={new Date()}
          aria-label="When the complainant told us"
        />
        <Text c="dimmed" size="xs" mt={4}>
          {RECEIVED_AT_CAPTION} Its Bikram Sambat equivalent is assigned by the
          server when this is recorded.
        </Text>
      </Box>

      <Box style={{ flexBasis: "100%" }}>
        <Textarea
          label="What they said"
          description={QUOTED_TEXT_CAPTION}
          minRows={5}
          autosize
          {...form.getInputProps("quotedText")}
        />
      </Box>
    </Group>
  );
}

function SubmitButton() {
  const { handleSubmit, isLoading } = useFormControls();
  return (
    <Button onClick={handleSubmit} loading={isLoading} disabled={isLoading}>
      Record it
    </Button>
  );
}
