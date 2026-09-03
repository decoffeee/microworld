"use client";

import { useMemo } from "react";
import { FormSection, useFormInstance } from "@peppermint/admin";
import {
  Button,
  Chip,
  DateInput,
  Group,
  Input,
  MultiSelect,
  SegmentedControl,
  SimpleGrid,
  Stack,
  TagsInput,
  Textarea,
  TextInput,
  Tooltip,
} from "@peppermint/ui";
import { PulseIcon } from "@peppermint/ui/icons";

import { Caption, SectionHeading } from "@/components";
import { getApiErrorMessage } from "@/lib/api";
import type { Channel } from "@/modules/core/_shared/media.types";

import { QueryPreviewPanel } from "../query-preview";
import { EntityPicker } from "../entity-picker";
import {
  BOOLEAN_OPERATORS,
  CASE_MODE_HINTS,
  CASE_MODE_LABELS,
  CHANNEL_LABELS,
  CHANNEL_ORDER,
  COUNTRY_OPTIONS,
  KIND_LABELS,
  LANGUAGE_OPTIONS,
  QUERY_MODE_LABELS,
} from "../../watches.constants";
import { usePreviewQuery } from "../../watches.hooks";
import { firstSyntaxProblem } from "../../watches.schema";
import type { CaseMode, QueryMode, WatchFormValues } from "../../watches.types";
import type { WatchFormFieldsProps } from "./WatchFormFields.types";

import classes from "./WatchFormFields.module.css";

/**
 * The watch form — three sections and a check, on one scroll.
 *
 * **Deliberately not a stepper.** The operator refines the terms and the scope
 * together and tests them against each other; a wizard would put half the
 * inputs one step away from the check that reads them. The sections group, they
 * do not sequence.
 *
 * Order follows the way the work is thought about rather than the way the record
 * is stored: name the thing being watched, say how to recognise it, say where to
 * look — and then, once both are written, find out what it would actually have
 * collected.
 *
 * **The check sits after the scope, not inside the query section.** It runs
 * against the query *and* the scope, and a control that reads two sections
 * belongs after both of them; putting it mid-form would send an operator who
 * changed a channel scrolling back up to re-run it.
 *
 * Conditional fields appear only when they apply — the window on an event, the
 * three term lists or the expression depending on the mode. A field that cannot
 * apply is absent rather than disabled: there is nothing to explain, because the
 * control that decides it is one line above.
 */
export function WatchFormFields({ knownEntities }: WatchFormFieldsProps) {
  const { form } = useFormInstance<WatchFormValues>();
  const preview = usePreviewQuery();

  const values = form.values;
  const isEvent = values.kind === "event";
  const isBoolean = values.queryMode === "boolean";

  /**
   * Why the check cannot run yet, or `null`.
   *
   * The button stays focusable and says why rather than vanishing: a control
   * that disappears when the query is half-written teaches nothing about what
   * would bring it back.
   */
  const blockedReason = useMemo(() => checkBlockedReason(values), [values]);

  const runPreview = () => {
    if (blockedReason) return;
    preview.mutate({
      query: {
        mode: values.queryMode,
        all: values.all,
        any: values.any,
        none: values.none,
        boolean: values.boolean,
        caseMode: values.caseMode,
      },
      scope: {
        channels: values.channels,
        languages: values.languages,
        countries: values.countries,
      },
    });
  };

  return (
    <Stack gap="xl">
      <FormSection
        description="What is being watched, and for how long."
        title="Subject"
      >
        <TextInput
          description="What the brief calls it."
          label="Name"
          placeholder="Northwind Foods"
          required
          {...form.getInputProps("name")}
        />

        <Input.Wrapper
          description={
            isEvent
              ? "Collects only inside the window, and stops when it closes."
              : "Collects until someone pauses it."
          }
          label="Kind"
          labelElement="div"
          required
        >
          <SegmentedControl
            aria-label="Kind"
            data={[
              { value: "subject", label: KIND_LABELS.subject },
              { value: "event", label: KIND_LABELS.event },
            ]}
            mt={4}
            onChange={(value) =>
              form.setFieldValue("kind", value as "subject" | "event")
            }
            value={values.kind}
          />
        </Input.Wrapper>

        {isEvent ? (
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <DateInput
              clearable
              label="From"
              placeholder="28 Aug 2026"
              required
              valueFormat="D MMM YYYY"
              {...form.getInputProps("windowFrom")}
            />
            <DateInput
              clearable
              description="Leave it empty while the event is still running."
              label="Until"
              placeholder="Still open"
              valueFormat="D MMM YYYY"
              {...form.getInputProps("windowTo")}
            />
          </SimpleGrid>
        ) : null}

        <EntityPicker known={knownEntities} />
      </FormSection>

      <FormSection
        description="How the collector recognises an item as belonging here."
        title="Query"
      >
        <Input.Wrapper
          description="Three term lists, or one expression."
          label="Mode"
          labelElement="div"
          required
        >
          <SegmentedControl
            aria-label="Query mode"
            data={[
              { value: "keyword", label: QUERY_MODE_LABELS.keyword },
              { value: "boolean", label: QUERY_MODE_LABELS.boolean },
            ]}
            mt={4}
            onChange={(value) =>
              form.setFieldValue("queryMode", value as QueryMode)
            }
            value={values.queryMode}
          />
        </Input.Wrapper>

        {isBoolean ? (
          <Textarea
            autosize
            classNames={{ input: classes.monoInput }}
            description={`Operators: ${BOOLEAN_OPERATORS}. Press ⌘ or Ctrl with Enter to run the check.`}
            label="Expression"
            maxRows={10}
            minRows={3}
            placeholder={
              '(Northwind NEAR/5 (recall OR withdrawal)) AND NOT title:"share price"'
            }
            required
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                runPreview();
              }
            }}
            {...form.getInputProps("boolean")}
          />
        ) : (
          <>
            <TagsInput
              description="Every one of these must appear."
              label="All of these"
              placeholder="Northwind"
              {...form.getInputProps("all")}
            />
            <TagsInput
              description="An item matching any one of these is collected."
              label="At least one of these"
              placeholder="Northwind Chilled"
              {...form.getInputProps("any")}
            />
            <TagsInput
              description="An item containing any of these is thrown away, whatever else it matched."
              label="None of these"
              placeholder="Northwind Aviation"
              {...form.getInputProps("none")}
            />
          </>
        )}

        <Input.Wrapper
          description={CASE_MODE_HINTS[values.caseMode]}
          label="Capitals"
          labelElement="div"
        >
          <SegmentedControl
            aria-label="How capitals are treated"
            data={(["off", "match", "hybrid"] as CaseMode[]).map((mode) => ({
              value: mode,
              label: CASE_MODE_LABELS[mode],
            }))}
            mt={4}
            onChange={(value) =>
              form.setFieldValue("caseMode", value as CaseMode)
            }
            value={values.caseMode}
          />
        </Input.Wrapper>
      </FormSection>

      <FormSection
        description="Where the collector looks. Left empty, a scope means anywhere."
        title="Scope"
      >
        <Input.Wrapper
          description="A watch with no channel collects nothing."
          error={form.errors.channels}
          label="Channels"
          labelElement="div"
          required
        >
          <Chip.Group
            multiple
            onChange={(value) =>
              form.setFieldValue("channels", value as Channel[])
            }
            value={values.channels}
          >
            <Group
              aria-label="Channels"
              className={classes.chips}
              mt={6}
              role="group"
            >
              {CHANNEL_ORDER.map((channel) => (
                <Chip key={channel} size="sm" value={channel}>
                  {CHANNEL_LABELS[channel]}
                </Chip>
              ))}
            </Group>
          </Chip.Group>
        </Input.Wrapper>

        <MultiSelect
          clearable
          data={LANGUAGE_OPTIONS}
          description="Anything published in another language will not be collected."
          label="Languages"
          placeholder={values.languages.length > 0 ? undefined : "Any language"}
          searchable
          {...form.getInputProps("languages")}
        />

        <MultiSelect
          clearable
          data={COUNTRY_OPTIONS}
          description="Where the source is published, not what the item is about."
          label="Countries"
          placeholder={values.countries.length > 0 ? undefined : "Anywhere"}
          searchable
          {...form.getInputProps("countries")}
        />
      </FormSection>

      <Stack gap="sm">
        <SectionHeading aside="the last seven days" title="Check this watch" />
        <Caption>
          Nothing is saved by this. It runs the query and the scope above
          against the last seven days of collected items, which is the only way
          to find out what a watch will do before it starts doing it.
        </Caption>

        <Group>
          <Tooltip
            disabled={!blockedReason}
            label={blockedReason ?? ""}
            position="right"
            withArrow
          >
            {/* `data-disabled` rather than `disabled`, so the button keeps its
                place in the tab order and the tooltip explaining why can be
                reached from the keyboard. */}
            <Button
              aria-disabled={blockedReason ? true : undefined}
              data-disabled={blockedReason ? true : undefined}
              leftSection={<PulseIcon aria-hidden size={14} />}
              loading={preview.isPending}
              onClick={runPreview}
              variant="outline"
            >
              Test this query
            </Button>
          </Tooltip>
        </Group>

        <QueryPreviewPanel
          error={preview.isError ? getApiErrorMessage(preview.error) : null}
          isPending={preview.isPending}
          preview={preview.data ?? null}
          onRetry={runPreview}
        />
      </Stack>
    </Stack>
  );
}

/**
 * The check is blocked only where running it would answer a question the
 * operator did not ask — an empty query, no channel, or an expression the
 * parser cannot read.
 */
function checkBlockedReason(values: WatchFormValues): string | null {
  if (values.channels.length === 0) {
    return "Pick at least one channel first.";
  }

  if (values.queryMode === "boolean") {
    const expression = values.boolean.trim();
    if (expression.length === 0) return "Write the expression first.";
    return firstSyntaxProblem(expression);
  }

  if (values.all.length === 0 && values.any.length === 0) {
    return "Add at least one term first.";
  }

  return null;
}
