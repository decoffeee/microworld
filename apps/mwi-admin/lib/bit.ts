/**
 * The small geometry every bit chart shares.
 *
 * The charts across this app are counts of squares, so the same three questions
 * come up in each: how many cells is this value, where does this cell sit, and
 * what path joins these points with horizontal and vertical steps only. They
 * are answered here once. Nothing in this file touches the DOM.
 */

export interface Point {
  x: number;
  y: number;
}

/**
 * A path through the points using horizontal and vertical steps only.
 *
 * Every line in this app is drawn this way. A curve claims to know what
 * happened between two samples; a step does not, and these are samples.
 */
export function stepPath(points: Point[]): string {
  const [first, ...rest] = points;
  if (!first) return "";
  return rest.reduce(
    (path, point) => `${path} H${point.x} V${point.y}`,
    `M${first.x} ${first.y}`,
  );
}

/** A linear scale from a value range onto a pixel range. */
export function scale(
  domain: [number, number],
  range: [number, number],
): (value: number) => number {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const span = d1 - d0 || 1;
  return (value) => r0 + ((value - d0) / span) * (r1 - r0);
}

/** How many cells a value fills at `perCell` units each, never fewer than zero. */
export function cellsFor(value: number, perCell: number): number {
  return Math.max(0, Math.round(value / perCell));
}

/**
 * The squares of a bit sparkline: one cell every other column, its row picked
 * by the value at that point in the series.
 */
export function bitTrail(
  values: number[],
  width: number,
  height: number,
  cell = 2,
): Point[] {
  if (values.length === 0) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const columns = Math.floor(width / (cell * 2));
  const y = scale([min, max], [height - cell, 0]);

  return Array.from({ length: columns }, (_, column) => {
    const index = Math.round(
      (column / Math.max(1, columns - 1)) * (values.length - 1),
    );
    return {
      x: column * cell * 2,
      // Snapped to the cell grid, so the trail is dots on a lattice rather
      // than dots on a curve.
      y: Math.round(y(values[index] ?? min) / cell) * cell,
    };
  });
}
