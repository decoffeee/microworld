"use client";

/**
 * Opt-in subpath: `@peppermint/ui/editor`.
 * Pair with `import "@peppermint/ui/styles/editor.css";` in the consuming route.
 *
 * Mantine's `RichTextEditor` (and its `Link`), plus the Tiptap pieces needed to
 * drive it, so `@tiptap/*` never appears in an import outside this package.
 * Usage: `usage-doc/ui/editor.md`.
 */
export * from "@mantine/tiptap";

export { useEditor } from "@tiptap/react";
export type { Editor } from "@tiptap/react";
export { StarterKit } from "@tiptap/starter-kit";

// Reads and writes the document as Markdown (`contentType: "markdown"`,
// `editor.getMarkdown()`), for APIs that store Markdown rather than HTML.
export { Markdown } from "@tiptap/markdown";

// GFM tables and Markdown images. Registered so existing content survives a
// round trip through the editor even when no toolbar control inserts them.
export { TableKit } from "@tiptap/extension-table";
// Renamed: `Image` is already Mantine's component in the main barrel.
export { Image as EditorImage } from "@tiptap/extension-image";
