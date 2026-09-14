"use client";

import classes from "./BitType.module.css";
import type { BitTextProps, HeadingProps } from "./BitType.types";

/**
 * The five voices the app speaks in.
 *
 * They are components rather than a stylesheet of shared class names for two
 * reasons. A global class on a Mantine component is forbidden here, and these
 * are read by three modules — the moment a voice lives in one module's
 * `.module.css`, the next module either imports across a module boundary or
 * writes the same rules again and they drift apart.
 *
 * Each one sets type and nothing else: no margins beyond resetting the browser's
 * on block elements, no spacing, no layout. Where a place needs a size of its
 * own it passes `className`, and the cascade puts the local rule on top.
 *
 * - `Figure` — a number, in the dot-matrix face. Sized by its caller.
 * - `Mono` — a value or a label that must line up column-wise.
 * - `Eyebrow` — the small uppercase label over or beside a thing.
 * - `Heading` — a region's title. `h2` by default, under the page's own `h1`.
 * - `Caption` — a sentence of context, in the body face, quietly.
 */
export function Figure({
  children,
  className,
  component: Component = "span",
  id,
}: BitTextProps) {
  return (
    <Component className={cx(classes.figure, className)} id={id}>
      {children}
    </Component>
  );
}

export function Mono({
  children,
  className,
  component: Component = "span",
  id,
}: BitTextProps) {
  return (
    <Component className={cx(classes.mono, className)} id={id}>
      {children}
    </Component>
  );
}

export function Eyebrow({
  children,
  className,
  component: Component = "span",
  id,
}: BitTextProps) {
  return (
    <Component className={cx(classes.eyebrow, className)} id={id}>
      {children}
    </Component>
  );
}

export function Heading({
  children,
  className,
  id,
  level = "h2",
}: HeadingProps) {
  const Component = level;
  return (
    <Component className={cx(classes.heading, className)} id={id}>
      {children}
    </Component>
  );
}

export function Caption({
  children,
  className,
  component: Component = "p",
  id,
}: BitTextProps) {
  return (
    <Component className={cx(classes.caption, className)} id={id}>
      {children}
    </Component>
  );
}

function cx(...names: (string | undefined)[]): string {
  return names.filter(Boolean).join(" ");
}
