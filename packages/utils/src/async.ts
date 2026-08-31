/** Timing helpers. Framework-agnostic — no React, no DOM assumptions beyond timers. */

/** Resolves after `ms` milliseconds. */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface Debounced<TArgs extends unknown[]> {
  (...args: TArgs): void;
  /** Drops a pending call without invoking it. */
  cancel: () => void;
}

/**
 * Delays `fn` until `ms` have passed without another call.
 *
 * Prefer Mantine's `useDebouncedValue` inside components; this is for
 * non-React call sites (stores, plain modules).
 */
export function debounce<TArgs extends unknown[]>(
  fn: (...args: TArgs) => void,
  ms: number,
): Debounced<TArgs> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const debounced = (...args: TArgs): void => {
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      fn(...args);
    }, ms);
  };

  debounced.cancel = (): void => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };

  return debounced;
}
