"use client";

import classes from "./Pill.module.css";
import type { PillProps } from "./Pill.types";

/**
 * A capsule of mono uppercase text. Controls and status share the shape; what
 * differs is the border. The live pill carries a red square, the selected
 * range takes the ink border, everything else is hairline.
 *
 * It is a `<button>` when it does something and a `<span>` when it says
 * something — a state and a lever must not be the same element (DESIGN.md
 * §1.9). A disabled control stays focusable with `aria-disabled` rather than
 * `disabled`, so the tooltip explaining *why* can still be reached from the
 * keyboard; the click handler is simply not attached.
 */
export function Pill({
  children,
  live = false,
  active = false,
  disabled = false,
  onClick,
}: PillProps) {
  const content = (
    <>
      {live ? <span aria-hidden className={classes.dot} /> : null}
      {children}
    </>
  );

  if (onClick) {
    return (
      <button
        aria-disabled={disabled || undefined}
        aria-pressed={active}
        className={classes.pill}
        data-active={active || undefined}
        data-disabled={disabled || undefined}
        onClick={disabled ? undefined : onClick}
        type="button"
      >
        {content}
      </button>
    );
  }

  return (
    <span className={classes.pill} data-active={active || undefined}>
      {content}
    </span>
  );
}
