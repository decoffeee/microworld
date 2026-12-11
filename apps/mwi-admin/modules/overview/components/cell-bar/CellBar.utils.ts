/**
 * Share `cells` out between the values, in whole cells.
 *
 * Largest-remainder rounding, so the cells always sum to `cells` — rounding
 * each share on its own can come out one over or one under. And **a part that
 * exists is never drawn as nothing**: three drafts in a catalogue of two
 * thousand still get their one cell, taken from the largest part, because on a
 * board about what needs attention the small part is usually the point.
 */
export function allotCells(values: number[], cells: number): number[] {
  const sizes = values.map((value) => Math.max(0, value));
  const total = sizes.reduce((sum, size) => sum + size, 0);
  if (total === 0 || cells <= 0) return sizes.map(() => 0);

  const exact = sizes.map((size) => (size / total) * cells);
  const allotted = exact.map((share, index) =>
    sizes[index] ? Math.max(1, Math.floor(share)) : 0,
  );
  let spare = cells - allotted.reduce((sum, count) => sum + count, 0);

  // Parts floored to zero were already rounded up to their one cell.
  const byRemainder = exact
    .map((share, index) => ({ index, remainder: share - Math.floor(share) }))
    .filter(({ index }) => (exact[index] ?? 0) >= 1)
    .sort((a, b) => b.remainder - a.remainder);

  for (const { index } of byRemainder) {
    if (spare <= 0) break;
    allotted[index] = (allotted[index] ?? 0) + 1;
    spare -= 1;
  }

  while (spare < 0) {
    const largest = allotted.indexOf(Math.max(...allotted));
    if ((allotted[largest] ?? 0) <= 1) break;
    allotted[largest] = (allotted[largest] ?? 0) - 1;
    spare += 1;
  }

  return allotted;
}
