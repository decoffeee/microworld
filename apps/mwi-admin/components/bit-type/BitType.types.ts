import type { ReactNode } from "react";

/**
 * The elements a voice may be set on.
 *
 * A closed list rather than `ElementType`: a voice is typography, and the
 * element is chosen for the document outline — a term, a cell, a paragraph.
 * Anything outside this list is a sign the voice is being asked to do layout.
 */
export type BitTextElement =
  | "span"
  | "p"
  | "div"
  | "dt"
  | "dd"
  | "li"
  | "figcaption"
  // A small label is often a real heading in the outline — a region's own
  // title, set in the eyebrow voice. Saying so must not cost a wrapper element.
  | "h2"
  | "h3"
  | "h4";

export interface BitTextProps {
  children: ReactNode;
  /** The element to set. `span` unless the outline needs otherwise. */
  component?: BitTextElement;
  /** Size, colour or layout this one place needs on top of the voice. */
  className?: string;
  /** For an `aria-labelledby` that points at this text. */
  id?: string;
}

export interface HeadingProps extends Omit<BitTextProps, "component"> {
  /** Its depth in the document outline. The voice is the same at every level. */
  level?: "h1" | "h2" | "h3" | "h4";
}
