# `@peppermint/ui/editor`

Mantine's rich text editor (Tiptap). Opt-in subpath — not in the main barrel.

```tsx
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
```

| Export                   | From                      | Use                                                                           |
| ------------------------ | ------------------------- | ----------------------------------------------------------------------------- |
| `RichTextEditor`, `Link` | `@mantine/tiptap`         | The editor chrome, toolbar controls, and the link extension its control needs |
| `useEditor`, `Editor`    | `@tiptap/react`           | Creates the editor instance                                                   |
| `StarterKit`             | `@tiptap/starter-kit`     | Paragraphs, headings, lists, marks, history                                   |
| `Markdown`               | `@tiptap/markdown`        | `contentType: "markdown"` in, `editor.getMarkdown()` out                      |
| `TableKit`               | `@tiptap/extension-table` | GFM tables                                                                    |
| `EditorImage`            | `@tiptap/extension-image` | Markdown images (renamed; `Image` is Mantine's component)                     |

## Rules

- Tiptap 3's `StarterKit` already bundles a link extension. Pass
  `StarterKit.configure({ link: false })` and register Mantine's `Link`.
- In a Next.js app pass `immediatelyRender: false` to `useEditor`.
- **Storing Markdown:** also disable `underline` in `StarterKit` — Markdown has
  no underline, and it would serialise as HTML. Text typed as `<tag>` is
  escaped to `&lt;tag&gt;` on the way out.
- All `@tiptap/*` packages must resolve to the same version; add new ones at
  the version already in the lockfile.

Worked example: `apps/mwi-admin/components/markdown-editor/`.
