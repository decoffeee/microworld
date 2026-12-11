"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { Typography } from "@peppermint/ui";

import type { MarkdownPreviewProps } from "./MarkdownField.types";

const REMARK_PLUGINS = [remarkGfm];

/**
 * Markdown rendered **as the storefront renders it** — `react-markdown` +
 * `remark-gfm`, raw HTML off (no `rehype-raw`), in Mantine's typography — so
 * the preview is a promise the live page keeps. `apps/mwi-web/components/Markdown`
 * is the other half; the two apps share no code by design (`docs/AI.md`).
 */
export function MarkdownPreview({ children }: MarkdownPreviewProps) {
  return (
    <Typography>
      <ReactMarkdown remarkPlugins={REMARK_PLUGINS}>{children}</ReactMarkdown>
    </Typography>
  );
}
