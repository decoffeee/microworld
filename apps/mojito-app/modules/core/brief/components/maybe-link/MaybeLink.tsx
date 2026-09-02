"use client";

import Link from "next/link";
import { Anchor } from "@peppermint/ui";

import classes from "./MaybeLink.module.css";
import type { MaybeLinkProps } from "./MaybeLink.types";

/**
 * A link whose target may not exist yet.
 *
 * The board points at stories, sources, the method and the coverage page, and
 * none of those routes exist today. A link to a 404 is worse than a word, so
 * while `href` is `undefined` this renders the label as plain text, and the
 * moment a route is set in `brief.constants.ts` it becomes a real link — no
 * component changes. The same pattern as `LegalNote` in the auth module.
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
