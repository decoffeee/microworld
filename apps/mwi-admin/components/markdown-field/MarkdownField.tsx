"use client";

import { useState } from "react";

import { useFormInstance } from "@peppermint/admin";
import { Box, Group, Tabs, Text, Textarea } from "@peppermint/ui";
import { EyeIcon, PencilSimpleIcon } from "@peppermint/ui/icons";

import { MarkdownPreview } from "./MarkdownPreview";
import type { MarkdownFieldProps } from "./MarkdownField.types";
import { markdownProblem } from "./MarkdownField.utils";

/**
 * A Markdown body: **Write** and **Preview** tabs (owner decision, 2026-12-10).
 *
 * Write is a monospace, auto-growing textarea with a live counter against the
 * server's limit. Preview renders exactly what the storefront will. The field
 * flags the server's two refusals (an HTML tag, an unsafe link scheme) inline
 * as the operator types, so a save is not the first time they hear of it.
 *
 * Validation of the limit and the refusals also belongs in the form's schema
 * (`markdownProblem` is exported for `.refine`); this field only shows it.
 */
export function MarkdownField({
  name,
  label,
  maxLength,
  description,
  required,
  minRows = 12,
  disabled,
}: MarkdownFieldProps) {
  const { form } = useFormInstance<Record<string, unknown>>();
  const [tab, setTab] = useState<string | null>("write");

  const raw = form.values[name];
  const value = typeof raw === "string" ? raw : "";
  const problem = value ? markdownProblem(value) : null;
  const inputProps = form.getInputProps(name);
  const over = value.length > maxLength;

  return (
    <Box>
      <Group justify="space-between" mb={4}>
        <Text component="label" fw={500} htmlFor={`md-${name}`} size="sm">
          {label}
          {required ? (
            <Text c="red" component="span" ml={2}>
              *
            </Text>
          ) : null}
        </Text>
        <Text c={over ? "red" : "dimmed"} ff="var(--font-mono)" size="xs">
          {value.length.toLocaleString("en-IN")} /{" "}
          {maxLength.toLocaleString("en-IN")}
        </Text>
      </Group>

      <Tabs onChange={setTab} value={tab} variant="outline">
        <Tabs.List>
          <Tabs.Tab leftSection={<PencilSimpleIcon size={14} />} value="write">
            Write
          </Tabs.Tab>
          <Tabs.Tab leftSection={<EyeIcon size={14} />} value="preview">
            Preview
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel pt="xs" value="write">
          <Textarea
            autosize
            disabled={disabled}
            id={`md-${name}`}
            minRows={minRows}
            styles={{ input: { fontFamily: "var(--font-mono)" } }}
            {...inputProps}
            error={inputProps.error ?? problem ?? undefined}
          />
        </Tabs.Panel>

        <Tabs.Panel pt="xs" value="preview">
          {/* The refusal sits on the textarea; repeat it here so Preview
              does not hide a problem that blocks the save. */}
          {(inputProps.error ?? problem) ? (
            <Text c="red" role="alert" size="xs">
              {inputProps.error ?? problem}
            </Text>
          ) : null}
          <Box mih={120} p="sm">
            {value.trim() ? (
              <MarkdownPreview>{value}</MarkdownPreview>
            ) : (
              <Text c="dimmed" size="sm">
                Nothing to preview yet.
              </Text>
            )}
          </Box>
        </Tabs.Panel>
      </Tabs>

      <Text c="dimmed" mt={4} size="xs">
        {description ??
          "Markdown: **bold**, _italic_, # headings, - lists, [links](https://…), tables. No HTML."}
      </Text>
    </Box>
  );
}
