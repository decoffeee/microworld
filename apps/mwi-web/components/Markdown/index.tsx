"use client";

import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Typography } from "@peppermint/ui";

interface MarkdownProps {
  /** CommonMark/GFM from the content API (FAQ answers, blog bodies). */
  children: string;
}

/** A target on this storefront: a root-relative path or an in-page anchor. */
function isInternal(href: string) {
  return (
    (href.startsWith("/") && !href.startsWith("//")) || href.startsWith("#")
  );
}

/**
 * Relative links stay on the storefront through Next's router; web links open
 * in a new tab without handing the opener over; `mailto:` and `tel:` stay as
 * they are.
 */
const MarkdownLink: Components["a"] = ({ href = "", children }) => {
  if (isInternal(href)) return <Link href={href}>{children}</Link>;

  const external = /^https?:/i.test(href) || href.startsWith("//");
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
    >
      {children}
    </a>
  );
};

const COMPONENTS: Components = { a: MarkdownLink };
const REMARK_PLUGINS = [remarkGfm];

/**
 * Renders content-API Markdown in Mantine's typography styles (D11).
 *
 * GFM is on (tables, strikethrough). **Raw HTML stays off** — no `rehype-raw` —
 * as the backend requires; it also refuses HTML on write. `react-markdown`'s
 * default URL transform drops unsafe schemes such as `javascript:`.
 */
export function Markdown({ children }: MarkdownProps) {
  return (
    <Typography>
      <ReactMarkdown remarkPlugins={REMARK_PLUGINS} components={COMPONENTS}>
        {children}
      </ReactMarkdown>
    </Typography>
  );
}
