"use client";

import { SectionHeading } from "@/components";

import classes from "./Panel.module.css";
import type { PanelProps } from "./Panel.types";

/**
 * One contained region of the overview: a heading line and what it is about.
 *
 * Every region below the tiles sits in one of these, so the page reads as a
 * board of cards rather than as text running down a column. Each panel owns its
 * own loading, failed and empty states — the panel is the unit that fails alone.
 */
export function Panel({ title, aside, children }: PanelProps) {
  return (
    <section className={classes.panel}>
      <SectionHeading aside={aside} title={title} />
      {children}
    </section>
  );
}
