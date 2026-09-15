"use client";

import Link from "next/link";
import { Anchor } from "@peppermint/ui";

import classes from "./MaybeLink.module.css";
import type { MaybeLinkProps } from "./MaybeLink.types";

/**
 * A link whose target may not exist yet.
 *
 * Pages here point at routes that have not been built — a coverage page, a
 * method note, an assessment. A link to a 404 is worse than a word, so while
 * `href` is `undefined` this renders the label as plain text, and the moment a
 * module sets the route in its constants it becomes a real link, with no
 * component change. The same pattern as `LegalNote` in the auth module.
 */
export function MaybeLink({ href, children, quiet = false }: MaybeLinkProps) {
  const className = [classes.link, quiet ? classes.quiet : null]
    .filter(Boolean)
    .join(" ");

  if (!href) {
    return <span className={className}>{children}</span>;
  }

  return (
    <Anchor
      className={className}
      component={Link}
      href={href}
      underline="never"
    >
      {children}
    </Anchor>
  );
}
