"use client";

import { useCallback, useEffect, useState } from "react";

import { useReducedMotion } from "@peppermint/ui";

import { SLIDE_INTERVAL_MS } from "../../auth.constants";

/**
 * Which slide the brand panel is showing, and whether it is still moving.
 *
 * Rotation stops for four separate reasons, and each one is a different promise:
 *
 * 1. **Reduced motion.** The person asked the operating system for less
 *    movement. Content that changes itself every seven seconds is movement, so
 *    it never starts — the panel is a static first slide with working dots.
 * 2. **The pointer is over the panel.** Somebody is reading.
 * 3. **Keyboard focus is inside the panel.** Somebody is tabbing the dots.
 * 4. **A dot was pressed.** Pressing a dot is a statement that this person wants
 *    to choose, and rotation does not resume afterwards. A carousel that
 *    overrides a deliberate choice a few seconds later is arguing with its user.
 *
 * (4) is also what discharges WCAG 2.2.2: the dots are a real stop mechanism,
 * not just navigation.
 *
 * ## Why hover and focus are two flags and not one
 *
 * They are independent signals about independent input devices, and collapsing
 * them into a single `paused` boolean makes each one able to cancel the other.
 * The failure is concrete: tab into a dot (focus pauses), then let the pointer
 * drift across the panel and off it — the pointer's "leave" clears the shared
 * flag, rotation restarts, and the slide changes under a control that still has
 * the caret in it. That is precisely the behaviour reason (3) exists to prevent.
 * Two flags, and rotation runs only when *both* say it may.
 */
export function useSlideRotation(count: number) {
  const reduceMotion = useReducedMotion();

  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pinned, setPinned] = useState(false);

  const running = !reduceMotion && !hovered && !focused && !pinned && count > 1;

  useEffect(() => {
    if (!running) return;

    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % count);
    }, SLIDE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [count, running]);

  /** Pressing a dot both selects a slide and ends the rotation for good. */
  const select = useCallback((next: number) => {
    setPinned(true);
    setIndex(next);
  }, []);

  return {
    index,
    /** `false` once the person has asked for less motion — the panel crossfades only when true. */
    animated: !reduceMotion,
    select,
    pointerIn: useCallback(() => setHovered(true), []),
    pointerOut: useCallback(() => setHovered(false), []),
    focusIn: useCallback(() => setFocused(true), []),
    focusOut: useCallback(() => setFocused(false), []),
  };
}
