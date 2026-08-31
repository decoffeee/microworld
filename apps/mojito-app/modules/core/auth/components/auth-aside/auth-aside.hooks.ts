"use client";

import { useCallback, useEffect, useState } from "react";

import { useReducedMotion } from "@peppermint/ui";

import { SLIDE_INTERVAL_MS } from "../../auth.constants";

/**
 * Which slide the brand panel is showing, and whether it is still moving.
 *
 * Rotation stops for three separate reasons, and each one is a different
 * promise:
 *
 * 1. **Reduced motion.** The person asked the operating system for less
 *    movement. Content that changes itself every seven seconds is movement, so
 *    it never starts — the panel is a static first slide with working dots.
 * 2. **Pointer or keyboard focus is inside the panel.** Somebody is reading, or
 *    tabbing through the dots. Yanking the text out from under either is the
 *    behaviour that makes carousels hated.
 * 3. **A dot was pressed.** Pressing a dot is a statement that this person wants
 *    to choose, and rotation does not resume afterwards. A carousel that
 *    overrides a deliberate choice a few seconds later is arguing with its user.
 *
 * (3) is also what discharges WCAG 2.2.2: the dots are a real stop mechanism,
 * not just navigation.
 */
export function useSlideRotation(count: number) {
  const reduceMotion = useReducedMotion();

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [pinned, setPinned] = useState(false);

  const running = !reduceMotion && !paused && !pinned && count > 1;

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
    pause: useCallback(() => setPaused(true), []),
    resume: useCallback(() => setPaused(false), []),
    select,
  };
}
