"use client";

import { useEffect, useState } from "react";

import { useFormInstance } from "@peppermint/admin";
import { Box, Group, Text } from "@peppermint/ui";
import {
  EditorImage,
  Link,
  Markdown,
  RichTextEditor,
  StarterKit,
  TableKit,
  useEditor,
} from "@peppermint/ui/editor";
import "@peppermint/ui/styles/editor.css";

import { markdownProblem } from "../markdown-field";
import classes from "./MarkdownEditor.module.css";
import type { MarkdownEditorProps } from "./MarkdownEditor.types";

/**
 * Only what Markdown can say. Underline is off because it has no Markdown
 * form and would be written as an HTML tag, which the server refuses. Tables
 * and images have no toolbar control; they are registered so a post that
 * already has one keeps it when it is opened and saved.
 */
const EXTENSIONS = [
  StarterKit.configure({ link: false, underline: false }),
  Link,
  TableKit,
  EditorImage,
  Markdown,
];

/**
 * A rich text editor over a **Markdown** form field.
 *
 * The content API stores Markdown and refuses HTML (`content.md` → Markdown
 * bodies), so the editor reads the field as Markdown once, and writes Markdown
 * back on every change. What the writer sees is the formatted text; what the
 * form holds, counts and validates is the Markdown.
 *
 * The form's value is read **once**, when the editor is created. The editor
 * owns the document after that; a form that needs to load different content
 * remounts (the blog editor does, after every save).
 *
 * Limit and refusal validation belongs in the form's schema
 * (`markdownProblem`); this field only shows the result.
 *
 * ### Output contract
 *
 * Disabled (pending save) makes the surface read-only. An invalid field shows
 * the message under the editor with `role="alert"` and marks the frame. Empty
 * is the blank surface. Loading and request-failed are N/A: it holds no data
 * of its own.
 */
export function MarkdownEditor({
  name,
  label,
  maxLength,
  disabled = false,
}: MarkdownEditorProps) {
  const { form } = useFormInstance<Record<string, unknown>>();

  const raw = form.values[name];
  const value = typeof raw === "string" ? raw : "";
  const [initial] = useState(value);

  const editor = useEditor({
    extensions: EXTENSIONS,
    content: initial,
    contentType: "markdown",
    editable: !disabled,
    // Next.js renders this on the server first; the editor is browser-only.
    immediatelyRender: false,
    editorProps: {
      attributes: {
        "aria-label": label,
        "aria-multiline": "true",
        role: "textbox",
      },
    },
    onUpdate: ({ editor: current }) =>
      form.setFieldValue(name, current.getMarkdown().trim()),
  });

  useEffect(() => {
    editor?.setEditable(!disabled, false);
  }, [editor, disabled]);

  const fieldError = form.errors[name];
  const error = fieldError ?? (value ? markdownProblem(value) : null);
  const over = value.length > maxLength;

  return (
    <Box>
      <RichTextEditor
        className={`${classes.editor} ${error ? classes.invalid : ""}`}
        editor={editor}
      >
        <RichTextEditor.Toolbar sticky>
          <RichTextEditor.ControlsGroup>
            <RichTextEditor.Bold />
            <RichTextEditor.Italic />
            <RichTextEditor.Strikethrough />
            <RichTextEditor.Code />
          </RichTextEditor.ControlsGroup>

          {/* No H1: the post's title is the page's only one. */}
          <RichTextEditor.ControlsGroup>
            <RichTextEditor.H2 />
            <RichTextEditor.H3 />
            <RichTextEditor.H4 />
          </RichTextEditor.ControlsGroup>

          <RichTextEditor.ControlsGroup>
            <RichTextEditor.BulletList />
            <RichTextEditor.OrderedList />
            <RichTextEditor.Blockquote />
            <RichTextEditor.CodeBlock />
            <RichTextEditor.Hr />
          </RichTextEditor.ControlsGroup>

          <RichTextEditor.ControlsGroup>
            <RichTextEditor.Link />
            <RichTextEditor.Unlink />
          </RichTextEditor.ControlsGroup>

          <RichTextEditor.ControlsGroup>
            <RichTextEditor.Undo />
            <RichTextEditor.Redo />
          </RichTextEditor.ControlsGroup>
        </RichTextEditor.Toolbar>

        <RichTextEditor.Content />
      </RichTextEditor>

      <Group align="flex-start" justify="space-between" mt={4} wrap="nowrap">
        {error ? (
          <Text c="red" role="alert" size="xs">
            {error}
          </Text>
        ) : (
          <Text c="dimmed" size="xs">
            Saved as Markdown, so the storefront shows it as written here.
          </Text>
        )}
        <Text
          c={over ? "red" : "dimmed"}
          ff="var(--font-mono)"
          size="xs"
          style={{ flex: "none" }}
        >
          {value.length.toLocaleString("en-IN")} /{" "}
          {maxLength.toLocaleString("en-IN")}
        </Text>
      </Group>
    </Box>
  );
}
