import { useCallback, useState } from "react";

/**
 * Which hero slide is showing. The index is kept unbounded and wrapped on
 * read, so the hero stays on a valid slide when the list shrinks under it.
 */
export function useHeroRotation(count: number) {
  const [index, setIndex] = useState(0);
  /** False until the first change, so only the page entry waits on the intro. */
  const [hasRotated, setHasRotated] = useState(false);

  const active = count > 0 ? index % count : 0;

  const goTo = useCallback((next: number) => {
    setIndex(next);
    setHasRotated(true);
  }, []);

  const next = useCallback(() => {
    if (count > 1) goTo((active + 1) % count);
  }, [active, count, goTo]);

  const previous = useCallback(() => {
    if (count > 1) goTo((active - 1 + count) % count);
  }, [active, count, goTo]);

  return { active, hasRotated, goTo, next, previous };
}
